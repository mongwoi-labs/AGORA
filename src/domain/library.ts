import items from './library.json';
import topics from './libraryTopics.json';
import { extractVariables } from './starterPrompts';
export type LibraryItem = (typeof items)[number];
export type Fields = Record<string, string>;
export const topicFor = (item: LibraryItem) => topics[item.domain as keyof typeof topics];
export const fieldName = (s: string) => s[0].toUpperCase() + s.slice(1).replaceAll('_', ' ');
export function findPrompts(query: string, topic: string, favorites?: Set<string>) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return items.filter((p) => {
    if ((favorites && !favorites.has(p.id)) || (topic && topic !== p.domain)) return false;
    const haystack = [p.title, p.domain, p.goal, p.body, topicFor(p).short].join(' ').toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}
// Keep the reusable Studio template separate from what the user sends to an assistant.
export function composePrompt(item: LibraryItem, values: Fields = {}) {
  const keys = extractVariables(item.body);
  const filled = keys.filter((k) => values[k]?.trim());
  const template = item.body.replace(
    /\{\{([a-z_]+)\}\}/g,
    (token, k: string) => values[k]?.trim() || token,
  );
  const tail = item.body.slice(item.body.indexOf('\n\n'));
  if (!filled.length)
    return { template, ready: item.opening + tail, filled: 0, total: keys.length };
  if (filled.length === keys.length)
    return { template, ready: template, filled: filled.length, total: keys.length };
  const lead = item.body
    .split('\n\n')[0]
    .replace(/\{\{([a-z_]+)\}\}/g, (_, k: string) => values[k]?.trim() || '[' + fieldName(k) + ']');
  return {
    template,
    ready: lead + ' Ask me for the missing details in brackets before starting.' + tail,
    filled: filled.length,
    total: keys.length,
  };
}
