// Source Control Provider Factory
import { SourceControlProvider } from '../providers/sourceControl/sourceControl.provider';
import { BitbucketProvider } from '../providers/sourceControl/bitbucket.provider';
import { AzureDevOpsProvider } from '../providers/sourceControl/azureDevOps.provider';
import { GitHubProvider } from '../providers/sourceControl/github.provider';
import { GitHubEnterpriseProvider } from '../providers/sourceControl/githubEnterprise.provider';
import { SourceControlProvider as SourceControlProviderType } from '../types';
import { getLogger } from '../utils/logger';
import { ConfigurationError, ValidationError } from '../types';

const providerMap: Record<SourceControlProviderType, () => SourceControlProvider> = {
  bitbucket: () => new BitbucketProvider(),
  'azure-devops': () => new AzureDevOpsProvider(),
  github: () => new GitHubProvider(),
  'github-enterprise': () => new GitHubEnterpriseProvider(),
};

export class SourceControlFactory {
  private logger = getLogger();
  private instances: Map<string, SourceControlProvider> = new Map();

  create(provider: SourceControlProviderType): SourceControlProvider {
    this.logger.debug({ provider }, 'Creating source control provider');

    const creator = providerMap[provider];
    if (!creator) {
      throw new ValidationError(`Unsupported source control provider: ${provider}`, { provider });
    }

    // Check if we already have an instance for this provider (singleton pattern)
    const key = provider;
    if (!this.instances.has(key)) {
      this.instances.set(key, creator());
    }

    return this.instances.get(key)!;
  }

  async closeAll(): Promise<void> {
    for (const [name, instance] of this.instances.entries()) {
      try {
        if (typeof (instance as any).close === 'function') {
          await (instance as any).close();
        }
        this.logger.debug({ provider: name }, 'Closed source control provider');
      } catch (error) {
        this.logger.error({ provider: name, err: error }, 'Error closing source control provider');
      }
    }
    this.instances.clear();
  }

  getSupportedProviders(): SourceControlProviderType[] {
    return Object.keys(providerMap) as SourceControlProviderType[];
  }
}

export const sourceControlFactory = new SourceControlFactory();