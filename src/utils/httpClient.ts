// HTTP Client utility with timeout, retry, and error handling
import { request, Agent } from 'undici';
import { getLogger } from './logger';
import { AppError, ErrorCode, SourceControlAuthError, RateLimitedError } from '../types';

interface HttpClientOptions {
  baseUrl: string;
  defaultHeaders?: Record<string, string>;
  timeout?: number;
  maxRetries?: number;
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

interface RequestConfig {
  path: string;
  method?: HttpMethod;
  headers?: Record<string, string>;
  body?: unknown;
  query?: Record<string, string>;
  signal?: AbortSignal;
  dispatcher?: Agent;
}

export class HttpClient {
  private baseUrl: string;
  private defaultHeaders: Record<string, string>;
  private timeout: number;
  private maxRetries: number;
  private logger = getLogger();
  private dispatcher: Agent;

  constructor(options: HttpClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.defaultHeaders = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...options.defaultHeaders,
    };
    this.timeout = options.timeout ?? 30000;
    this.maxRetries = options.maxRetries ?? 3;
    this.dispatcher = new Agent({ connectTimeout: this.timeout });
  }

  private buildUrl(path: string, query?: Record<string, string>): string {
    const url = new URL(path, this.baseUrl);
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        url.searchParams.append(key, value);
      });
    }
    return url.toString();
  }

  private isRetryable(statusCode: number): boolean {
    return statusCode === 429 || statusCode >= 500;
  }

  private calculateBackoff(attempt: number): number {
    return Math.min(1000 * Math.pow(2, attempt), 30000);
  }

  async request<T>(config: RequestConfig): Promise<T> {
    const { path, method = 'GET', headers = {}, body, query } = config;
    const url = this.buildUrl(path, query);
    const requestHeaders = { ...this.defaultHeaders, ...headers };

    const logMeta = {
      method,
      url: this.sanitizeUrl(url),
      attempt: 0,
    };

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      logMeta.attempt = attempt + 1;

      try {
        this.logger.debug({ ...logMeta, phase: 'request_start' }, 'Making HTTP request');

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        const response = await request(url, {
          method,
          headers: requestHeaders,
          body: body ? JSON.stringify(body) : undefined,
          dispatcher: this.dispatcher,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        const responseBody = await response.body.text();
        let parsedBody: unknown;

        try {
          parsedBody = responseBody ? JSON.parse(responseBody) : null;
        } catch {
          parsedBody = responseBody;
        }

        this.logger.debug({ ...logMeta, statusCode: response.statusCode, phase: 'response_received' }, 'HTTP response received');

        if (response.statusCode === 401 || response.statusCode === 403) {
          throw new SourceControlAuthError('Authentication failed');
        }

        if (response.statusCode === 404) {
          throw new AppError(ErrorCode.REPOSITORY_NOT_FOUND, 'Resource not found', 404);
        }

        if (response.statusCode === 429) {
          const retryAfter = response.headers['retry-after'] ? parseInt(response.headers['retry-after'] as string, 10) : undefined;
          throw new RateLimitedError(retryAfter);
        }

        if (response.statusCode >= 400) {
          const error = new AppError(
            ErrorCode.SOURCE_CONTROL_AUTH_ERROR,
            `HTTP ${response.statusCode}: ${parsedBody as string || 'Unknown error'}`,
            response.statusCode,
            parsedBody
          );
          throw error;
        }

        return parsedBody as T;
      } catch (error) {
        lastError = error as Error;

        if (error instanceof AppError && error.statusCode !== 429 && error.statusCode < 500) {
          throw error;
        }

        if (attempt < this.maxRetries && this.isRetryable((error as AppError).statusCode || 500)) {
          const backoff = this.calculateBackoff(attempt);
          this.logger.warn({ ...logMeta, error: lastError.message, backoff, phase: 'retry' }, 'Retrying request');
          await new Promise(resolve => setTimeout(resolve, backoff));
          continue;
        }

        throw error;
      }
    }

    throw lastError || new AppError(ErrorCode.INTERNAL_ERROR, 'Request failed after retries');
  }

  async get<T>(path: string, query?: Record<string, string>, headers?: Record<string, string>): Promise<T> {
    return this.request<T>({ path, method: 'GET', query, headers });
  }

  async post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T> {
    return this.request<T>({ path, method: 'POST', body, headers });
  }

  async put<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T> {
    return this.request<T>({ path, method: 'PUT', body, headers });
  }

  async patch<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T> {
    return this.request<T>({ path, method: 'PATCH', body, headers });
  }

  async delete<T>(path: string, headers?: Record<string, string>): Promise<T> {
    return this.request<T>({ path, method: 'DELETE', headers });
  }

  private sanitizeUrl(url: string): string {
    try {
      const parsed = new URL(url);
      // Remove sensitive query parameters
      parsed.searchParams.forEach((_, key) => {
        if (key.toLowerCase().includes('token') || key.toLowerCase().includes('key') || key.toLowerCase().includes('secret')) {
          parsed.searchParams.set(key, '***REDACTED***');
        }
      });
      return parsed.toString();
    } catch {
      return url;
    }
  }

  async close(): Promise<void> {
    await this.dispatcher.close();
  }
}