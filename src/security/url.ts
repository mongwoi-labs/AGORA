const BLOCKED_PROTOCOLS = new Set([
  'javascript:',
  'data:',
  'blob:',
  'file:',
  'vbscript:',
  'about:',
  'chrome:',
  'chrome-extension:',
]);

export interface UrlCheck {
  ok: boolean;
  href?: string;
  reason?: string;
}

export function inspectUrl(raw: string): UrlCheck {
  const value = raw.trim();
  if (!value) return { ok: false, reason: 'URL is empty.' };
  if (value.length > 2048) return { ok: false, reason: 'URL is too long.' };
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 31 || code === 127) {
      return { ok: false, reason: 'URL contains control characters.' };
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, reason: 'URL is not valid.' };
  }

  const protocol = parsed.protocol.toLowerCase();
  if (BLOCKED_PROTOCOLS.has(protocol) || protocol !== 'https:') {
    return { ok: false, reason: 'Only https URLs are allowed.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'URLs with embedded credentials are not allowed.' };
  }
  if (!parsed.hostname) {
    return { ok: false, reason: 'URL is missing a hostname.' };
  }
  return { ok: true, href: parsed.href };
}

export function isSafeHttpsUrl(raw: string): boolean {
  return inspectUrl(raw).ok;
}

export function openExternal(raw: string): UrlCheck {
  const check = inspectUrl(raw);
  if (!check.ok || !check.href) return check;
  const opened = window.open(check.href, '_blank', 'noopener,noreferrer');
  if (opened) opened.opener = null;
  return check;
}
