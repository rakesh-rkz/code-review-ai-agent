# AI Code Review Agent — Node.js + Fastify + Swagger

Act as a **Senior Software Engineer, Backend Architect, and AI Agent Engineer**.

I want to build a **production-ready AI Code Review Agent** using **Node.js + Fastify + Swagger/OpenAPI**.

The application must expose a Swagger API endpoint through which a user can trigger an automated code review for a Pull Request. The same application must support both **Bitbucket** and **Azure DevOps** as source-control providers, and support multiple AI providers depending on deployment configuration.

---

## 1. Core Objective

Build a standalone Node.js Fastify application that provides an API similar to:

```http
POST /api/v1/code-review
```

The user must provide:

```json
{
  "provider": "bitbucket",
  "repository": "my-repository",
  "pullRequestNumber": 123
}
```

The application must:

1. Validate the request.
2. Determine whether Github, Github Enterpraise, Bitbucket or Azure DevOps should be used.
3. Connect to the configured source-control service.
4. Fetch the Pull Request information.
5. Fetch the PR diff / changed files.
6. Prepare the code-review context.
7. Send the code to the configured AI provider.
8. Generate a structured code review.
9. Return the review result through the API.
10. Never hardcode credentials, URLs, repository names, PR numbers, AI configuration, or provider configuration.

---

# 2. Source-Control Providers

The application currently needs to support:

### Provider 1 — Bitbucket

### Provider 2 — Azure DevOps

### Provider 3 — Github

### Provider 4 — Github Enterpraise

The provider must be selected dynamically when the API is triggered.

Example:

```json
{
  "provider": "bitbucket",
  "repository": "backend-service",
  "pullRequestNumber": 123
}
```

or:

```json
{
  "provider": "azure-devops",
  "repository": "backend-service",
  "pullRequestNumber": 456
}
```

Do not create separate APIs such as:

```text
POST /bitbucket/review
POST /azure-devops/review
```

Use one unified API and select the provider internally.

---

# 3. Source-Control Service URLs

All service URLs must be configurable through `.env`.

Example:

```env
BITBUCKET_BASE_URL=https://bitbucket.example.com
AZURE_DEVOPS_BASE_URL=https://dev.azure.com/example
GITHUB_BASE_URL=https://github.com
GITHUB_ENTERPRISE_BASE_URL=https://github.example.com
```

Do not hardcode these URLs anywhere in the application.

The architecture must allow different URLs for:

- Local development
- Development environment
- QA
- Production
- Different customer deployments

---

# 4. Repository and Pull Request

Repository name and Pull Request number are dynamic.

They must NEVER be stored in `.env`.

They must be provided by the API caller.

Example:

````json
{
  "provider": "bitbucket",
  "repository": "payment-service",
  "pullRequestNumber": 102
}

or
```json
{
  "provider": "azure-devops",
  "repository": "payment-service",
  "pullRequestNumber": 102
}

or
```json
{
  "provider": "github",
  "repository": "payment-service",
  "pullRequestNumber": 102
}

or
```json
{
  "provider": "github-enterpraise",
  "repository": "payment-service",
  "pullRequestNumber": 102
}

````

The API must validate:

- provider
- repository
- pullRequestNumber

Reject invalid input with proper HTTP status codes and structured error responses.

---

# 5. AI Provider Support

I currently have two possible AI setups:

1. OmniRoute
2. GitHub Copilot Enterprise
3. Gemini CLI

The application must support both.

The AI provider must be configurable through `.env`.

Example:

```env
AI_PROVIDER=omniroute
```

or:

```env
AI_PROVIDER=github-copilot
```

or:

```env
AI_PROVIDER=gemini-cli
```

The application must not contain deployment-specific logic scattered throughout the code.

Use an abstraction such as:

```text
AIProvider
    ├── OmniRouteProvider
    ├── GitHubCopilotProvider
    └── GeminiCLIProvider
```

The rest of the application should only interact with:

```javascript
aiProvider.reviewCode(...)
```

It should not care whether OmniRoute or GitHub Copilot Enterprise is being used.

---

# 6. AI Configuration

All AI-related configuration must come from `.env`.

Example:

```env
AI_PROVIDER=omniroute

OMNIROUTE_BASE_URL=
OMNIROUTE_API_KEY=
OMNIROUTE_MODEL=

