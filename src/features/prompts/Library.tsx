import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Search,
  Star,
  X,
} from 'lucide-react';
import items from '../../domain/library.json';
import topics from '../../domain/libraryTopics.json';
import {
  composePrompt,
  exampleFor,
  fieldName,
  findPrompts,
  topicFor,
  type Fields,
  type LibraryItem as Item,
} from '../../domain/library';
import { extractVariables } from '../../domain/starterPrompts';
import './library.css';

type Props = {
  targets?: { id: string; name: string }[];
  onUse: (item: Item, target: string) => void;
  onWarning: (message: string) => void;
  portable?: boolean;
};
const domains = Object.keys(topics);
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

function colors(p: Item) {
  const { dark, light } = topicFor(p);
  return { '--night-ink': dark, '--day-ink': light } as CSSProperties;
}
function Topic({ item }: { item: Item }) {
  return (
    <span className="catalog-domain">
      <span className="catalog-glyph">
        <svg
          viewBox="0 0 24 24"
          width="23"
          height="23"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d={topicFor(item).path} />
        </svg>
      </span>
      {item.domain}
    </span>
  );
}

function CopyAction({
  item,
  body,
  onFailure,
  label = 'Copy prompt',
}: {
  item: Item;
  body: string;
  label?: string;
  onFailure: () => void;
}) {
  const [last, setLast] = useState('');
  const timer = useRef<number | undefined>(undefined);
  const copied = last === body;
  useEffect(() => () => window.clearTimeout(timer.current), []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(body);
      setLast(body);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setLast(''), 2000);
    } catch {
      setLast('');
      onFailure();
    }
  }
  return (
    <button
      className="catalog-copy"
      data-copied={copied}
      onClick={copy}
      aria-label={label + ' · ' + item.title}
    >
      {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
      <span role="status">{copied ? 'Copied' : label}</span>
    </button>
  );
}

