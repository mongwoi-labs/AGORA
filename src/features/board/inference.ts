import { Wllama } from '@wllama/wllama';
import wasmUrl from '@wllama/wllama/esm/wasm/wllama.wasm?url';

// One model instance per turn. Nothing is read from a provider account.
export async function generate(
  file: File,
  text: string,
  signal: AbortSignal,
  progress: (value: string) => void,
) {
  signal.throwIfAborted();
  const quiet = () => {};
  const llm = new Wllama(
    { default: new URL(wasmUrl, location.href).href },
    { suppressNativeLog: true, logger: { debug: quiet, log: quiet, warn: quiet, error: quiet } },
  );
  try {
    await llm.loadModel([file], { n_threads: 1, n_gpu_layers: 0, n_ctx: 2048, n_batch: 128 });
    signal.throwIfAborted();
    if (!llm.getChatTemplate()) throw Error('Select an instruct model with a chat template.');
    const tokens = await llm.tokenize(text);
    if (tokens.length > 1536) throw Error('Shorten your brief and task to 1,536 tokens.');
    const stream = await llm.createChatCompletion({
      messages: [{ role: 'user', content: text }],
      stream: true,
      temperature: 0.25,
      max_tokens: 256,
      abortSignal: signal,
    });
    let result = '',
      last = 0,
      limited = false;
    for await (const chunk of stream) {
      signal.throwIfAborted();
      const choice = chunk.choices[0];
      result += choice?.delta?.content ?? '';
      if (choice?.finish_reason === 'length') limited = true;
      if (performance.now() - last > 90) {
        progress(result);
        last = performance.now();
      }
    }
    if (!result.trim()) throw Error('No answer returned. Try another model.');
    return { answer: result.trim(), limited };
  } finally {
    await llm.exit().catch(() => {});
  }
}
