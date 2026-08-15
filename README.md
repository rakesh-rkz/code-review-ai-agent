# AI Code Review Agent

A production-ready AI-powered code review agent that integrates with multiple source control providers (Bitbucket, Azure DevOps, GitHub, GitHub Enterprise) and AI providers (OmniRoute, GitHub Copilot, Gemini CLI).

## Features

- **Multi-Provider Support**: Works with Bitbucket, Azure DevOps, GitHub, and GitHub Enterprise
- **Multiple AI Providers**: Supports OmniRoute, GitHub Copilot Enterprise, and Gemini CLI
- **Unified API**: Single endpoint `/api/v1/code-review` with provider selection via request body
- **Structured Reviews**: AI returns structured findings with severity, category, file/line references, and suggested fixes
- **Swagger/OpenAPI Documentation**: Interactive API documentation at `/docs`
- **Production Ready**: Docker support, health checks, graceful shutdown, structured logging
- **Security First**: No hardcoded secrets, environment-based configuration, secret redaction in logs
- **Extensible Architecture**: Clean provider abstractions for easy addition of new providers

## Architecture

```
┌─────────────────┐     ┌──────────────────────┐     ┌─────────────────┐
│   API Client    │────▶│  Fastify Application │────▶│ Source Control  │
│  (POST /review) │     │  (Validation, Flow)  │     │   Providers     │
└─────────────────┘     └──────────┬───────────┘     │ (Bitbucket,     │
                                   │                 │  Azure DevOps,  │
                                   ▼                 │  GitHub, GHE)   │
                        ┌──────────────────────┐     └────────┬────────┘
                        │   Code Review        │              │
                        │   Service            │              ▼
                        │ (Orchestrates Flow)  │     ┌─────────────────┐
                        └──────────┬───────────┘     │   AI Providers  │
                                   │                 │ (OmniRoute,     │
                                   ▼                 │  Copilot,       │
                        ┌──────────────────────┐     │  Gemini CLI)    │
                        │  Review Context      │     └─────────────────┘
                        │  Builder             │
                        └──────────────────────┘
```

## Quick Start

### Prerequisites

- Node.js 20+
- npm or yarn
- Docker (optional)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd code-review-ai-agent

# Install dependencies
npm install

# Copy environment example and configure
cp .env.example .env
# Edit .env with your configuration

# Run in development mode
npm run dev
```

### Using Docker

```bash
# Build and run with Docker Compose
docker-compose up --build

# Or run production image directly
docker build -t code-review-agent .
docker run --env-file .env -p 3000:3000 code-review-agent
```

## Configuration

All configuration is done via environment variables. See `.env.example` for all available options.

### Required Configuration

At minimum, you must configure:

1. **Source Control Provider** (at least one):
   - Bitbucket: `BITBUCKET_BASE_URL`, `BITBUCKET_USERNAME`, `BITBUCKET_TOKEN`
   - Azure DevOps: `AZURE_DEVOPS_BASE_URL`, `AZURE_DEVOPS_ORGANIZATION`, `AZURE_DEVOPS_PROJECT`, `AZURE_DEVOPS_TOKEN`
   - GitHub: `GITHUB_BASE_URL`, `GITHUB_PERSONAL_ACCESS_TOKEN`
   - GitHub Enterprise: `GITHUB_ENTERPRISE_BASE_URL`, `GITHUB_ENTERPRISE_PERSONAL_ACCESS_TOKEN`

2. **AI Provider** (one of):
   - OmniRoute: `OMNIROUTE_BASE_URL`, `OMNIROUTE_API_KEY`, `OMNIROUTE_MODEL`
   - GitHub Copilot: `GITHUB_COPILOT_BASE_URL`, `GITHUB_COPILOT_TOKEN`, `GITHUB_COPILOT_MODEL`
   - Gemini CLI: `GEMINI_CLI_BASE_URL`, `GEMINI_CLI_API_KEY`, `GEMINI_CLI_MODEL`, `GEMINI_CLI_AUTH_TOKEN`

## API Usage

### Trigger Code Review

```bash
curl -X POST http://localhost:3000/api/v1/code-review \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "bitbucket",
    "repository": "my-project/backend-service",
    "pullRequestNumber": 123
  }'
