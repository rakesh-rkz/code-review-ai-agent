// AI Provider Interface
import { ReviewContext, CodeReviewResult } from '../../types';

export interface AIProvider {
  /**
   * Review code based on the provided context
   */
  reviewCode(context: ReviewContext): Promise<CodeReviewResult>;

  /**
   * Get provider name
   */
  getProviderName(): string;

  /**
   * Close any open connections
   */
  close(): Promise<void>;
}