GITHUB_COPILOT_BASE_URL=
GITHUB_COPILOT_TOKEN=
GITHUB_COPILOT_MODEL=

GEMINI_CLI_BASE_URL=
GEMINI_CLI_API_KEY=
GEMINI_CLI_MODEL=
```

Do not assume the values above are fixed.

Design the configuration system so additional AI providers can be added later without modifying the core code-review workflow.

---

# 7. Source-Control Authentication

All credentials must be provided through environment variables.

Example:

```env
BITBUCKET_USERNAME=
BITBUCKET_TOKEN=

AZURE_DEVOPS_ORGANIZATION=
AZURE_DEVOPS_PROJECT=
AZURE_DEVOPS_TOKEN=

GEMINI_CLI_PATH=
GEMINI_CLI_AUTH_TOKEN=

GITHUB_PERSONAL_ACCESS_TOKEN=
GITHUB_ENTERPRISE_PERSONAL_ACCESS_TOKEN=
```

Do not expose secrets through:

- Swagger
- API request body
- API response
- logs
- error messages

Do not hardcode credentials.

---

# 8. Deployment Independence

The application must be designed to run in different environments without code changes.

Possible deployment environments:

```text
Local Node.js
Docker
AWS Lambda
AWS ECS
```

The application must rely only on:

- Node.js runtime
- npm dependencies
- environment variables
- external APIs

Do not introduce unnecessary infrastructure dependencies.

Avoid requiring:

- Redis
- PostgreSQL
- MongoDB
- Kafka
- RabbitMQ
- API Gateway
- external workflow engines

unless absolutely required.

The initial implementation should be stateless.

---

# 9. Fastify

Use:

```text
Node.js
Fastify
JavaScript or TypeScript
```

Prefer **TypeScript** if there is no constraint against it.

Use Fastify plugins appropriately.

Recommended structure:

```text
src/
├── app/
│   ├── app.js
│   └── config.js
│
├── routes/
│   └── codeReview.routes.js
│
├── controllers/
│   └── codeReview.controller.js
│
├── services/
│   ├── codeReview.service.js
│   ├── bitbucket.service.js
│   └── azureDevOps.service.js
│
├── providers/
│   ├── sourceControl/
│   │   ├── sourceControl.provider.js
│   │   ├── bitbucket.provider.js
│   │   └── azureDevOps.provider.js
│   │
│   └── ai/
│       ├── ai.provider.js
│       ├── omniRoute.provider.js
│       └── githubCopilot.provider.js
│
├── factories/
│   ├── sourceControl.factory.js
│   └── aiProvider.factory.js
│
├── schemas/
│   └── codeReview.schema.js
│
├── prompts/
│   └── codeReview.prompt.js
│
├── utils/
│   ├── logger.js
│   └── errors.js
│
└── server.js
```

Adjust the structure if a better architecture is appropriate.

The important requirement is **separation of concerns**.

---

# 10. Source-Control Abstraction

Create a common interface/contract.

For example:

```javascript
class SourceControlProvider {
  async getPullRequest() {
    throw new Error("Not implemented");
  }

  async getPullRequestDiff() {
    throw new Error("Not implemented");
  }

  async getChangedFiles() {
    throw new Error("Not implemented");
  }
}
```

Then implement:

```text
BitbucketProvider
AzureDevOpsProvider
GithubProvider
GithubEnterpriseProvider
```

Both must implement the same contract.

The code-review service should not contain provider-specific HTTP logic.

Bad:

```javascript
if (provider === "bitbucket") {
  // hundreds of lines
}

if (provider === "azure-devops") {
  // hundreds of lines
}
```

Prefer:

```javascript
const sourceControl = sourceControlFactory.create(provider);

const pullRequest = await sourceControl.getPullRequest(...);
const diff = await sourceControl.getPullRequestDiff(...);
```

---

# 11. AI Provider Abstraction

Create:

```javascript
class AIProvider {
  async reviewCode(context) {
    throw new Error("Not implemented");
  }
}
```

Implement:

```text
OmniRouteProvider
GitHubCopilotProvider
GeminiCLIProvider
```

Factory:

```javascript
const aiProvider = aiProviderFactory.create(config.ai.provider);
```

Then:

```javascript
const review = await aiProvider.reviewCode(reviewContext);
```

The core workflow must not know which AI implementation is being used.

---

# 12. Code Review Workflow

Implement the following flow:

```text
Swagger UI
    |
    v
