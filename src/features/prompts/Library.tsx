import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Copy, Search, Star } from 'lucide-react';
import items from '../../domain/library.json';
import { extractVariables } from '../../domain/starterPrompts';
import { useAgora } from '../../app/store';
import './library.css';

type Item = (typeof items)[number];
type Props = {
  targets?: { id: string; name: string }[];
  onUse: (item: Item, target: string) => void;
};
const domains = Array.from(new Set(items.map((p) => p.domain)));
const key = 'agora:library:stars:1';
function readStars(): Set<string> {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return new Set(
      Array.isArray(ids) ? items.filter((p) => ids.includes(p.id)).map((p) => p.id) : [],
    );
  } catch {
    return new Set();
  }
}
const label = (s: string) => s[0].toUpperCase() + s.slice(1).replaceAll('_', ' ');

export default function Library({ targets, onUse }: Props) {
  const [stars, setStars] = useState(readStars);
  const [favorites, setFavorites] = useState(false);
  const [topic, setTopic] = useState('');
  const [query, setQuery] = useState('');
  const [current, choose] = useState<Item | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [destination, setDestination] = useState('');
  const [message, report] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const toast = useAgora((s) => s.toast);
  useEffect(() => {
    if (current) title.current?.focus();
    else search.current?.focus();
  }, [current]);
  function star(item: Item) {
    const updated = new Set(stars);
    if (updated.has(item.id)) updated.delete(item.id);
    else updated.add(item.id);
    setStars(updated);
    try {
      localStorage.setItem(key, JSON.stringify([...updated]));
    } catch {
      toast('Favorites are temporary because local storage is unavailable.');
    }
  }
  const favorite = (item: Item) => (
    <button
      type="button"
      className="catalog-star"
      aria-label={'Favorite ' + item.title}
      aria-pressed={stars.has(item.id)}
      onClick={() => star(item)}
    >
      <Star aria-hidden size={18} fill={stars.has(item.id) ? 'currentColor' : 'none'} />
    </button>
  );
  if (current) {
    const body = current.body.replace(
      /\{\{([a-z_]+)\}\}/g,
      (token: string, key: string) => values[key]?.trim() || token,
    );
    return (
      <section className="catalog">
        <div className="catalog-tools">
          <button className="catalog-back" onClick={() => choose(null)}>
            <ArrowLeft aria-hidden size={16} /> All prompts
          </button>
          {favorite(current)}
        </div>
        <div>
          <span className="catalog-domain">{current.domain}</span>
          <h3 ref={title} tabIndex={-1}>
            {current.title}
          </h3>
          <p>Personalize the fields or keep the placeholders. Leave out sensitive details.</p>
        </div>
        <div className="catalog-fields">
          {extractVariables(current.body).map((k) => (
            <label key={k}>
              {label(k)}
              <textarea
                rows={2}
                maxLength={8000}
                value={values[k] ?? ''}
                onChange={(e) => {
                  setValues({ ...values, [k]: e.target.value });
                  report('');
                }}
              />
            </label>
          ))}
        </div>
        <details open className="catalog-preview">
          <summary>Preview</summary>
          <p>{body}</p>
        </details>
        <div className="catalog-use">
          {targets && (
            <select
              aria-label="Add prompt to"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            >
              <option value="">Shared brief</option>
              {targets.map((s) => (
                <option value={s.id} key={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(body);
                report('Copied');
              } catch {
                report('Select the preview text to copy manually.');
              }
            }}
          >
            <Copy aria-hidden size={16} /> Copy
          </button>
          <button className="catalog-go" onClick={() => onUse({ ...current, body }, destination)}>
            {targets ? 'Add to board' : 'Save to studio'}
          </button>
        </div>
        <span className="catalog-status" role="status">
          {message}
        </span>
      </section>
    );
  }
  const words = query.trim().toLowerCase().split(/\s+/);
  const results = items.filter((p) => {
    if ((favorites && !stars.has(p.id)) || (topic && p.domain !== topic)) return false;
    const text = [p.title, p.domain, p.goal, p.body].join(' ').toLowerCase();
    return words.every((word) => text.includes(word));
  });
  return (
    <section className="catalog">
      <div className="catalog-search">
        <Search size={17} aria-hidden />
        <input
          ref={search}
          type="search"
          placeholder="Search prompts or topics"
          aria-label="Search prompts or topics"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="catalog-tools">
        <select
          aria-label="Filter by topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        >
          <option value="">All {domains.length} topics</option>
          {domains.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <button aria-pressed={favorites} onClick={() => setFavorites(!favorites)}>
          <Star aria-hidden size={16} /> Favorites
        </button>
      </div>
      <div className="catalog-counter" role="status">
        <BookOpen aria-hidden size={16} />
        {results.length} {results.length === 1 ? 'prompt' : 'prompts'}
      </div>
      {results.length === 0 ? (
        <div className="catalog-empty">
          <p>
            {favorites && !stars.size
              ? 'Star a prompt to find it here.'
              : 'No prompts match these filters.'}
          </p>
          <button
            onClick={() => {
              setFavorites(false);
              setTopic('');
              setQuery('');
            }}
          >
            Show all prompts
          </button>
        </div>
      ) : (
        <div className="catalog-list">
          {results.map((p) => (
            <article key={p.id}>
              <button
                className="catalog-item"
                onClick={() => {
                  choose(p);
                  setValues({});
                  report('');
                }}
              >
                <span className="catalog-domain">{p.domain}</span>
                <span className="catalog-title">{p.title}</span>
                <span className="catalog-description">{p.goal}</span>
              </button>
              {favorite(p)}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
