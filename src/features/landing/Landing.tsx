import { useAgora } from '../../app/store';
import { navigate } from '../../app/router';
import { SkipLink } from '../../design-system/SkipLink';

export function Landing() {
  const settings = useAgora((s) => s.settings);
  const patchSettings = useAgora((s) => s.patchSettings);

  async function enter() {
    const state = useAgora.getState();
    if (!state.ready) await state.hydrate();
    await patchSettings({ introSeen: true });
    navigate({ id: 'home' });
  }

  return (
    <div className="landing">
      <SkipLink />
      <header className="app-header">
        <a className="brand-lockup" href="#/">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={36} height={36} />
          <strong>AGORA</strong>
        </a>
        <button className="btn btn-primary" type="button" onClick={() => void enter()}>
          Enter workspace
        </button>
      </header>
      <main id="main" tabIndex={-1}>
        <section className="hero">
          <div className="colonnade" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i} />
            ))}
          </div>
          <p className="muted">Mongwoi Labs · Open source · Local-first</p>
          <h1>Beyond Intelligence. Toward Wisdom.</h1>
          <p style={{ maxWidth: '42rem', fontSize: '1.15rem' }}>
            An open universe of intelligence, built for human potential. AGORA is a universal AI
            productivity workspace for prompts, notes, agents, and multi-provider work — stored on
            your device, with no required account.
          </p>
          <div className="row">
            <button className="btn btn-primary" type="button" onClick={() => void enter()}>
              Enter without registration
            </button>
            <a className="btn" href="#/about">
              Read the purpose
            </a>
          </div>
          {!settings?.introSeen ? (
            <p className="muted">
              First visit: AGORA organizes your work locally. It does not sign in to ChatGPT,
              Claude, Grok, Gemini, or any other provider.
            </p>
          ) : null}
        </section>

        <section className="section stack">
          <h2>A workspace for human judgment</h2>
          <div className="grid-cards">
            <article className="card">
              <h3>Provider registry</h3>
              <p>Verified official links, privacy notes, and honest integration limits.</p>
            </article>
            <article className="card">
              <h3>Prompt and notes studios</h3>
              <p>Markdown, variables, versions, and sanitized previews — all local.</p>
            </article>
            <article className="card">
              <h3>Comparison laboratory</h3>
              <p>Import responses yourself. AGORA never simulates model output.</p>
            </article>
            <article className="card">
              <h3>The Agora Sphere</h3>
              <p>An original spatial map with a keyboard alternative and a 2D fallback.</p>
            </article>
          </div>
        </section>

        <section className="section stack">
          <h2>Privacy, stated plainly</h2>
          <p>
            No telemetry. No trackers. No mandatory account. Local storage is not encryption. When
            you open a provider, you leave AGORA and that provider’s terms apply.
          </p>
          <p>
            <a href="#/privacy">Privacy details</a>
          </p>
        </section>
      </main>
      <footer className="section muted">
        <p>AGORA · Mongwoi Labs · MIT License</p>
        <p>
          Founder: Mongwoiching Marma ·{' '}
          <a href="https://mongwoilabs.me" rel="noopener noreferrer" target="_blank">
            mongwoilabs.me
          </a>
        </p>
      </footer>
    </div>
  );
}