export default function Library({ targets, onUse, onWarning, portable = false }: Props) {
  const [stars, setStars] = useState(readStars);
  const [favorites, setFavorites] = useState(false);
  const [topic, setTopic] = useState('');
  const [query, setQuery] = useState('');
  const [current, choose] = useState<Item | null>(null);
  const [values, setValues] = useState<Fields>({});
  const [destination, setDestination] = useState('');
  const [example, setExample] = useState(false);
  const [sample, setSample] = useState<Fields>({});
  const [manual, setManual] = useState<'prompt' | 'followUp' | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const fallback = useRef<HTMLTextAreaElement>(null);
  const position = useRef({ offset: 0, id: '' });

  useEffect(() => {
    if (current) {
      title.current?.focus({ preventScroll: true });
      return;
    }
    const list = scroll.current;
    if (list && position.current.id) {
      list.scrollTop = position.current.offset;
      const previous = Array.from(list.querySelectorAll<HTMLButtonElement>('.catalog-item')).find(
        (i) => i.dataset.id === position.current.id,
      );
      if (previous) {
        previous.focus({ preventScroll: true });
        return;
      }
    }
    if (!matchMedia('(pointer: coarse)').matches) search.current?.focus({ preventScroll: true });
  }, [current]);
  useEffect(() => {
    if (manual) {
      fallback.current?.focus();
      fallback.current?.select();
    }
  }, [manual]);
  function star(p: Item) {
    const updated = new Set(stars);
    if (updated.has(p.id)) updated.delete(p.id);
    else updated.add(p.id);
    setStars(updated);
    try {
      localStorage.setItem(key, JSON.stringify([...updated]));
    } catch {
      onWarning('Favorites are temporary because local storage is unavailable.');
    }
  }
  function favorite(p: Item) {
    const active = stars.has(p.id);
    return (
      <button
        type="button"
        className="catalog-star"
        aria-label={'Favorite ' + p.title}
        aria-pressed={active}
        onClick={() => star(p)}
      >
        <Star aria-hidden size={19} fill={active ? 'currentColor' : 'none'} />
      </button>
    );
  }
  function open(p: Item, mode: 'custom' | 'example' | 'manual' = 'custom') {
    position.current = { offset: scroll.current?.scrollTop ?? 0, id: p.id };
    choose(p);
    setValues({});
    setSample(exampleFor(p).fields);
    setExample(mode === 'example');
    setManual(mode === 'manual' ? 'prompt' : null);
    setDestination('');
  }
  function resetPosition() {
    if (scroll.current) scroll.current.scrollTop = 0;
  }
  if (current) {
    const activeValues = example ? sample : values;
    const { ready, template, filled, total } = composePrompt(current, activeValues);
    const followUp = exampleFor(current).followUp;
    const showExample = (enabled: boolean) => {
      setExample(enabled);
      setManual(null);
    };
    const copyFallback = (text: string) => (
      <>
        <p role="alert">Clipboard access is unavailable. Copy the selected text manually.</p>
        <textarea
          ref={fallback}
          aria-label="Prompt to copy"
          readOnly
          value={text}
          onFocus={(e) => e.target.select()}
        />
      </>
    );
    return (
      <section className="catalog catalog-editor" style={colors(current)}>
        <div className="catalog-tools">
          <button
            className="catalog-back"
            onClick={() => {
              choose(null);
              setManual(null);
            }}
          >
            <ArrowLeft aria-hidden size={17} />
            All prompts
          </button>
          {favorite(current)}
        </div>
        <div className="catalog-compose" data-example={example}>
          <div className="catalog-intro">
            <Topic item={current} />
            <h3 ref={title} tabIndex={-1}>
              {current.title}
            </h3>
            <div className="catalog-modes" role="group" aria-label="Prompt version">
              <button aria-pressed={!example} onClick={() => showExample(false)}>
                Your prompt
              </button>
              <button aria-pressed={example} onClick={() => showExample(true)}>
                Example
              </button>
            </div>
            <p>
              {example
                ? 'These are fictional examples. Copy or edit one without changing your draft.'
                : 'Fill in what you know. The assistant will ask for missing details.'}
            </p>
          </div>
          <div className="catalog-fields">
            {example && (
              <div className="catalog-sample-heading">
                <strong>Example details</strong>
                {sample !== exampleFor(current).fields && (
                  <button
                    onClick={() => {
                      setSample(exampleFor(current).fields);
                      setManual(null);
                    }}
                  >
                    Reset example
                  </button>
                )}
              </div>
            )}
            {extractVariables(current.body).map((k) => (
              <label key={k}>
                {fieldName(k)}
                <textarea
                  aria-label={fieldName(k)}
                  rows={example && (activeValues[k]?.length ?? 0) > 90 ? 5 : 2}
                  maxLength={8000}
                  placeholder="Optional"
                  value={activeValues[k] ?? ''}
                  onChange={(e) => {
                    const update = example ? setSample : setValues;
                    update({ ...activeValues, [k]: e.target.value });
                    setManual(null);
                  }}
                />
              </label>
            ))}
          </div>
          <div className="catalog-result" key={String(example)}>
            <details key={manual ?? 'preview'} open className="catalog-preview">
              <summary>
                {example ? 'Example prompt' : 'Preview'}{' '}
                <span>
                  {filled} of {total} fields filled
                </span>
              </summary>
              {manual === 'prompt' ? copyFallback(ready) : <p>{ready}</p>}
            </details>
            {example && (
              <section className="catalog-preview catalog-next">
                <h4>After the first answer</h4>
                {manual === 'followUp' ? copyFallback(followUp) : <p>{followUp}</p>}
                <CopyAction
                  item={current}
                  body={followUp}
                  label="Copy follow-up"
                  onFailure={() => setManual('followUp')}
                />
              </section>
            )}
          </div>
        </div>
        <div className="catalog-use">
          {targets ? (
            <select
              aria-label="Add prompt to"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            >
              <option value="">Shared brief</option>
              {targets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          ) : (
            <span>
              {portable
                ? 'Save a plain-text copy on this device.'
                : 'Studio keeps unfilled fields editable.'}
            </span>
          )}
          <CopyAction
            item={current}
            body={ready}
            label={example ? 'Copy example' : 'Copy'}
            onFailure={() => {
              setManual('prompt');
              if (manual === 'prompt') fallback.current?.select();
            }}
          />
          <button
            className="catalog-go"
            onClick={() =>
              onUse({ ...current, body: targets || portable ? ready : template }, destination)
            }
          >
            {portable ? 'Save .txt' : targets ? 'Add to board' : 'Save to studio'}
          </button>
        </div>
      </section>
    );
  }
  const results = findPrompts(query, topic, favorites ? stars : undefined);
  return (
    <section className="catalog">
      {!portable && (
        <a
          className="catalog-book"
          href={location.protocol === 'agora:' ? 'https://mongwoi-labs.github.io/AGORA/prompt-library/' : import.meta.env.BASE_URL + 'prompt-library/'}
          target="_blank"
          rel="noopener noreferrer"
        >
          <BookOpen size={22} aria-hidden />
          <span>
            <strong>The Ultimate AI Prompt Handbook 2027</strong>
            <small>200 prompts · 210 pages</small>
          </span>
          <b>
            Get the free PDF <ArrowUpRight size={16} aria-hidden />
          </b>
        </a>
      )}
      <div className="catalog-top">
        <span className="catalog-counter" role="status">
          {results.length} {results.length === 1 ? 'prompt' : 'prompts'}
        </span>
        <div className="catalog-search">
          <Search size={19} aria-hidden />
          <input
            ref={search}
            type="search"
            placeholder="Search prompts, examples or topics"
            aria-label="Search prompts or topics"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              resetPosition();
            }}
          />
          {query && (
            <button
              aria-label="Clear search"
              onClick={() => {
                setQuery('');
                resetPosition();
                search.current?.focus();
              }}
            >
              <X size={17} />
            </button>
          )}
        </div>
        <div className="catalog-select">
          <select
            aria-label="Filter by topic"
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              resetPosition();
            }}
          >
            <option value="">All {domains.length} topics</option>
            {domains.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          <ChevronDown aria-hidden size={17} />
        </div>
        <button
          className="catalog-favorites"
          aria-pressed={favorites}
          onClick={() => {
            setFavorites(!favorites);
            resetPosition();
          }}
        >
          <Star aria-hidden size={17} fill={favorites ? 'currentColor' : 'none'} />
          Favorites
        </button>
      </div>
      {!results.length ? (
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
        <div ref={scroll} className="catalog-list">
          {results.map((p) => (
            <article key={p.id} style={colors(p)}>
              <span className="catalog-orbit" aria-hidden />
              <div className="catalog-card-head">
                <Topic item={p} />
                {favorite(p)}
              </div>
              <button className="catalog-item" data-id={p.id} onClick={() => open(p)}>
                <span className="catalog-title">{p.title}</span>
                <span className="catalog-description">{p.goal}</span>
              </button>
              <div className="catalog-actions">
                <CopyAction
                  item={p}
                  body={composePrompt(p).ready}
                  onFailure={() => open(p, 'manual')}
                />
                <button
                  className="catalog-example"
                  aria-label={'Example · ' + p.title}
                  onClick={() => open(p, 'example')}
                >
                  Example
                </button>
                <button
                  className="catalog-edit"
                  aria-label={'Customize ' + p.title}
                  onClick={() => open(p)}
                >
                  Customize
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
