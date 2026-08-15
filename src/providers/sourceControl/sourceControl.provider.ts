// Source Control Provider Interface
import { PullRequestInfo, ChangedFile, PullRequestDiff } from '../../types';

export interface SourceControlProvider {
  /**
   * Get pull request information
   */
  getPullRequest(repository: string, pullRequestNumber: number): Promise<PullRequestInfo>;

  /**
   * Get pull request diff
   */
  getPullRequestDiff(repository: string, pullRequestNumber: number): Promise<PullRequestDiff>;

  /**
   * Get changed files in the pull request
   */
  getChangedFiles(repository: string, pullRequestNumber: number): Promise<ChangedFile[]>;

  /**
   * Get provider name
   */
  getProviderName(): string;
}