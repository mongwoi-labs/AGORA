import { nowIso } from './ids';
import type { SettingsRecord, VirtualTeam } from './types';

export const DEFAULT_DASHBOARD = [
  'continue',
  'providers',
  'workspaces',
  'prompts',
  'notes',
  'sphere',
];

export function defaultSettings(): SettingsRecord {
  return {
    id: 'settings',
    theme: 'dark',
    accent: 'violet',
    density: 'comfortable',
    sidebarCollapsed: false,
    dashboardOrder: [...DEFAULT_DASHBOARD],
    animations: true,
    reducedMotionOverride: null,
    enable3d: true,
    pointerLighting: true,
    defaultWorkspaceId: null,
    activeWorkspaceId: null,
    activeProfileId: null,
    onboardingComplete: false,
    introSeen: false,
    shortcuts: {
      commandPalette: 'mod+k',
      search: 'mod+/',
      newNote: 'mod+shift+n',
      newPrompt: 'mod+shift+p',
    },
    updatedAt: nowIso(),
  };
}

export function defaultTeams(): VirtualTeam[] {
  const stamp = nowIso();
  const teams: Array<[string, string, string]> = [
    ['team_dev', 'Development', 'Software design, review, and implementation planning.'],
    ['team_research', 'Research', 'Source gathering, synthesis, and fact checking.'],
    ['team_marketing', 'Marketing', 'Positioning, narrative, and launch drafts.'],
    ['team_creative', 'Creative', 'Concept, critique, and craft.'],
    ['team_learning', 'Learning', 'Study plans, explanations, and practice.'],
    ['team_productivity', 'Productivity', 'Planning, notes, and weekly review.'],
  ];
  return teams.map(([id, name, purpose]) => ({
    id,
    name,
    purpose,
    agentIds: [],
    createdAt: stamp,
    updatedAt: stamp,
  }));
}

export const WORKSPACE_TEMPLATES = [
  {
    id: 'developer',
    name: 'Developer',
    icon: '⌘',
    description: 'Code, review, and architecture work.',
    providerIds: ['chatgpt', 'claude', 'grok', 'google-ai-studio'],
  },
  {
    id: 'researcher',
    name: 'Researcher',
    icon: '◎',
    description: 'Sources, synthesis, and citation review.',
    providerIds: ['perplexity', 'notebooklm', 'claude', 'gemini'],
  },
  {
    id: 'student',
    name: 'Student',
    icon: '✎',
    description: 'Study, explanation, and practice.',
    providerIds: ['gemini', 'chatgpt', 'notebooklm', 'copilot'],
  },
  {
    id: 'entrepreneur',
    name: 'Entrepreneur',
    icon: '▣',
    description: 'Strategy, writing, and decision support.',
    providerIds: ['chatgpt', 'claude', 'perplexity', 'grok'],
  },
  {
    id: 'creator',
    name: 'Creator',
    icon: '✧',
    description: 'Drafts, critique, and creative direction.',
    providerIds: ['claude', 'chatgpt', 'mistral', 'poe'],
  },
] as const;

export const PROMPT_CATEGORIES = [
  'Software engineering',
  'Learning',
  'Research',
  'Writing',
  'Business strategy',
  'Cybersecurity education',
  'Productivity',
  'Creative work',
  'Critical thinking',
  'AI fact-checking',
] as const;