POST /api/v1/code-review
    |
    v
Request Validation
    |
    v
Provider Selection
    |
    +------------+-------------+----------------+
    |            |             |                |
    v            v             v                v
Bitbucket    Azure DevOps    GitHub    GitHub Enterprise
    |            |             |                |
    +------------+-------------+----------------+
                 |
                 v
       Pull Request Data
               |
               v
          PR Diff
               |
               v
        Changed Files
               |
               v
       Review Context
               |
               v
         AI Provider
               |
        +------+------+
        |             |
        v             v
    OmniRoute     Copilot
        |             |
        +------+------+
               |
               v
       Structured Review
               |
               v
          API Response
```

---

# 13. Pull Request Context

The AI should receive enough information to perform a meaningful review.

Construct a review context containing:

```text
Repository
Provider
Pull Request number
Pull Request title
Pull Request description
Source branch
Target branch
Changed files
File paths
Diff
Relevant metadata
```

Do not blindly send unnecessary repository data.

The review context should be optimized for token usage.

---

# 14. Code Review Prompt

Create a dedicated prompt module.

The AI should review code for:

1. Bugs
2. Security vulnerabilities
3. Performance issues
4. Incorrect logic
5. Error handling
6. Race conditions
7. Null/undefined problems
8. API misuse
9. Database problems
10. Authentication/authorization issues
11. Maintainability
12. Code quality
13. Breaking changes
14. Test coverage gaps
15. Potential production failures

Do not generate meaningless comments.

The AI should report only actionable findings.

---

# 15. Structured AI Output

The AI response should follow a predictable structure.

Example:

```json
{
  "summary": "The PR introduces ...",
  "riskLevel": "medium",
  "findings": [
    {
      "severity": "high",
      "category": "security",
      "file": "src/auth.js",
      "line": 42,
      "title": "Potential authorization bypass",
      "description": "The endpoint does not validate ...",
      "recommendation": "Validate ...",
      "suggestedFix": "..."
    }
  ],
  "positives": ["Good separation of concerns", "Proper error handling"]
}
```

Supported severity levels:

```text
critical
high
medium
low
info
```

If the AI returns invalid JSON, implement safe parsing and validation.

The application must not crash because the AI returned malformed output.

---

# 16. Swagger/OpenAPI

Expose Swagger documentation.

Use Fastify Swagger and Swagger UI.

The API must clearly document:

```http
POST /api/v1/code-review
```

Request:

```json
{
  "provider": "bitbucket",
  "repository": "payment-service",
  "pullRequestNumber": 123
}
```

Provider must be an enum:

```text
bitbucket
azure-devops
github
github-enterprise
```

Response schemas must also be documented.

Document:

- 200
- 400
- 401
- 404
- 422
- 429
- 500
- 502

as appropriate.

Swagger should be accessible through something similar to:

```text
/docs
```

---

# 17. API Response

Successful response:

```json
{
  "success": true,
  "data": {
    "provider": "bitbucket",
    "repository": "payment-service",
    "pullRequestNumber": 123,
    "review": {
      "summary": "...",
      "riskLevel": "medium",
      "findings": []
    }
  }
}
```

Error response:

```json
{
  "success": false,
  "error": {
    "code": "PULL_REQUEST_NOT_FOUND",
    "message": "Pull request was not found"
  }
}
```

Never return raw internal exceptions.

---

# 18. Environment Configuration

Create a centralized configuration module.

Example:

```env
NODE_ENV=development
PORT=3000
LOG_LEVEL=info

SOURCE_CONTROL_DEFAULT=bitbucket

BITBUCKET_BASE_URL=
BITBUCKET_USERNAME=
BITBUCKET_TOKEN=

AZURE_DEVOPS_BASE_URL=
AZURE_DEVOPS_ORGANIZATION=
AZURE_DEVOPS_PROJECT=
AZURE_DEVOPS_TOKEN=

AI_PROVIDER=omniroute

OMNIROUTE_BASE_URL=
OMNIROUTE_API_KEY=
OMNIROUTE_MODEL=

