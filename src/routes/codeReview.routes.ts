// Code Review Routes with Swagger Documentation
import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { codeReviewController } from '../controllers/codeReview.controller';
import { CodeReviewRequest, CodeReviewResponse, HealthResponse, ReadyResponse, ErrorCode } from '../types';

const codeReviewRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  // Health check endpoint
  fastify.get<{ Reply: HealthResponse }>('/health', {
    schema: {
      tags: ['Health'],
      summary: 'Health check endpoint',
      description: 'Returns the health status of the service',
      response: {
        200: {
          type: 'object',
          properties: {
            status: { type: 'string', enum: ['ok'] },
          },
        },
      },
    },
  }, async () => ({ status: 'ok' }));

  // Readiness check endpoint
  fastify.get<{ Reply: ReadyResponse }>('/health/ready', {
    schema: {
      tags: ['Health'],
      summary: 'Readiness check endpoint',
      description: 'Returns the readiness status of the service and its dependencies',
      response: {
        200: {
          type: 'object',
          properties: {
            status: { type: 'string', enum: ['ready'] },
            dependencies: {
              type: 'object',
              properties: {
                sourceControl: { type: 'boolean' },
                aiProvider: { type: 'boolean' },
              },
            },
          },
        },
      },
    },
  }, async () => ({
    status: 'ready',
    dependencies: {
      sourceControl: true,
      aiProvider: true,
    },
  }));

  // Code review endpoint
  fastify.post<{ Body: CodeReviewRequest; Reply: CodeReviewResponse }>('/api/v1/code-review', {
    schema: {
      tags: ['Code Review'],
      summary: 'Trigger automated code review for a Pull Request',
      description: 'Initiates a code review for the specified pull request using the configured source control and AI providers',
      body: {
        type: 'object',
        required: ['provider', 'repository', 'pullRequestNumber'],
        properties: {
          provider: {
            type: 'string',
            enum: ['bitbucket', 'azure-devops', 'github', 'github-enterprise'],
            description: 'Source control provider',
          },
          repository: {
            type: 'string',
            description: 'Repository name (format depends on provider)',
          },
          pullRequestNumber: {
            type: 'integer',
            minimum: 1,
            description: 'Pull request number',
          },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                provider: { type: 'string' },
                repository: { type: 'string' },
                pullRequestNumber: { type: 'integer' },
                review: {
                  type: 'object',
                  properties: {
                    summary: { type: 'string' },
                    riskLevel: { type: 'string', enum: ['critical', 'high', 'medium', 'low'] },
                    findings: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          severity: { type: 'string', enum: ['critical', 'high', 'medium', 'low', 'info'] },
                          category: { type: 'string' },
                          file: { type: 'string' },
                          line: { type: 'integer' },
                          title: { type: 'string' },
                          description: { type: 'string' },
                          recommendation: { type: 'string' },
                          suggestedFix: { type: 'string' },
                        },
                        required: ['severity', 'category', 'file', 'line', 'title', 'description', 'recommendation'],
                      },
                    },
                    positives: { type: 'array', items: { type: 'string' } },
                  },
                  required: ['summary', 'riskLevel', 'findings', 'positives'],
                },
              },
              required: ['provider', 'repository', 'pullRequestNumber', 'review'],
            },
          },
        },
        400: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string', enum: ['INVALID_REQUEST'] },
                message: { type: 'string' },
              },
            },
          },
        },
        401: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string', enum: ['SOURCE_CONTROL_AUTH_ERROR'] },
                message: { type: 'string' },
              },
            },
          },
        },
        404: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string', enum: ['REPOSITORY_NOT_FOUND', 'PULL_REQUEST_NOT_FOUND'] },
                message: { type: 'string' },
              },
            },
          },
        },
        422: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string', enum: ['AI_RESPONSE_INVALID'] },
                message: { type: 'string' },
              },
            },
          },
        },
        429: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string', enum: ['RATE_LIMITED'] },
                message: { type: 'string' },
              },
            },
          },
        },
        500: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string', enum: ['CONFIGURATION_ERROR', 'INTERNAL_ERROR'] },
                message: { type: 'string' },
              },
            },
          },
        },
        502: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string', enum: ['PULL_REQUEST_FETCH_FAILED', 'DIFF_FETCH_FAILED', 'AI_PROVIDER_ERROR'] },
                message: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, codeReviewController.reviewCode.bind(codeReviewController));
};

export default codeReviewRoutes;