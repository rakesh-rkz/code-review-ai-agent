// Source Control Factory Tests
import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('SourceControlFactory', () => {
  beforeEach(() => {
    vi.resetModules();
    process.env = {
      ...process.env,
      NODE_ENV: 'development',
      BITBUCKET_BASE_URL: 'https://bitbucket.example.com',
      BITBUCKET_USERNAME: 'user',
      BITBUCKET_TOKEN: 'token',
      AZURE_DEVOPS_BASE_URL: 'https://dev.azure.com/example',
      AZURE_DEVOPS_ORGANIZATION: 'org',
      AZURE_DEVOPS_PROJECT: 'project',
      AZURE_DEVOPS_TOKEN: 'token',
      GITHUB_BASE_URL: 'https://github.com',
      GITHUB_PERSONAL_ACCESS_TOKEN: 'token',
      GITHUB_ENTERPRISE_BASE_URL: 'https://github.example.com',
      GITHUB_ENTERPRISE_PERSONAL_ACCESS_TOKEN: 'token',
      AI_PROVIDER: 'omniroute',
      OMNIROUTE_BASE_URL: 'https://api.omniroute.com',
      OMNIROUTE_API_KEY: 'key',
      OMNIROUTE_MODEL: 'model',
    };
  });

  it('should create Bitbucket provider', async () => {
    const { sourceControlFactory } = await import('../factories/sourceControl.factory');
    const provider = sourceControlFactory.create('bitbucket');
    expect(provider.getProviderName()).toBe('bitbucket');
  });

  it('should create Azure DevOps provider', async () => {
    const { sourceControlFactory } = await import('../factories/sourceControl.factory');
    const provider = sourceControlFactory.create('azure-devops');
    expect(provider.getProviderName()).toBe('azure-devops');
  });

  it('should create GitHub provider', async () => {
    const { sourceControlFactory } = await import('../factories/sourceControl.factory');
    const provider = sourceControlFactory.create('github');
    expect(provider.getProviderName()).toBe('github');
  });

  it('should create GitHub Enterprise provider', async () => {
    const { sourceControlFactory } = await import('../factories/sourceControl.factory');
    const provider = sourceControlFactory.create('github-enterprise');
    expect(provider.getProviderName()).toBe('github-enterprise');
  });

  it('should throw ValidationError for unsupported provider', async () => {
    const { sourceControlFactory } = await import('../factories/sourceControl.factory');
    const { ValidationError } = await import('../types');
    expect(() => sourceControlFactory.create('gitlab' as any)).toThrow(ValidationError);
    expect(() => sourceControlFactory.create('gitlab' as any)).toThrow('Unsupported source control provider');
  });

  it('should return supported providers', async () => {
    const { sourceControlFactory } = await import('../factories/sourceControl.factory');
    const providers = sourceControlFactory.getSupportedProviders();
    expect(providers).toEqual(['bitbucket', 'azure-devops', 'github', 'github-enterprise']);
  });

  it('should return singleton instances', async () => {
    const { sourceControlFactory } = await import('../factories/sourceControl.factory');
    const provider1 = sourceControlFactory.create('bitbucket');
    const provider2 = sourceControlFactory.create('bitbucket');
    expect(provider1).toBe(provider2);
  });
});