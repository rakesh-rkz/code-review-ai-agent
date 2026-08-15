// Code Review Controller
import { FastifyRequest, FastifyReply } from 'fastify';
import { codeReviewService } from '../services/codeReview.service';
import { CodeReviewRequest, CodeReviewResponse, SourceControlProvider, AppError } from '../types';
import { getLogger } from '../utils/logger';
import { ValidationError } from '../types';

export class CodeReviewController {
  private logger = getLogger();

  async reviewCode(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const startTime = Date.now();
    const body = request.body as CodeReviewRequest;

    const childLogger = this.logger.child({
      provider: body.provider,
      repository: body.repository,
      pullRequestNumber: body.pullRequestNumber,
      requestId: `req_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    });

    childLogger.info('Received code review request');

    try {
      // Validate request
      this.validateRequest(body);

      // Perform code review
      const review = await codeReviewService.reviewCode(body);

      const duration = Date.now() - startTime;

      const response: CodeReviewResponse = {
        success: true,
        data: {
          provider: body.provider,
          repository: body.repository,
          pullRequestNumber: body.pullRequestNumber,
          review,
        },
      };

      childLogger.info({ duration, riskLevel: review.riskLevel, findingsCount: review.findings.length }, 'Code review completed');

      reply.status(200).send(response);
    } catch (error) {
      const duration = Date.now() - startTime;
      childLogger.error({ err: error, duration }, 'Code review failed');

      if (error instanceof ValidationError) {
        reply.status(400).send({
          success: false,
          error: {
            code: 'INVALID_REQUEST',
            message: error.message,
          },
        });
        return;
      }

      // Handle known error types
      if (error instanceof AppError) {
        reply.status(error.statusCode).send({
          success: false,
          error: {
            code: error.code,
            message: error.message,
          },
        });
        return;
      }

      // Generic error
      reply.status(500).send({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred',
        },
      });
    }
  }

  private validateRequest(body: CodeReviewRequest): void {
    if (!body.provider || !['bitbucket', 'azure-devops', 'github', 'github-enterprise'].includes(body.provider)) {
      throw new ValidationError('Invalid or missing provider. Must be one of: bitbucket, azure-devops, github, github-enterprise');
    }

    if (!body.repository || typeof body.repository !== 'string' || body.repository.trim() === '') {
      throw new ValidationError('Repository is required and must be a non-empty string');
    }

    if (!body.pullRequestNumber || typeof body.pullRequestNumber !== 'number' || body.pullRequestNumber <= 0) {
      throw new ValidationError('Pull request number is required and must be a positive integer');
    }
  }
}

export const codeReviewController = new CodeReviewController();