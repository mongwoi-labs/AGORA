import { describe, expect, it } from 'vitest';
import { builtInProviders } from '../../src/providers/catalog';
import { isSafeHttpsUrl } from '../../src/security/url';
import { providerSchema } from '../../src/domain/schemas';

describe('provider registry', () => {
  const providers = builtInProviders();

  it('includes the required built-in providers', () => {
    const ids = providers.map((p) => p.id);
    for (const id of [
      'chatgpt',
      'openai-gpts',
      'claude',
      'claude-projects',
      'grok',
      'gemini',
      'google-ai-studio',
      'notebooklm',
      'copilot',
      'perplexity',
      'deepseek',
      'mistral',
      'huggingface',
      'poe',
      'meta-ai',
    ]) {
      expect(ids).toContain(id);
    }
  });

  it('validates every built-in record and uses https URLs', () => {
    for (const provider of providers) {
      expect(providerSchema.parse(provider).id).toBe(provider.id);
      expect(isSafeHttpsUrl(provider.officialUrl)).toBe(true);
      expect(isSafeHttpsUrl(provider.privacyUrl)).toBe(true);
      expect(isSafeHttpsUrl(provider.docsUrl)).toBe(true);
      expect(provider.integrationStatus).toBe('official-link');
    }
  });
});
