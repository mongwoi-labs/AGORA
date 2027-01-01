import { model } from './model';
export async function executeLocal(
  provider: string,
  file: File | undefined,
  text: string,
  signal: AbortSignal,
  preview: (s: string) => void,
) {
  signal.throwIfAborted();
  if (provider === 'gguf' && file) {
    preview('Loading local model…');
    const { generate } = await import('./inference');
    return generate(file, text, signal, preview);
  }
  if (provider !== 'local' || !model) throw Error('Set up a local model first.');
  preview('Running Browser AI…');
  const session = await model.create({ signal });
  try {
    signal.throwIfAborted();
    const answer = await session.prompt(text, { signal });
    signal.throwIfAborted();
    if (!answer.trim()) throw Error('No answer returned.');
    return { answer, limited: false };
  } finally {
    session.destroy();
  }
}
export const modelError = (error: unknown) =>
  error instanceof Error && /^(Shorten|No answer|Select an instruct|Set up)/.test(error.message)
    ? error.message
    : 'Could not run. Try a smaller chat model or shorter task.';
