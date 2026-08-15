// GitHub Enterprise Provider Implementation
import { HttpClient } from '../../utils/httpClient';
import { SourceControlProvider } from './sourceControl.provider';
import { PullRequestInfo, ChangedFile, PullRequestDiff } from '../../types';
import { getConfig } from '../../config';
import { getLogger } from '../../utils/logger';
import { AppError, PullRequestNotFoundError, SourceControlFetchError } from '../../types';

interface GitHubPRResponse {
  number: number;
  title: string;
  body: string | null;
  head: { ref: string; sha: string };
  base: { ref: string; sha: string };
  user: { login: string };
  created_at: string;
  updated_at: string;
  html_url: string;
}

interface GitHubFileResponse {
  filename: string;
  previous_filename?: string;
  status: 'added' | 'modified' | 'removed' | 'renamed';
  patch?: string;
  additions: number;
  deletions: number;
}

export class GitHubEnterpriseProvider implements SourceControlProvider {
  private client: HttpClient;
  private logger = getLogger();

  constructor() {
    const config = getConfig();
    this.client = new HttpClient({
      baseUrl: config.GITHUB_ENTERPRISE_BASE_URL!,
      defaultHeaders: {
        Authorization: `Bearer ${config.GITHUB_ENTERPRISE_PERSONAL_ACCESS_TOKEN}`,
        'Accept': 'application/vnd.github.v3+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      timeout: 30000,
      maxRetries: 3,
    });
  }

  getProviderName(): string {
    return 'github-enterprise';
  }

  async getPullRequest(repository: string, pullRequestNumber: number): Promise<PullRequestInfo> {
    const childLogger = this.logger.child({ provider: 'github-enterprise', repository, pullRequestNumber });

    try {
      childLogger.debug('Fetching pull request');
      const pr = await this.client.get<GitHubPRResponse>(
        `/api/v3/repos/${repository}/pulls/${pullRequestNumber}`
      );

      return {
        id: pr.number,
        title: pr.title,
        description: pr.body || '',
        sourceBranch: pr.head.ref,
        targetBranch: pr.base.ref,
        author: pr.user.login,
        createdAt: new Date(pr.created_at),
        updatedAt: new Date(pr.updated_at),
        url: pr.html_url,
      };
    } catch (error) {
      childLogger.error({ err: error }, 'Failed to fetch pull request');
      if (error instanceof AppError && error.statusCode === 404) {
        throw new PullRequestNotFoundError();
      }
      throw new SourceControlFetchError('pull-request', error as Error);
    }
  }

  async getPullRequestDiff(repository: string, pullRequestNumber: number): Promise<PullRequestDiff> {
    const childLogger = this.logger.child({ provider: 'github-enterprise', repository, pullRequestNumber });

    try {
      childLogger.debug('Fetching pull request diff');
      const files = await this.client.get<GitHubFileResponse[]>(
        `/api/v3/repos/${repository}/pulls/${pullRequestNumber}/files`
      );

      const changedFiles: ChangedFile[] = files.map(file => ({
        path: file.filename,
        oldPath: file.previous_filename,
        changeType: file.status === 'removed' ? 'deleted' : file.status,
        diff: file.patch,
      }));

      const additions = files.reduce((sum, f) => sum + f.additions, 0);
      const deletions = files.reduce((sum, f) => sum + f.deletions, 0);

      return {
        files: changedFiles,
        totalChanges: files.length,
        additions,
        deletions,
      };
    } catch (error) {
      childLogger.error({ err: error }, 'Failed to fetch pull request diff');
      throw new SourceControlFetchError('diff', error as Error);
    }
  }

  async getChangedFiles(repository: string, pullRequestNumber: number): Promise<ChangedFile[]> {
    const diff = await this.getPullRequestDiff(repository, pullRequestNumber);
    return diff.files;
  }

  async close(): Promise<void> {
    await this.client.close();
  }
}