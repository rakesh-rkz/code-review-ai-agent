// Centralized configuration module
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

  SOURCE_CONTROL_DEFAULT: z.enum(['bitbucket', 'azure-devops', 'github', 'github-enterprise']).default('bitbucket'),

  // Bitbucket
  BITBUCKET_BASE_URL: z.string().url().optional(),
  BITBUCKET_USERNAME: z.string().optional(),
  BITBUCKET_TOKEN: z.string().optional(),

  // Azure DevOps
  AZURE_DEVOPS_BASE_URL: z.string().url().optional(),
  AZURE_DEVOPS_ORGANIZATION: z.string().optional(),
  AZURE_DEVOPS_PROJECT: z.string().optional(),
  AZURE_DEVOPS_TOKEN: z.string().optional(),

  // GitHub
  GITHUB_BASE_URL: z.string().url().optional(),
  GITHUB_PERSONAL_ACCESS_TOKEN: z.string().optional(),

  // GitHub Enterprise
  GITHUB_ENTERPRISE_BASE_URL: z.string().url().optional(),
  GITHUB_ENTERPRISE_PERSONAL_ACCESS_TOKEN: z.string().optional(),

  // AI Provider
  AI_PROVIDER: z.enum(['omniroute', 'github-copilot', 'gemini-cli']).default('omniroute'),

  // OmniRoute
  OMNIROUTE_BASE_URL: z.string().url().optional(),
  OMNIROUTE_API_KEY: z.string().optional(),
  OMNIROUTE_MODEL: z.string().optional(),

  // GitHub Copilot
  GITHUB_COPILOT_BASE_URL: z.string().url().optional(),
  GITHUB_COPILOT_TOKEN: z.string().optional(),
  GITHUB_COPILOT_MODEL: z.string().optional(),

  // Gemini CLI
  GEMINI_CLI_BASE_URL: z.string().url().optional(),
  GEMINI_CLI_API_KEY: z.string().optional(),
  GEMINI_CLI_MODEL: z.string().optional(),
  GEMINI_CLI_PATH: z.string().optional(),
  GEMINI_CLI_AUTH_TOKEN: z.string().optional(),
});

type EnvConfig = z.infer<typeof envSchema>;

let config: EnvConfig | null = null;

export function loadConfig(): EnvConfig {
  if (config) {
    return config;
  }

  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const errors = result.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join('\n');
    throw new Error(`Configuration validation failed:\n${errors}`);
  }

  config = result.data;
  return config;
}

export function getConfig(): EnvConfig {
  if (!config) {
    return loadConfig();
  }
  return config;
}

export function resetConfig(): void {
  config = null;
}

export function validateRequiredConfig(): void {
  const cfg = getConfig();

  // Validate source control configuration based on default provider
  const requiredSourceControlConfig: Record<string, string[]> = {
    bitbucket: ['BITBUCKET_BASE_URL', 'BITBUCKET_USERNAME', 'BITBUCKET_TOKEN'],
    'azure-devops': ['AZURE_DEVOPS_BASE_URL', 'AZURE_DEVOPS_ORGANIZATION', 'AZURE_DEVOPS_PROJECT', 'AZURE_DEVOPS_TOKEN'],
    github: ['GITHUB_BASE_URL', 'GITHUB_PERSONAL_ACCESS_TOKEN'],
    'github-enterprise': ['GITHUB_ENTERPRISE_BASE_URL', 'GITHUB_ENTERPRISE_PERSONAL_ACCESS_TOKEN'],
  };

  const required = requiredSourceControlConfig[cfg.SOURCE_CONTROL_DEFAULT] || [];
  const missing = required.filter(key => !cfg[key as keyof EnvConfig]);

  if (missing.length > 0) {
    throw new Error(`Missing required source control configuration for ${cfg.SOURCE_CONTROL_DEFAULT}: ${missing.join(', ')}`);
  }

  // Validate AI provider configuration
  const requiredAIConfig: Record<string, string[]> = {
    omniroute: ['OMNIROUTE_BASE_URL', 'OMNIROUTE_API_KEY', 'OMNIROUTE_MODEL'],
    'github-copilot': ['GITHUB_COPILOT_BASE_URL', 'GITHUB_COPILOT_TOKEN', 'GITHUB_COPILOT_MODEL'],
    'gemini-cli': ['GEMINI_CLI_BASE_URL', 'GEMINI_CLI_API_KEY', 'GEMINI_CLI_MODEL'],
  };

  const requiredAI = requiredAIConfig[cfg.AI_PROVIDER] || [];
  const missingAI = requiredAI.filter(key => !cfg[key as keyof EnvConfig]);

  if (missingAI.length > 0) {
    throw new Error(`Missing required AI configuration for ${cfg.AI_PROVIDER}: ${missingAI.join(', ')}`);
  }
}

export function getRedactedConfig(): Record<string, string> {
  const cfg = getConfig();
  const redacted: Record<string, string> = {};

  for (const [key, value] of Object.entries(cfg)) {
    if (key.includes('TOKEN') || key.includes('KEY') || key.includes('PASSWORD') || key.includes('SECRET')) {
      redacted[key] = value ? '***REDACTED***' : 'NOT_SET';
    } else {
      redacted[key] = value !== undefined ? String(value) : 'NOT_SET';
    }
  }

  return redacted;
}
