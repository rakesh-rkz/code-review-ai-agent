// Bitbucket Provider Implementation
import { HttpClient } from '../../utils/httpClient';
import { SourceControlProvider } from './sourceControl.provider';
import { PullRequestInfo, ChangedFile, PullRequestDiff } from '../../types';
import { getConfig } from '../../config';
import { getLogger } from '../../utils/logger';
import { AppError, ErrorCode, NotFoundError, PullRequestNotFoundError, SourceControlFetchError } from '../../types';

interface BitbucketPRResponse {
  id: number;
  title: string;
  description: string;
  source: {
    branch: { name: string };
  };
  destination: {
    branch: { name: string };
  };
  author: { display_name: string };
  created_on: string;
  updated_on: string;
  links: {
    html: { href: string };
  };
}

interface BitbucketDiffResponse {
  values: Array<{
    old: { path: string };
    new: { path: string };
    status: 'added' | 'modified' | 'removed' | 'renamed';
    diff?: string;
  }>;
  size: number;
}

export class BitbucketProvider implements SourceControlProvider {
  private client: HttpClient;
  private logger = getLogger();

  constructor() {
    const config = getConfig();
    this.client = new HttpClient({
      baseUrl: config.BITBUCKET_BASE_URL!,
      defaultHeaders: {
        Authorization: `Basic ${Buffer.from(`${config.BITBUCKET_USERNAME}:${config.BITBUCKET_TOKEN}`).toString('base64')}`,
      },
      timeout: 30000,
      maxRetries: 3,
    });
  }

  getProviderName(): string {
    return 'bitbucket';
  }

  async getPullRequest(repository: string, pullRequestNumber: number): Promise<PullRequestInfo> {
    const childLogger = this.logger.child({ provider: 'bitbucket', repository, pullRequestNumber });
    
    try {
      childLogger.debug('Fetching pull request');
      const pr = await this.client.get<BitbucketPRResponse>(
        `/rest/api/1.0/projects/${this.getProjectKey(repository)}/repos/${this.getRepoSlug(repository)}/pull-requests/${pullRequestNumber}`
      );

      return {
        id: pr.id,
        title: pr.title,
        description: pr.description || '',
        sourceBranch: pr.source.branch.name,
        targetBranch: pr.destination.branch.name,
        author: pr.author.display_name,
        createdAt: new Date(pr.created_on),
        updatedAt: new Date(pr.updated_on),
        url: pr.links.html.href,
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
    const childLogger = this.logger.child({ provider: 'bitbucket', repository, pullRequestNumber });

    try {
      childLogger.debug('Fetching pull request diff');
      const diff = await this.client.get<BitbucketDiffResponse>(
        `/rest/api/1.0/projects/${this.getProjectKey(repository)}/repos/${this.getRepoSlug(repository)}/pull-requests/${pullRequestNumber}/diff`
      );

      const files: ChangedFile[] = diff.values.map(file => ({
        path: file.new.path,
        oldPath: file.old.path !== file.new.path ? file.old.path : undefined,
        changeType: file.status === 'removed' ? 'deleted' : file.status,
        diff: file.diff,
      }));

      const additions = files.reduce((sum, f) => sum + (f.diff?.match(/^\+/gm)?.length || 0), 0);
      const deletions = files.reduce((sum, f) => sum + (f.diff?.match(/^\-/gm)?.length || 0), 0);

      return {
        files,
        totalChanges: diff.size,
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

  private getProjectKey(repository: string): string {
    // Bitbucket repositories are typically in format "PROJECT_KEY/repo-slug"
    // or just "repo-slug" if using default project
    const parts = repository.split('/');
    return parts.length > 1 ? parts[0] : 'DEFAULT';
  }

  private getRepoSlug(repository: string): string {
    const parts = repository.split('/');
    return parts.length > 1 ? parts[1] : parts[0];
  }

  async close(): Promise<void> {
    await this.client.close();
  }
}