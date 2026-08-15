// Core type definitions for the Code Review AI Agent

export type SourceControlProvider = 'bitbucket' | 'azure-devops' | 'github' | 'github-enterprise';
export type AIProviderType = 'omniroute' | 'github-copilot' | 'gemini-cli';

export interface CodeReviewRequest {
  provider: SourceControlProvider;
  repository: string;
  pullRequestNumber: number;
}

export interface PullRequestInfo {
  id: number;
  title: string;
  description: string;
  sourceBranch: string;
  targetBranch: string;
  author: string;
  createdAt: Date;
  updatedAt: Date;
  url: string;
}

export interface ChangedFile {
  path: string;
  oldPath?: string;
  changeType: 'added' | 'modified' | 'deleted' | 'renamed';
  diff?: string;
}

export interface PullRequestDiff {
  files: ChangedFile[];
  totalChanges: number;
  additions: number;
  deletions: number;
}

export interface ReviewContext {
  provider: SourceControlProvider;
  repository: string;
  pullRequestNumber: number;
  pullRequest: PullRequestInfo;
  diff: PullRequestDiff;
  changedFiles: ChangedFile[];
}

export interface AIFinding {
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  category: string;
  file: string;
  line: number;
  title: string;
  description: string;
  recommendation: string;
  suggestedFix?: string;
}

export interface CodeReviewResult {
  summary: string;
  riskLevel: 'critical' | 'high' | 'medium' | 'low';
  findings: AIFinding[];
  positives: string[];
}

export interface CodeReviewResponse {
  success: boolean;
  data?: {
    provider: SourceControlProvider;
    repository: string;
    pullRequestNumber: number;
    review: CodeReviewResult;
  };
  error?: {
    code: string;
    message: string;
  };
}

export interface HealthResponse {
  status: 'ok';
}

export interface ReadyResponse {
  status: 'ready';
  dependencies: {
    sourceControl: boolean;
    aiProvider: boolean;
  };
}

// Error codes
export enum ErrorCode {
  INVALID_PROVIDER = 'INVALID_PROVIDER',
  INVALID_REQUEST = 'INVALID_REQUEST',
  CONFIGURATION_ERROR = 'CONFIGURATION_ERROR',
  SOURCE_CONTROL_AUTH_ERROR = 'SOURCE_CONTROL_AUTH_ERROR',
  REPOSITORY_NOT_FOUND = 'REPOSITORY_NOT_FOUND',
  PULL_REQUEST_NOT_FOUND = 'PULL_REQUEST_NOT_FOUND',
  PULL_REQUEST_FETCH_FAILED = 'PULL_REQUEST_FETCH_FAILED',
  DIFF_FETCH_FAILED = 'DIFF_FETCH_FAILED',
  AI_PROVIDER_ERROR = 'AI_PROVIDER_ERROR',
  AI_RESPONSE_INVALID = 'AI_RESPONSE_INVALID',
  RATE_LIMITED = 'RATE_LIMITED',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
}

export class AppError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public statusCode: number = 500,
    public details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(ErrorCode.INVALID_REQUEST, message, 400, details);
    this.name = 'ValidationError';
  }
}

export class ConfigurationError extends AppError {
  constructor(message: string) {
    super(ErrorCode.CONFIGURATION_ERROR, message, 500);
    this.name = 'ConfigurationError';
  }
}

export class SourceControlAuthError extends AppError {
  constructor(message: string) {
    super(ErrorCode.SOURCE_CONTROL_AUTH_ERROR, message, 401);
    this.name = 'SourceControlAuthError';
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(ErrorCode.REPOSITORY_NOT_FOUND, `${resource} not found`, 404);
    this.name = 'NotFoundError';
  }
}

export class PullRequestNotFoundError extends AppError {
  constructor() {
    super(ErrorCode.PULL_REQUEST_NOT_FOUND, 'Pull request not found', 404);
    this.name = 'PullRequestNotFoundError';
  }
}

export class SourceControlFetchError extends AppError {
  constructor(operation: string, originalError: Error) {
    super(
      operation === 'pull-request' ? ErrorCode.PULL_REQUEST_FETCH_FAILED : ErrorCode.DIFF_FETCH_FAILED,
      `Failed to fetch ${operation}: ${originalError.message}`,
      502,
      { operation, originalMessage: originalError.message }
    );
    this.name = 'SourceControlFetchError';
  }
}

export class AIProviderError extends AppError {
  constructor(message: string, details?: unknown) {
    super(ErrorCode.AI_PROVIDER_ERROR, message, 502, details);
    this.name = 'AIProviderError';
  }
}

export class AIResponseInvalidError extends AppError {
  constructor(message: string) {
    super(ErrorCode.AI_RESPONSE_INVALID, message, 502);
    this.name = 'AIResponseInvalidError';
  }
}

export class RateLimitedError extends AppError {
  constructor(retryAfter?: number) {
    super(ErrorCode.RATE_LIMITED, 'Rate limited', 429, { retryAfter });
    this.name = 'RateLimitedError';
  }
}