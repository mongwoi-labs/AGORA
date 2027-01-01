import { useState } from 'react';
export function LocalSetup({
  forRun,
  file,
  attach,
  native,
  enable,
  close,
}: {
  forRun?: boolean;
  file?: File;
  attach: (f?: File) => void;
  native: boolean;
  enable: (provider: string) => void;
  close: () => void;
}) {
  const [error, setError] = useState('');
  const [checking, check] = useState(false);
  async function choose(f?: File) {
    if (!f) return;
    check(true);
    try {
      if (
        !f.name.toLowerCase().endsWith('.gguf') ||
        f.size > 1024 ** 3 ||
        f.size < 1024 ||
        (await f.slice(0, 4).text()) !== 'GGUF'
      )
        throw Error('Choose a single GGUF chat file under 1 GiB.');
      attach(f);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'File is not readable.');
    } finally {
      check(false);
    }
  }
  return (
    <div className="kit">
      <p>
        Use a local model on your computer. Each card gets a separate session. Your prompts and
        model file stay in this browser.
      </p>
      {native && !forRun && (
        <button className="primary" onClick={() => enable('local')}>
          Use built-in Browser AI on all cards
        </button>
      )}
      <strong>Run a GGUF model</strong>
      <p>
        Choose a trusted instruction model under 1 GiB. For a quick test,{' '}
        <a
          href="https://huggingface.co/bartowski/SmolLM2-135M-Instruct-GGUF/resolve/main/SmolLM2-135M-Instruct-Q4_K_M.gguf?download=true"
          target="_blank"
          rel="noreferrer"
        >
          download SmolLM2 (105 MB) ↗
        </a>{' '}
        from Hugging Face, then select the file below. This tiny model can make serious mistakes.
      </p>
      <label>
        Local model file
        <input
          type="file"
          accept=".gguf"
          disabled={checking}
          onChange={(e) => void choose(e.target.files?.[0])}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      {file && (
        <>
          <strong>{file.name}</strong>
          <div className="row">
            <button className="primary" onClick={() => enable('gguf')}>
              {forRun ? 'Return to team run' : 'Use file on all cards'}
            </button>
            {!forRun && <button onClick={close}>Choose per card</button>}
            <button onClick={() => attach(undefined)}>Detach</button>
          </div>
        </>
      )}
      <small>
        Reselect the file after reloading. The first run fetches the 10 MB engine. Use short English
        prompts for the starter model. Up to two jobs run at once. Files over 256 MiB run one at a
        time. Low-memory phones may struggle.
      </small>
    </div>
  );
}
