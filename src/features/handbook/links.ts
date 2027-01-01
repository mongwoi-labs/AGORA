// Form validation only. No fetch, redirect, analytics or account lookup.
export function postNetwork(text: string): 'X' | 'Facebook' | 'LinkedIn' | null {
  const input = text.trim();
  if (!/^https:\/\//i.test(input) || input.length > 2048 || /[\s\\]/.test(input)) return null;
  try {
    const url = new URL(input);
    if (url.username || url.password || url.port || url.protocol !== 'https:') return null;
    const host = url.hostname.replace(/^www\./, '');
    const path = decodeURIComponent(url.pathname).replace(/\/$/, '');
    if (['x.com', 'twitter.com', 'mobile.twitter.com', 'mobile.x.com'].includes(host)) {
      return /^\/(?:[a-z\d_]{1,15}|i\/web)\/status\/\d{1,22}(?:\/(?:photo|video)\/\d+)?$/i.test(
        path,
      )
        ? 'X'
        : null;
    }
    if (
      ['facebook.com', 'm.facebook.com', 'web.facebook.com', 'mbasic.facebook.com'].includes(host)
    ) {
      if (
        /^\/(?:[\w.-]+\/posts|groups\/[\w.-]+\/(?:posts|permalink)|share(?:\/[pvr])?|reel|[\w.-]+\/videos)\/[a-z\d_-]{5,200}$/i.test(
          path,
        )
      )
        return 'Facebook';
      if (
        /^\/(?:story|permalink)\.php$/.test(path) &&
        /^(?:\d{5,25}|pfbid[\w-]{5,200})$/.test(url.searchParams.get('story_fbid') ?? '')
      )
        return 'Facebook';
    }
    if (host === 'linkedin.com') {
      if (
        /^\/feed\/update\/urn:li:(?:activity|share|ugcPost):\d{5,24}$/.test(path) ||
        /^\/posts\/[^/\s?#]+-(?:activity|share|ugcPost)-\d{5,24}(?:-[a-z\d_-]+)?$/i.test(path)
      )
        return 'LinkedIn';
    }
  } catch {
    return null;
  }
  return null;
}
