import type { RouteId, RouteState } from '../domain/types';

const ROUTES: RouteId[] = [
  'landing',
  'home',
  'providers',
  'workspaces',
  'workspace',
  'agents',
  'prompts',
  'notes',
  'compare',
  'profiles',
  'settings',
  'privacy',
  'about',
];

export function parseHash(hash = window.location.hash): RouteState {
  const raw = hash.replace(/^#/, '') || '/';
  const parts = raw.split('/').filter(Boolean);
  if (parts.length === 0) return { id: 'landing' };
  const id = parts[0] as RouteId;
  if (!ROUTES.includes(id)) return { id: 'landing' };
  if (parts[1]) return { id, param: decodeURIComponentSafe(parts[1]) };
  return { id };
}

export function toHash(route: RouteState): string {
  if (route.id === 'landing') return '#/';
  if (route.param) return `#/${route.id}/${encodeURIComponent(route.param)}`;
  return `#/${route.id}`;
}

export function navigate(route: RouteState): void {
  const next = toHash(route);
  if (window.location.hash !== next) window.location.hash = next;
}

function decodeURIComponentSafe(text: string) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}
