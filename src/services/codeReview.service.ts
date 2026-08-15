// Code Review Service - Orchestrates the entire code review workflow
import { sourceControlFactory } from '../factories/sourceControl.factory';
import { aiProviderFactory } from '../factories/aiProvider.factory';
import { SourceControlProvider } from '../providers/sourceControl/sourceControl.provider';
import { AIProvider } from '../providers/ai/ai.provider';
import { CodeReviewRequest, ReviewContext, CodeReviewResult, PullRequestInfo, PullRequestDiff, ChangedFile } from '../types';
import { getLogger } from '../utils/logger';
import { ValidationError, SourceControlFetchError, AIProviderError } from '../types';

export class CodeReviewService {
  private logger = getLogger();

  async reviewCode(request: CodeReviewRequest): Promise<CodeReviewResult> {
    const startTime = Date.now();
    const { provider, repository, pullRequestNumber } = request;

    const childLogger = this.logger.child({
      provider,
      repository,
      pullRequestNumber,
      requestId: this.generateRequestId(),
    });

    childLogger.info('Starting code review workflow');

    try {
      // Step 1: Get source control provider
      childLogger.debug('Creating source control provider');
      const sourceControl = sourceControlFactory.create(provider);

      // Step 2: Fetch pull request information
      childLogger.debug('Fetching pull request');
      let pullRequest: PullRequestInfo;
      try {
        pullRequest = await sourceControl.getPullRequest(repository, pullRequestNumber);
      } catch (error) {
        childLogger.error({ err: error }, 'Failed to fetch pull request');
        throw new SourceControlFetchError('pull-request', error as Error);
      }

      // Step 3: Fetch pull request diff
      childLogger.debug('Fetching pull request diff');
      let diff: PullRequestDiff;
      try {
        diff = await sourceControl.getPullRequestDiff(repository, pullRequestNumber);
      } catch (error) {
        childLogger.error({ err: error }, 'Failed to fetch pull request diff');
        throw new SourceControlFetchError('diff', error as Error);
      }

      // Step 4: Get changed files
      childLogger.debug('Fetching changed files');
      let changedFiles: ChangedFile[];
      try {
        changedFiles = await sourceControl.getChangedFiles(repository, pullRequestNumber);
      } catch (error) {
        childLogger.error({ err: error }, 'Failed to fetch changed files');
        throw new SourceControlFetchError('diff', error as Error);
      }

      // Step 5: Build review context
      childLogger.debug('Building review context');
      const reviewContext: ReviewContext = {
        provider,
        repository,
        pullRequestNumber,
        pullRequest,
        diff,
        changedFiles,
      };

      // Step 6: Get AI provider
      childLogger.debug('Creating AI provider');
      const aiProvider = aiProviderFactory.create();

      // Step 7: Perform AI code review
      childLogger.info('Starting AI code review');
      let review: CodeReviewResult;
      try {
        review = await aiProvider.reviewCode(reviewContext);
      } catch (error) {
        childLogger.error({ err: error }, 'AI code review failed');
        throw new AIProviderError(`AI review failed: ${(error as Error).message}`);
      }

      const duration = Date.now() - startTime;
      childLogger.info({ 
        duration, 
        findingsCount: review.findings.length, 
        riskLevel: review.riskLevel 
      }, 'Code review completed successfully');

      return review;
    } catch (error) {
      const duration = Date.now() - startTime;
      childLogger.error({ err: error, duration }, 'Code review workflow failed');
      throw error;
    }
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
}

export const codeReviewService = new CodeReviewService();