export function AboutPage() {
  return (
    <article className="panel stack">
      <h1>About AGORA 2.4</h1>
      <p>Beyond Intelligence. Toward Wisdom.</p>
      <p>An open universe of intelligence, built for human potential.</p>
      <p>
        AGORA is an open-source, local-first universal AI workspace by Mongwoi Labs. It helps people
        coordinate a team of agents, organize account labels, run local tasks and track project activity without an AGORA account.
      </p>
      <p>
        Mongwoiching Marma founded{' '}
        <a href="https://mongwoilabs.me/products/agora/" target="_blank" rel="noopener noreferrer">
          Mongwoi Labs
        </a>
        to build tools for learning and creative work.
      </p>
      <p>Released under the MIT license.</p>
    </article>
  );
}

export function PrivacyPage() {
  return (
    <article className="panel stack">
      <h1>Privacy</h1>
      <p>AGORA does not require an account, telemetry, or trackers.</p>
      <p>
        Workspace data is saved in IndexedDB and agent boards in local storage. Both are unencrypted
        and can be read by anyone with access to this browser profile.
      </p>
      <p>
        When you open a provider, you leave AGORA. That provider’s privacy policy and account
        controls apply. AGORA cannot see those conversations.
      </p>
      <p>
        No absolute security guarantee is offered. Export boards separately from Settings backups.
      </p>
    </article>
  );
}