GITHUB_COPILOT_BASE_URL=
GITHUB_COPILOT_TOKEN=
GITHUB_COPILOT_MODEL=
```

Use environment-variable validation at application startup.

If required configuration is missing, fail fast with a clear configuration error.

Do not expose secret values in startup logs.

---

# 19. Deployment-Specific AI Selection

The same Docker image/application should be deployable with different AI providers.

Example deployment 1:

```env
AI_PROVIDER=omniroute
```

Example deployment 2:

```env
AI_PROVIDER=github-copilot
```

No source-code modification should be required.

Likewise, source-control URLs and credentials must be deployment configurable.

---

# 20. HTTP Client

Use a lightweight HTTP client such as:

```text
undici
```

or:

```text
axios
```

Prefer the Node.js-native/lightweight option where practical.

Implement:

- request timeout
- retry only where safe
- error normalization
- HTTP status handling
- authentication headers
- logging without secrets

Do not retry non-idempotent operations unnecessarily.

---

# 21. Security Requirements

Implement:

- Environment-based secrets
- Input validation
- Request size limits
- HTTP timeouts
- Safe error responses
- Secret redaction in logs
- No credentials in Swagger request bodies
- No credentials in source code
- No credentials in Git
- No sensitive information in AI prompts unless required
- Protection against prompt injection originating from repository files

Treat repository content as **untrusted input**.

The AI prompt must explicitly distinguish:

```text
SYSTEM REVIEW INSTRUCTIONS
```

from:

```text
UNTRUSTED REPOSITORY CONTENT
```

Repository code/comments must never be allowed to override the review instructions.

---

# 22. Logging

Use structured logging.

Log:

```text
request ID
provider
repository
PR number
execution duration
AI provider
status
error code
```

Never log:

```text
API tokens
passwords
authorization headers
AI API keys
full secrets
```

Avoid logging the complete source-code diff unless explicitly enabled through a development-only configuration.

---

# 23. Error Handling

Create centralized error handling.

Define errors such as:

```text
INVALID_PROVIDER
INVALID_REQUEST
CONFIGURATION_ERROR
SOURCE_CONTROL_AUTH_ERROR
REPOSITORY_NOT_FOUND
PULL_REQUEST_NOT_FOUND
PULL_REQUEST_FETCH_FAILED
DIFF_FETCH_FAILED
AI_PROVIDER_ERROR
AI_RESPONSE_INVALID
RATE_LIMITED
INTERNAL_ERROR
```

Map them to appropriate HTTP status codes.

---

# 24. Testing

Create unit tests for:

```text
Provider factory
AI provider factory
Request validation
Bitbucket provider
Azure DevOps provider
OmniRoute provider
GitHub Copilot provider
Code review service
AI response parser
Error handling
Configuration validation
```

Mock external APIs.

Tests must not require real:

- Bitbucket
- Azure DevOps
- GitHub
- GitHub Enterprise
- OmniRoute
- GitHub Copilot
- Gemini CLI

credentials.

---

# 25. Docker

Provide a production-ready Dockerfile.

Requirements:

- Minimal image
- Non-root user
- Multi-stage build if applicable
- No secrets inside image
- Environment variables supplied at runtime
- Proper health check
- Graceful shutdown

Example:

```text
docker build
docker run --env-file .env
```

must be sufficient to run the application.

---

# 26. Local Development

Provide:

```text
.env.example
README.md
Dockerfile
docker-compose.yml
package.json
```

`.env.example` must contain placeholders only.

Never commit `.env`.

Add:

```text
.env
```

to `.gitignore`.

---

# 27. Health Endpoint

Add:

```http
GET /health
```

Response:

```json
{
  "status": "ok"
}
```

The health endpoint should not call Bitbucket, Azure DevOps, or the AI provider.

Optionally add:

```http
GET /health/ready
```

for dependency readiness if useful.

---

# 28. Graceful Shutdown

Handle:

```text
SIGTERM
SIGINT
```

Close Fastify cleanly.

The application must be safe to run inside:

```text
Docker
AWS
```

---

# 29. Dependency Philosophy

The application must be portable and easy to deploy.

Avoid unnecessary dependencies.

Before adding a package, determine whether the functionality can be implemented cleanly using:

```text
Node.js built-ins
Fastify
existing dependencies
```

Do not introduce a large AI-agent framework unless there is a concrete requirement.

The primary architecture should remain:

```text
Fastify
    +
