import { useMemo, useState } from 'react';
import { matchesQuery } from '../../app/search';
import { useAgora } from '../../app/store';
import type { ProviderCategory } from '../../domain/types';

export function ProvidersPage() {
  const providers = useAgora((s) => s.providers);
  const workspaces = useAgora((s) => s.workspaces);
  const patchProvider = useAgora((s) => s.patchProvider);
  const addCustomProvider = useAgora((s) => s.addCustomProvider);
  const deleteCustomProvider = useAgora((s) => s.deleteCustomProvider);
  const requestLeave = useAgora((s) => s.requestLeave);
  const toast = useAgora((s) => s.toast);
  const touchRecent = useAgora((s) => s.touchRecent);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | ProviderCategory>('all');
  const [sort, setSort] = useState<'name' | 'category' | 'favorite'>('name');
  const [form, setForm] = useState({
    name: '',
    officialUrl: 'https://',
    description: '',
    privacyUrl: '',
    docsUrl: '',
  });

  const visible = useMemo(() => {
    return providers
      .filter((p) => (category === 'all' ? true : p.category === category))
      .filter((p) => matchesQuery(`${p.name} ${p.description} ${p.category}`, query))
      .sort((a, b) => {
        if (sort === 'favorite') return Number(b.favorite) - Number(a.favorite);
        if (sort === 'category') return a.category.localeCompare(b.category);
        return a.name.localeCompare(b.name);
      });
  }, [category, providers, query, sort]);

  return (
    <div className="stack">
      <header>
        <h1>Provider registry</h1>
        <p className="muted">
          AGORA opens official destinations. It cannot control third-party sessions, cookies, or
          account switchers.
        </p>
      </header>
      <div className="row">
        <input
          className="search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search providers"
          aria-label="Search providers"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as typeof category)}
          aria-label="Category"
        >
          <option value="all">All categories</option>
          <option value="assistant">Assistant</option>
          <option value="research">Research</option>
          <option value="studio">Studio</option>
          <option value="hub">Hub</option>
          <option value="custom">Custom</option>
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          aria-label="Sort"
        >
          <option value="name">Sort by name</option>
          <option value="category">Sort by category</option>
          <option value="favorite">Favorites first</option>
        </select>
      </div>
      <div className="grid-cards">
        {visible.map((provider) => (
          <article className="card stack" key={provider.id}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h2>
                {provider.customIcon ? `${provider.customIcon} ` : ''}
                {provider.name}
              </h2>
              <button
                className="btn"
                type="button"
                onClick={() => void patchProvider(provider.id, { favorite: !provider.favorite })}
              >
                {provider.favorite ? 'Unfavorite' : 'Favorite'}
              </button>
            </div>
            <p>{provider.description}</p>
            <p className="muted">
              {provider.category} · {provider.integrationStatus} · verified {provider.lastVerified}
            </p>
            <p className="muted">{provider.authRequirements}</p>
            <ul>
              {provider.limitations.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <label className="field">
              Custom icon
              <input
                value={provider.customIcon}
                maxLength={2}
                onChange={(e) => void patchProvider(provider.id, { customIcon: e.target.value })}
              />
            </label>
            <label className="field">
              Assign to workspace
              <select
                value={provider.workspaceIds[0] ?? ''}
                onChange={(e) =>
                  void patchProvider(provider.id, {
                    workspaceIds: e.target.value ? [e.target.value] : [],
                  })
                }
              >
                <option value="">None</option>
                {workspaces.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="row">
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => {
                  void touchRecent({
                    kind: 'provider',
                    targetId: provider.id,
                    label: provider.name,
                  });
                  requestLeave(provider.officialUrl, provider.name);
                }}
              >
                Open official site
              </button>
              {provider.privacyUrl ? (
                <a href={provider.privacyUrl} target="_blank" rel="noopener noreferrer">
                  Privacy
                </a>
              ) : null}
              {provider.docsUrl ? (
                <a href={provider.docsUrl} target="_blank" rel="noopener noreferrer">
                  Docs
                </a>
              ) : null}
              {!provider.builtIn ? (
                <button
                  className="btn btn-danger"
                  type="button"
                  onClick={() => void deleteCustomProvider(provider.id)}
                >
                  Delete
                </button>
              ) : null}
            </div>
            <p className="muted">{provider.verificationNotes}</p>
            <p className="muted">
              Account switching: use the provider’s official account switcher or a separate browser
              profile. AGORA cannot isolate sessions.
            </p>
          </article>
        ))}
      </div>
      <form
        className="panel stack"
        onSubmit={(event) => {
          event.preventDefault();
          void addCustomProvider(form)
            .then(() => {
              toast('Custom provider added.');
              setForm({
                name: '',
                officialUrl: 'https://',
                description: '',
                privacyUrl: '',
                docsUrl: '',
              });
            })
            .catch((error: unknown) =>
              toast(error instanceof Error ? error.message : 'Could not add provider.'),
            );
        }}
      >
        <h2>Add a custom provider</h2>
        <label className="field">
          Name
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </label>
        <label className="field">
          Official https URL
          <input
            value={form.officialUrl}
            onChange={(e) => setForm({ ...form, officialUrl: e.target.value })}
            required
          />
        </label>
        <label className="field">
          Description
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </label>
        <label className="field">
          Privacy URL
          <input
            value={form.privacyUrl}
            onChange={(e) => setForm({ ...form, privacyUrl: e.target.value })}
          />
        </label>
        <label className="field">
          Docs URL
          <input
            value={form.docsUrl}
            onChange={(e) => setForm({ ...form, docsUrl: e.target.value })}
          />
        </label>
        <button className="btn btn-primary" type="submit">
          Save provider
        </button>
      </form>
    </div>
  );
}
