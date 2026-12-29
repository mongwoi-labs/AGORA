/**
 * Single source of truth for the GitHub Pages subpath and public URLs.
 * GitHub Pages paths are case-sensitive: the repository is `AGORA`, so the
 * site is served at `/AGORA/`, not `/agora/`.
 */
export const SITE = {
  repoOwner: 'mongwoi-labs',
  repoName: 'AGORA',
  pagesBase: '/AGORA/',
  siteUrl: 'https://mongwoi-labs.github.io/AGORA/',
  repoUrl: 'https://github.com/mongwoi-labs/AGORA',
} as const;

export function pagesEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.AGORA_PAGES === '1';
}

export function appBase(env: NodeJS.ProcessEnv = process.env): string {
  return pagesEnabled(env) ? SITE.pagesBase : '/';
}
