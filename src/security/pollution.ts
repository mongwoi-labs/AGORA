const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export function assertNoPrototypePollution(value: unknown, path = 'root'): void {
  if (value === null || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoPrototypePollution(item, `${path}[${index}]`));
    return;
  }
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(key)) {
      throw new Error(`Rejected unsafe key "${key}" at ${path}.`);
    }
    assertNoPrototypePollution((value as Record<string, unknown>)[key], `${path}.${key}`);
  }
}

export function safeJsonParse(text: string): unknown {
  const parsed: unknown = JSON.parse(text);
  assertNoPrototypePollution(parsed);
  return parsed;
}
