// AI Provider Factory Tests
import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('AIProviderFactory', () => {
  beforeEach(() => {
    vi.resetModules();
    process.env = {
      ...process.env,
      NODE_ENV: 'development',
      BITBUCKET_BASE_URL: 'https://bitbucket.example.com',
      BITBUCKET_USERNAME: 'user',
      BITBUCKET_TOKEN: 'token',
      AI_PROVIDER: 'omniroute',
      OMNIROUTE_BASE_URL: 'https://api.omniroute.com',
      OMNIROUTE_API_KEY: 'key',
      OMNIROUTE_MODEL: 'model',
    };
  });

  it('should create OmniRoute provider', async () => {
    const { aiProviderFactory } = await import('../factories/aiProvider.factory');
    const provider = aiProviderFactory.create();
    expect(provider.getProviderName()).toBe('omniroute');
  });

  it('should create GitHub Copilot provider when configured', async () => {
    vi.resetModules();
    process.env = {
      ...process.env,
      NODE_ENV: 'development',
      BITBUCKET_BASE_URL: 'https://bitbucket.example.com',
      BITBUCKET_USERNAME: 'user',
      BITBUCKET_TOKEN: 'token',
      AI_PROVIDER: 'github-copilot',
      GITHUB_COPILOT_BASE_URL: 'https://api.githubcopilot.com',
      GITHUB_COPILOT_TOKEN: 'token',
      GITHUB_COPILOT_MODEL: 'model',
    };
    
    const { aiProviderFactory } = await import('../factories/aiProvider.factory');
    const provider = aiProviderFactory.create();
    expect(provider.getProviderName()).toBe('github-copilot');
  });

  it('should create Gemini CLI provider when configured', async () => {
    vi.resetModules();
    process.env = {
      ...process.env,
      NODE_ENV: 'development',
      BITBUCKET_BASE_URL: 'https://bitbucket.example.com',
      BITBUCKET_USERNAME: 'user',
      BITBUCKET_TOKEN: 'token',
      AI_PROVIDER: 'gemini-cli',
      GEMINI_CLI_BASE_URL: 'https://api.gemini.com',
      GEMINI_CLI_API_KEY: 'key',
      GEMINI_CLI_MODEL: 'model',
      GEMINI_CLI_AUTH_TOKEN: 'auth-token',
    };
    
    const { aiProviderFactory } = await import('../factories/aiProvider.factory');
    const provider = aiProviderFactory.create();
    expect(provider.getProviderName()).toBe('gemini-cli');
  });

  it('should throw error for unsupported provider (config validation)', async () => {
    vi.resetModules();
    // Set valid config first, then override AI_PROVIDER to invalid value
    process.env = {
      ...process.env,
      NODE_ENV: 'development',
      BITBUCKET_BASE_URL: 'https://bitbucket.example.com',
      BITBUCKET_USERNAME: 'user',
      BITBUCKET_TOKEN: 'token',
      AI_PROVIDER: 'omniroute', // Valid initially to pass config validation
      OMNIROUTE_BASE_URL: 'https://api.omniroute.com',
      OMNIROUTE_API_KEY: 'key',
      OMNIROUTE_MODEL: 'model',
    };
    
    const { aiProviderFactory } = await import('../factories/aiProvider.factory');
    const { resetConfig } = await import('../config');
    
    // Now override to invalid value and reset config cache
    process.env.AI_PROVIDER = 'openai';
    resetConfig();
    
    // Config validation happens first, so we expect config validation error
    expect(() => aiProviderFactory.create()).toThrow('Configuration validation failed');
    expect(() => aiProviderFactory.create()).toThrow('Invalid enum value');
  });

  it('should return supported providers', async () => {
    const { aiProviderFactory } = await import('../factories/aiProvider.factory');
    const providers = aiProviderFactory.getSupportedProviders();
    expect(providers).toEqual(['omniroute', 'github-copilot', 'gemini-cli']);
  });

  it('should return singleton instance', async () => {
    const { aiProviderFactory } = await import('../factories/aiProvider.factory');
    const provider1 = aiProviderFactory.create();
    const provider2 = aiProviderFactory.create();
    expect(provider1).toBe(provider2);
  });
});