```

### Request Body

| Field             | Type    | Required | Description                                                                         |
| ----------------- | ------- | -------- | ----------------------------------------------------------------------------------- |
| provider          | string  | Yes      | Source control provider: `bitbucket`, `azure-devops`, `github`, `github-enterprise` |
| repository        | string  | Yes      | Repository identifier (format depends on provider)                                  |
| pullRequestNumber | integer | Yes      | Pull request number                                                                 |

### Response

**Success (200):**

```json
{
  "success": true,
  "data": {
    "provider": "bitbucket",
    "repository": "my-project/backend-service",
    "pullRequestNumber": 123,
    "review": {
      "summary": "The PR introduces a new authentication module...",
      "riskLevel": "medium",
      "findings": [
        {
          "severity": "high",
          "category": "security",
          "file": "src/auth/jwt.ts",
          "line": 42,
          "title": "Potential authorization bypass",
          "description": "The endpoint does not validate token expiration...",
          "recommendation": "Add token expiration validation",
          "suggestedFix": "if (token.exp < Date.now()) throw new Error('Token expired')"
        }
      ],
      "positives": ["Good separation of concerns", "Proper error handling"]
    }
  }
}
```

**Error (400):**

```json
{
  "success": false,
  "error": {
    "code": "INVALID_REQUEST",
    "message": "Pull request number is required and must be a positive integer"
  }
}
```

### Health Checks

```bash
# Basic health check
curl http://localhost:3000/health

# Readiness check (includes dependencies)
curl http://localhost:3000/health/ready
```

### Swagger Documentation

Access interactive API documentation at: `http://localhost:3000/docs`

## Deployment

### Environment-Specific Configuration

The application is designed to run in different environments without code changes:

```bash
# Local development
NODE_ENV=development
LOG_LEVEL=debug

# Production
NODE_ENV=production
LOG_LEVEL=info
```

### Docker Deployment

```bash
# Production
docker-compose up -d code-review-agent

# Development with hot reload
docker-compose up code-review-agent-dev
```

### Kubernetes (Example)

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: code-review-agent
spec:
  replicas: 3
  selector:
    matchLabels:
      app: code-review-agent
  template:
    metadata:
      labels:
        app: code-review-agent
    spec:
      containers:
        - name: code-review-agent
          image: your-registry/code-review-agent:latest
          ports:
            - containerPort: 3000
          envFrom:
            - secretRef:
                name: code-review-agent-secrets
          livenessProbe:
            httpGet:
              path: /health
              port: 3000
            initialDelaySeconds: 10
            periodSeconds: 30
          readinessProbe:
            httpGet:
              path: /health/ready
              port: 3000
            initialDelaySeconds: 5
            periodSeconds: 10
```

## Extending Providers

### Adding a New Source Control Provider

1. Create a new provider class implementing `SourceControlProvider` interface
2. Add it to `src/factories/sourceControl.factory.ts`
3. Add required environment variables to `src/config/index.ts`

### Adding a New AI Provider

1. Create a new provider class implementing `AIProvider` interface
2. Add it to `src/factories/aiProvider.factory.ts`
3. Add required environment variables to `src/config/index.ts`

## Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm test -- --coverage
```

## Project Structure

```
src/
├── app/
│   └── app.ts              # Fastify application setup
├── config/
│   └── index.ts            # Configuration management
├── controllers/
│   └── codeReview.controller.ts
├── factories/
│   ├── sourceControl.factory.ts
│   └── aiProvider.factory.ts
├── providers/
│   ├── sourceControl/
│   │   ├── sourceControl.provider.ts
│   │   ├── bitbucket.provider.ts
│   │   ├── azureDevOps.provider.ts
│   │   ├── github.provider.ts
│   │   └── githubEnterprise.provider.ts
│   └── ai/
│       ├── ai.provider.ts
│       ├── omniRoute.provider.ts
│       ├── githubCopilot.provider.ts
│       └── geminiCli.provider.ts
├── routes/
│   └── codeReview.routes.ts
├── services/
│   └── codeReview.service.ts
├── types/
│   └── index.ts
├── utils/
│   ├── logger.ts
│   └── httpClient.ts
├── __tests__/
│   ├── config.test.ts
│   ├── sourceControl.factory.test.ts
│   └── aiProvider.factory.test.ts
└── server.ts               # Application entry point
```

## Security Considerations

- All credentials are provided via environment variables
- Secrets are redacted in logs automatically
- Request size limits prevent abuse
- HTTP timeouts prevent hanging requests
- Input validation on all API endpoints
- Repository content treated as untrusted input
- Prompt injection protection in AI prompts

## License

MIT