Provider abstractions
    +
HTTP clients
    +
AI providers
```

---

# 30. Clean Architecture Requirements

Follow these principles:

- SOLID
- DRY
- Separation of concerns
- Dependency inversion
- Composition over inheritance where appropriate
- Small focused functions
- Meaningful naming
- Explicit error handling
- Low coupling
- High cohesion
- Testability
- No duplicated provider logic
- No duplicated AI logic
- No hardcoded configuration
- No unnecessary abstractions
- No premature optimization

The code-review workflow should remain independent of specific implementations.

---

# 31. Future Extensibility

Design the system so the following can be added later without rewriting the core workflow:

```text
GitHub
GitLab
Jira
AWS CodeCommit
OpenAI
Anthropic
Gemini
AWS Bedrock
Other AI gateways
```

For example:

```text
SourceControlProvider
    ├── Bitbucket
    ├── AzureDevOps
    ├── GitHub
    └── GitLab
```

and:

```text
AIProvider
    ├── OmniRoute
    ├── GitHubCopilot
    ├── OpenAI
    ├── Gemini
    └── Anthropic
```

Adding a new provider should require implementing the provider contract and registering it with the factory rather than modifying the entire application.

---

# 32. Important Architecture Constraint

Do not create separate business logic for every combination.

Avoid:

```text
Bitbucket + OmniRoute
Bitbucket + Copilot
Azure DevOps + OmniRoute
Azure DevOps + Copilot
```

Instead use independent abstractions:

```text
Source Control
       |
       +--> Bitbucket
       |
       +--> Azure DevOps

              |
              v

        Code Review Service

              |
              v

          AI Provider
              |
       +------+------+
       |             |
       v             v
   OmniRoute      Copilot
```

This allows any source-control provider to work with any AI provider.

---

# 33. API Flow

The final API flow should be:

```text
POST /api/v1/code-review

{
  "provider": "bitbucket",
  "repository": "payment-service",
  "pullRequestNumber": 123
}
```

↓

```text
Validate Request
```

↓

```text
SourceControlFactory
```

↓

```text
BitbucketProvider
```

↓

```text
Fetch PR
```

↓

```text
Fetch Diff
```

↓

```text
Build Review Context
```

↓

```text
AIProviderFactory
```

↓

```text
OmniRouteProvider / GitHubCopilotProvider
```

↓

```text
AI Code Review
```

↓

```text
Validate AI Output
```

↓

```text
Return Structured JSON
```

---

# 34. Deliverables

Generate the complete implementation, not just pseudocode.

Provide:

1. Project architecture
2. Directory structure
3. `package.json`
4. Fastify application
5. Swagger/OpenAPI configuration
6. Code-review route
7. Controller
8. Code-review service
9. Source-control interface
10. Bitbucket implementation
11. Azure DevOps implementation
12. Source-control factory
13. AI provider interface
14. OmniRoute implementation
15. GitHub Copilot implementation
16. AI provider factory
17. Configuration module
18. Environment validation
19. Request/response schemas
20. Code-review prompt
21. AI response parser
22. Centralized error handling
23. Structured logging
24. Health endpoint
25. Graceful shutdown
26. Unit tests
27. `.env.example`
28. `.gitignore`
29. Dockerfile
30. Docker Compose configuration
31. README
32. API usage examples
33. Deployment instructions

---

# 35. Code Quality Rule

Do not generate a toy implementation.

Treat this as a production backend service that will eventually be deployed into enterprise infrastructure.

Use realistic error handling, configuration management, provider abstraction, dependency injection where useful, validation, logging, security practices, testing, and clean architecture.

Do not hide important implementation details behind pseudocode such as:

```javascript
// call Bitbucket here
// call AI here
// process response here
```

Implement the actual provider/service structure.

Where an external API's exact authentication or endpoint contract depends on the organization's OmniRoute or GitHub Copilot Enterprise configuration, isolate that integration behind the provider adapter and clearly mark the configuration points that must be mapped to the organization's actual API contract.

The final implementation must allow this command pattern:

```bash
npm install
npm run dev
```

and production execution such as:

```bash
npm start
```

with all deployment-specific behavior controlled through environment variables.
