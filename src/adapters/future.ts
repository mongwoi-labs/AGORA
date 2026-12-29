/**
 * Interfaces reserved for a future browser extension or desktop shell.
 * AGORA v1 is a static web app. These types do not imply that an extension
 * or desktop application exists.
 */

export interface HostCapabilities {
  kind: 'web' | 'extension' | 'desktop';
  canOpenOfficialProvider: boolean;
  canReadThirdPartySessions: false;
  canInterceptCookies: false;
}

export const webHost: HostCapabilities = {
  kind: 'web',
  canOpenOfficialProvider: true,
  canReadThirdPartySessions: false,
  canInterceptCookies: false,
};

export interface OptionalKeyAdapter {
  id: string;
  label: string;
  /**
   * Bring-your-own-key adapters are intentionally unimplemented in v1.
   * A static GitHub Pages origin cannot safely hold provider secrets, and
   * most provider APIs block browser CORS. Comparison Lab uses manual import.
   */
  available: false;
  reason: string;
}

export const unimplementedKeyAdapters: OptionalKeyAdapter[] = [
  {
    id: 'byok',
    label: 'Bring-your-own-key API adapters',
    available: false,
    reason:
      'Not shipped in v1. Keys must never be embedded, and browser CORS plus secret handling make a static client an unsafe place for provider API calls.',
  },
];
