// AI Provider Factory
import { AIProvider } from '../providers/ai/ai.provider';
import { OmniRouteProvider } from '../providers/ai/omniRoute.provider';
import { GitHubCopilotProvider } from '../providers/ai/githubCopilot.provider';
import { GeminiCLIProvider } from '../providers/ai/geminiCli.provider';
import { AIProviderType } from '../types';
import { getConfig } from '../config';
import { getLogger } from '../utils/logger';
import { ConfigurationError, ValidationError } from '../types';

const providerMap: Record<AIProviderType, () => AIProvider> = {
  omniroute: () => new OmniRouteProvider(),
  'github-copilot': () => new GitHubCopilotProvider(),
  'gemini-cli': () => new GeminiCLIProvider(),
};

export class AIProviderFactory {
  private logger = getLogger();
  private instance: AIProvider | null = null;
  private lastProviderType: string | null = null;

  create(): AIProvider {
    const config = getConfig();
    const providerType = config.AI_PROVIDER;

    this.logger.debug({ provider: providerType }, 'Creating AI provider');

    const creator = providerMap[providerType];
    if (!creator) {
      throw new ValidationError(`Unsupported AI provider: ${providerType}`, { provider: providerType });
    }

    // Clear cached instance if provider type changed
    if (this.lastProviderType && this.lastProviderType !== providerType) {
      this.instance = null;
    }
    this.lastProviderType = providerType;

    if (!this.instance) {
      this.instance = creator();
    }

    return this.instance;
  }

  async close(): Promise<void> {
    if (this.instance && typeof this.instance.close === 'function') {
      try {
        await this.instance.close();
        this.logger.debug('Closed AI provider');
      } catch (error) {
        this.logger.error({ err: error }, 'Error closing AI provider');
      }
    }
    this.instance = null;
  }

  getSupportedProviders(): AIProviderType[] {
    return Object.keys(providerMap) as AIProviderType[];
  }
}

export const aiProviderFactory = new AIProviderFactory();