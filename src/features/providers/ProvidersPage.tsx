import { Star, ArrowUpRight, Plus } from 'lucide-react';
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
  const param = useAgora((s) => s.route.param);
  const [query, setQuery] = useState(providers.find((p) => p.id === param)?.name ?? '');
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
    <div className="stack service-directory">
      <header>
        <div className="registry-title">
          <h1>Provider registry</h1>
          <button
            className="btn"
            onClick={() => document.getElementById('custom-service-name')?.focus()}
          >
            <Plus size={17} />
            Add provider
          </button>
        </div>
        <p className="muted">
          Save favorites and assign services to a workspace. For separate sign-ins, use the
          provider’s account switcher or separate browser profiles.
        </p>
      </header>
      <div className="row service-filters">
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
      <div role="status" className="service-count">
        {visible.length === 1 ? '1 service' : visible.length + ' services'}
      </div>
      {visible.length === 0 && (
        <div className="panel stack">
          <h2>No matching services</h2>
          <button
            className="btn"
            onClick={() => {
              setQuery('');
              setCategory('all');
            }}
          >
            Reset filters
          </button>
        </div>
      )}
      <div className="grid-cards">
        {visible.map((provider) => (
          <article className="card stack" key={provider.id}>
            <div className="service-heading">
              <h2>
                {provider.customIcon ? `${provider.customIcon} ` : ''}
                {provider.name}
              </h2>
              <button
                className="btn star-provider"
                type="button"
                title={provider.favorite ? 'Unfavorite' : 'Favorite'}
                aria-label={'Favorite ' + provider.name}
                aria-pressed={provider.favorite}
                onClick={() => void patchProvider(provider.id, { favorite: !provider.favorite })}
              >
                <Star size={18} fill={provider.favorite ? 'currentColor' : 'none'} />
              </button>
            </div>
            <p>{provider.description}</p>
            <p className="muted">
              {provider.category} · {provider.integrationStatus} ·{' '}
              {provider.builtIn ? 'checked ' + provider.lastVerified : 'unverified'}
            </p>
            <details className="service-details">
              <summary>Access &amp; settings</summary>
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
                  maxLength={8}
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
              <p className="muted">{provider.verificationNotes}</p>
            </details>
            <div className="row service-actions">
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
                {provider.builtIn ? 'Open official site' : 'Open custom site'}{' '}
                <ArrowUpRight size={16} />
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
                  onClick={() =>
                    confirm('Delete this provider?') && void deleteCustomProvider(provider.id)
                  }
                >
                  Delete
                </button>
              ) : null}
            </div>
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
            id="custom-service-name"
            maxLength={120}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </label>
        <label className="field">
          Official https URL
          <input
            maxLength={2048}
            value={form.officialUrl}
            onChange={(e) => setForm({ ...form, officialUrl: e.target.value })}
            required
          />
        </label>
        <label className="field">
          Description
          <textarea
            maxLength={2000}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </label>
        <label className="field">
          Privacy URL
          <input
            maxLength={2048}
            value={form.privacyUrl}
            onChange={(e) => setForm({ ...form, privacyUrl: e.target.value })}
          />
        </label>
        <label className="field">
          Docs URL
          <input
            maxLength={2048}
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
