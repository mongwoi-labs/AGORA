export function AboutPage() {
  return (
    <article className="panel stack">
      <h1>About AGORA</h1>
      <p>Beyond Intelligence. Toward Wisdom.</p>
      <p>An open universe of intelligence, built for human potential.</p>
      <p>
        AGORA is an open-source, local-first universal AI workspace by Mongwoi Labs. It helps people
        organize providers, prompts, notes, agents, and comparisons without requiring an account.
      </p>
      <p>
        Founder: Mongwoiching Marma. Site:{' '}
        <a href="https://mongwoilabs.me" target="_blank" rel="noopener noreferrer">
          mongwoilabs.me
        </a>
        , home of the free TOHKHHUI Learning Hub.
      </p>
      <p>License: MIT.</p>
    </article>
  );
}

export function PrivacyPage() {
  return (
    <article className="panel stack">
      <h1>Privacy</h1>
      <p>AGORA does not require an account, telemetry, or trackers.</p>
      <p>
        Workspace data is stored in this browser’s IndexedDB. That storage is local, not encrypted,
        and can be read by anyone with access to this browser profile.
      </p>
      <p>
        When you open a provider, you leave AGORA. That provider’s privacy policy and account
        controls apply. AGORA cannot see those conversations.
      </p>
      <p>No absolute security guarantee is offered. Export backups and keep them yourself.</p>
    </article>
  );
}
