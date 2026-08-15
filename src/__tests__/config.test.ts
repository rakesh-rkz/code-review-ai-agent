// Configuration Tests
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('Configuration', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should load default configuration', async () => {
    process.env.NODE_ENV = 'development';
    process.env.PORT = '3000';
    
    const { loadConfig } = await import('../config');
    const config = loadConfig();
    
    expect(config.NODE_ENV).toBe('development');
    expect(config.PORT).toBe(3000);
    expect(config.LOG_LEVEL).toBe('info');
    expect(config.SOURCE_CONTROL_DEFAULT).toBe('bitbucket');
    expect(config.AI_PROVIDER).toBe('omniroute');
  });

  it('should validate required source control config for bitbucket', async () => {
    process.env.NODE_ENV = 'development';
    process.env.SOURCE_CONTROL_DEFAULT = 'bitbucket';
    process.env.BITBUCKET_BASE_URL = 'https://bitbucket.example.com';
    process.env.BITBUCKET_USERNAME = 'user';
    process.env.BITBUCKET_TOKEN = 'token';
    process.env.AI_PROVIDER = 'omniroute';
    process.env.OMNIROUTE_BASE_URL = 'https://api.omniroute.com';
    process.env.OMNIROUTE_API_KEY = 'key';
    process.env.OMNIROUTE_MODEL = 'model';

    const { validateRequiredConfig } = await import('../config');
    expect(() => validateRequiredConfig()).not.toThrow();
  });

  it('should throw error for missing bitbucket config', async () => {
    process.env.NODE_ENV = 'development';
    process.env.SOURCE_CONTROL_DEFAULT = 'bitbucket';
    process.env.AI_PROVIDER = 'omniroute';
    process.env.OMNIROUTE_BASE_URL = 'https://api.omniroute.com';
    process.env.OMNIROUTE_API_KEY = 'key';
    process.env.OMNIROUTE_MODEL = 'model';

    const { validateRequiredConfig } = await import('../config');
    expect(() => validateRequiredConfig()).toThrow('Missing required source control configuration for bitbucket');
  });

  it('should validate required AI config for omniroute', async () => {
    process.env.NODE_ENV = 'development';
    process.env.SOURCE_CONTROL_DEFAULT = 'bitbucket';
    process.env.BITBUCKET_BASE_URL = 'https://bitbucket.example.com';
    process.env.BITBUCKET_USERNAME = 'user';
    process.env.BITBUCKET_TOKEN = 'token';
    process.env.AI_PROVIDER = 'omniroute';

    const { validateRequiredConfig } = await import('../config');
    expect(() => validateRequiredConfig()).toThrow('Missing required AI configuration for omniroute');
  });

  it('should redact sensitive values in getRedactedConfig', async () => {
    process.env.NODE_ENV = 'development';
    process.env.BITBUCKET_TOKEN = 'secret-token';
    process.env.OMNIROUTE_API_KEY = 'secret-key';
    process.env.PORT = '3000';

    const { loadConfig, getRedactedConfig } = await import('../config');
    loadConfig();
    const redacted = getRedactedConfig();

    expect(redacted.BITBUCKET_TOKEN).toBe('***REDACTED***');
    expect(redacted.OMNIROUTE_API_KEY).toBe('***REDACTED***');
    expect(redacted.PORT).toBe('3000');
  });
});