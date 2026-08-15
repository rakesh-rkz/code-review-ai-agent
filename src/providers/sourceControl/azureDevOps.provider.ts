// Azure DevOps Provider Implementation
import { HttpClient } from '../../utils/httpClient';
import { SourceControlProvider } from './sourceControl.provider';
import { PullRequestInfo, ChangedFile, PullRequestDiff } from '../../types';
import { getConfig } from '../../config';
import { getLogger } from '../../utils/logger';
import { AppError, PullRequestNotFoundError, SourceControlFetchError } from '../../types';

interface AzureDevOpsPRResponse {
  pullRequestId: number;
  title: string;
  description: string;
  sourceRefName: string;
  targetRefName: string;
  createdBy: { displayName: string };
  creationDate: string;
  url: string;
}

interface AzureDevOpsDiffResponse {
  changes: Array<{
    item: { path: string; originalPath?: string };
    changeType: 'add' | 'edit' | 'delete' | 'rename';
    diff?: string;
  }>;
}

export class AzureDevOpsProvider implements SourceControlProvider {
  private client: HttpClient;
  private logger = getLogger();
  private organization: string;
  private project: string;

  constructor() {
    const config = getConfig();
    this.organization = config.AZURE_DEVOPS_ORGANIZATION!;
    this.project = config.AZURE_DEVOPS_PROJECT!;
    
    this.client = new HttpClient({
      baseUrl: config.AZURE_DEVOPS_BASE_URL!,
      defaultHeaders: {
        Authorization: `Basic ${Buffer.from(`:${config.AZURE_DEVOPS_TOKEN}`).toString('base64')}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
      maxRetries: 3,
    });
  }

  getProviderName(): string {
    return 'azure-devops';
  }

  async getPullRequest(repository: string, pullRequestNumber: number): Promise<PullRequestInfo> {
    const childLogger = this.logger.child({ provider: 'azure-devops', repository, pullRequestNumber });

    try {
      childLogger.debug('Fetching pull request');
      const pr = await this.client.get<AzureDevOpsPRResponse>(
        `/${this.organization}/${this.project}/_apis/git/repositories/${repository}/pullRequests/${pullRequestNumber}?api-version=7.0`
      );

      return {
        id: pr.pullRequestId,
        title: pr.title,
        description: pr.description || '',
        sourceBranch: pr.sourceRefName.replace('refs/heads/', ''),
        targetBranch: pr.targetRefName.replace('refs/heads/', ''),
        author: pr.createdBy.displayName,
        createdAt: new Date(pr.creationDate),
        updatedAt: new Date(pr.creationDate),
        url: pr.url,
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
    const childLogger = this.logger.child({ provider: 'azure-devops', repository, pullRequestNumber });

    try {
      childLogger.debug('Fetching pull request diff');
      const diff = await this.client.get<AzureDevOpsDiffResponse>(
        `/${this.organization}/${this.project}/_apis/git/repositories/${repository}/pullRequests/${pullRequestNumber}/iterations/1/changes?api-version=7.0`
      );

      const files: ChangedFile[] = diff.changes.map(change => ({
        path: change.item.path,
        oldPath: change.item.originalPath,
        changeType: this.mapChangeType(change.changeType),
        diff: change.diff,
      }));

      const additions = files.reduce((sum, f) => sum + (f.diff?.match(/^\+/gm)?.length || 0), 0);
      const deletions = files.reduce((sum, f) => sum + (f.diff?.match(/^\-/gm)?.length || 0), 0);

      return {
        files,
        totalChanges: diff.changes.length,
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

  private mapChangeType(type: string): 'added' | 'modified' | 'deleted' | 'renamed' {
    switch (type) {
      case 'add':
        return 'added';
      case 'edit':
        return 'modified';
      case 'delete':
        return 'deleted';
      case 'rename':
        return 'renamed';
      default:
        return 'modified';
    }
  }

  async close(): Promise<void> {
    await this.client.close();
  }
}