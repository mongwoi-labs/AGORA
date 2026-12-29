import { createId, nowIso } from './ids';
import type { PromptRecord } from './types';

const starters: Array<Pick<PromptRecord, 'title' | 'body' | 'category' | 'tags'>> = [
  {
    title: 'Design a maintainable module',
    category: 'Software engineering',
    tags: ['architecture', 'review'],
    body: `You are a careful software architect. Help me design {{module_name}} for {{product}}.

Constraints:
- Prefer simple boundaries
- Call out failure modes
- Do not invent APIs I did not describe

Return: responsibilities, public interface, data flow, tests I should write, and open questions.`,
  },
  {
    title: 'Explain a concept at three depths',
    category: 'Learning',
    tags: ['teaching'],
    body: `Teach {{concept}} to a motivated learner.

Give three passes:
1. One-paragraph intuition
2. Worked example
3. Common misconceptions

Ask one check question at the end. If you are unsure, say so.`,
  },
  {
    title: 'Source-aware research brief',
    category: 'Research',
    tags: ['sources'],
    body: `Prepare a research brief on {{topic}}.

Separate:
- Claims that need a primary source
- Background context
- Open disagreements

Do not fabricate citations. If you cannot name a source, mark the claim as unverified.`,
  },
  {
    title: 'Revise for clarity without changing meaning',
    category: 'Writing',
    tags: ['editing'],
    body: `Revise the following text for clarity and cadence. Keep the meaning, names, and claims unchanged.

Text:
{{draft}}

Return the revision, then a short list of changes.`,
  },
  {
    title: 'Strategy options with tradeoffs',
    category: 'Business strategy',
    tags: ['decision'],
    body: `I need options for {{decision}} in {{context}}.

Give three viable options. For each: upside, cost, risk, and what would falsify it.
Do not present a single recommendation as certain.`,
  },
  {
    title: 'Defensive security study notes',
    category: 'Cybersecurity education',
    tags: ['defense', 'education'],
    body: `Explain {{topic}} for a defender or student.

Cover: what it is, why it matters, how to recognize it, and how to reduce risk.
Stay at a conceptual and defensive level. Do not provide exploit steps, payloads, or attack procedures.`,
  },
  {
    title: 'Weekly review',
    category: 'Productivity',
    tags: ['planning'],
    body: `Help me review the week of {{week}}.

Inputs:
{{notes}}

Return: completed work, unfinished work, decisions, and three priorities for next week.
Keep the tone calm and specific.`,
  },
  {
    title: 'Creative critique',
    category: 'Creative work',
    tags: ['critique'],
    body: `Critique this {{artifact_type}} with respect for the intent.

Intent: {{intent}}
Work:
{{work}}

Discuss what is working, what is unclear, and two concrete revision paths. Avoid generic praise.`,
  },
  {
    title: 'Steelman and test a claim',
    category: 'Critical thinking',
    tags: ['reasoning'],
    body: `Claim: {{claim}}

1. Steelman the claim.
2. List the strongest objections.
3. What evidence would change your assessment?
4. What remains unknown?

Do not pretend certainty.`,
  },
  {
    title: 'Fact-check an AI answer',
    category: 'AI fact-checking',
    tags: ['verification'],
    body: `Review this AI-generated answer for reliability.

Question: {{question}}
Answer:
{{answer}}

Check: factual claims, missing context, invented sources, overconfidence, and what a human should verify independently.
Label each issue as confirmed, doubtful, or unverifiable from the given text.`,
  },
];

export function starterPrompts(): PromptRecord[] {
  const stamp = nowIso();
  return starters.map((item) => ({
    id: createId('prm'),
    title: item.title,
    body: item.body,
    category: item.category,
    tags: item.tags,
    favorite: false,
    providerNotes: 'Starter template. Adapt before sending to any provider.',
    version: 1,
    workspaceIds: [],
    createdAt: stamp,
    updatedAt: stamp,
  }));
}

export function extractVariables(body: string): string[] {
  const found = new Set<string>();
  const re = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(body))) found.add(match[1]);
  return [...found];
}

export function applyVariables(body: string, values: Record<string, string>): string {
  return body.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key: string) => values[key] ?? '');
}

export function countText(body: string): { chars: number; words: number } {
  const trimmed = body.trim();
  return {
    chars: body.length,
    words: trimmed ? trimmed.split(/\s+/).length : 0,
  };
}
