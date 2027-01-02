import contents from './contents.json';

const topics = Array.from(new Set(contents.map((x) => x.topic)));
const rows = contents.map((item, index) => ({
  ...item,
  id: index + 1,
  chapter: topics.indexOf(item.topic) + 1,
  page: 6 + index * 2,
}));
type Task = (typeof rows)[number];
const key = 'agora:handbooks:stars:2027';
const pad = (n: number) => String(n).padStart(2, '0');
const size = 8;
const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
function node<K extends keyof HTMLElementTagNameMap>(tag: K, label: string, style = '') {
  const n = document.createElement(tag);
  n.textContent = label;
  n.className = style;
  return n;
}

export function initIndex(canonical: string, file: string, onCopied: () => void) {
  const grid = el('task-grid'),
    chapters = el('chapters'),
    status = el('showing'),
    more = el<HTMLButtonElement>('more'),
    search = el<HTMLInputElement>('filter'),
    saved = el<HTMLButtonElement>('saved'),
    sort = el<HTMLSelectElement>('order');
  const stars = new Set<number>();
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(ids)) for (const item of rows) if (ids.includes(item.id)) stars.add(item.id);
  } catch {
    /* Keep stars in this tab if storage is blocked. */
  }
  let filter = '',
    onlyStars = false,
    shown = size;
  function mark(button: HTMLButtonElement, item: Task) {
    const active = stars.has(item.id);
    button.textContent = active ? '★' : '☆';
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-label', 'Save ' + item.title);
  }
  function card(item: Task) {
    const article = node('article', '', 'entry-card');
    article.id = 'task-' + pad(item.id);
    article.tabIndex = -1;
    const meta = node('div', '', 'entry-meta'),
      star = node('button', '', 'pin');
    mark(star, item);
    star.onclick = () => {
      if (stars.has(item.id)) stars.delete(item.id);
      else stars.add(item.id);
      try {
        localStorage.setItem(key, JSON.stringify([...stars]));
      } catch {
        el('index-notice').textContent = 'Favorites are temporary in this browser.';
      }
      mark(star, item);
      saved.textContent = 'Saved · ' + stars.size;
      if (onlyStars) {
        render();
        saved.focus();
      }
    };
    meta.append(node('span', pad(item.id), 'number'), node('span', item.topic), star);
    const info = node('div', '', 'entry-info');
    info.append(node('span', item.level), node('span', 'pp. ' + item.page + '–' + (item.page + 1)));
    const details = node('details', '');
    const summary = node('summary', item.title);
    details.append(
      summary,
      info,
      node('h4', 'Chat model'),
      node('p', item.model),
      node('h4', 'AI agent'),
      node('p', item.agent),
    );
    const actions = node('div', '', 'entry-actions'),
      copy = node('button', 'Copy link');
    copy.setAttribute('aria-label', 'Copy link to ' + item.title);
    copy.onclick = async () => {
      const url = canonical + '#' + article.id;
      try {
        await navigator.clipboard.writeText(url);
        onCopied();
        copy.textContent = 'Copied';
        setTimeout(() => (copy.textContent = 'Copy link'), 2000);
      } catch {
        window.prompt('Copy this page link', url);
      }
    };
    const get = node('a', 'Unlock book ↑', 'entry-get');
    get.href = '#share';
    get.setAttribute('aria-label', 'Get PDF for ' + item.title);
    const open = node('a', 'Open page ' + item.page + ' ↗', 'entry-open');
    open.href = file + '#page=' + item.page;
    open.target = '_blank';
    open.rel = 'noopener noreferrer';
    actions.append(copy, get, open);
    details.append(actions);
    article.append(meta, details);
    return article;
  }
  function filtered() {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    const list = rows.filter(
      (row) =>
        (!onlyStars || stars.has(row.id)) &&
        (!filter || row.topic === filter) &&
        terms.every((term) =>
          [pad(row.id), row.topic, row.level, row.title, row.model, row.agent]
            .join(' ')
            .toLowerCase()
            .includes(term),
        ),
    );
    if (sort.value === 'name') list.sort((a, b) => a.title.localeCompare(b.title, 'en'));
    return list;
  }
  function render() {
    const hits = filtered();
    status.textContent = hits.length + ' of ' + rows.length + ' tasks';
    saved.textContent = 'Saved · ' + stars.size;
    saved.setAttribute('aria-pressed', String(onlyStars));
    for (const b of chapters.querySelectorAll('button'))
      b.setAttribute('aria-pressed', String(b.dataset.topic === filter));
    grid.replaceChildren(...hits.slice(0, shown).map(card));
    more.hidden = hits.length <= shown;
    el('no-tasks').hidden = !!hits.length;
  }
  function reset() {
    filter = '';
    onlyStars = false;
    search.value = '';
    shown = size;
    sort.value = 'page';
    render();
  }
  function go() {
    const match = location.hash.match(/^#task-(\d{2,3})$/);
    const target = match && rows[Number(match[1]) - 1];
    if (!target) return;
    el<HTMLDetailsElement>('contents').open = true;
    reset();
    filter = target.topic;
    shown = Math.max(size, filtered().findIndex((row) => row === target) + 1);
    render();
    const entry = el('task-' + pad(target.id));
    entry.querySelector('details')!.open = true;
    entry.focus({ preventScroll: true });
    entry.scrollIntoView({ block: 'center' });
  }
  for (const topic of ['', ...topics]) {
    const button = node('button', topic || 'All chapters');
    button.dataset.topic = topic;
    button.append(
      node('span', String(topic ? rows.filter((row) => row.topic === topic).length : rows.length)),
    );
    button.onclick = () => {
      filter = topic;
      shown = size;
      render();
    };
    chapters.append(button);
  }
  search.oninput = () => {
    shown = size;
    render();
  };
  sort.onchange = () => {
    shown = size;
    render();
  };
  saved.onclick = () => {
    onlyStars = !onlyStars;
    shown = size;
    render();
  };
  more.onclick = () => {
    const first = shown;
    shown += size;
    render();
    grid.querySelectorAll('article')[first]?.focus();
  };
  el('clear-all').onclick = () => {
    reset();
    search.focus();
  };
  el('random').onclick = () => {
    const matches = filtered();
    if (!matches.length) return;
    const target = matches[Math.floor(Math.random() * matches.length)];
    const hash = '#task-' + pad(target.id);
    if (location.hash === hash) go();
    else location.hash = hash;
  };
  document.addEventListener('keydown', (ev) => {
    if (
      document.querySelector('dialog[open]') ||
      ev.altKey ||
      ev.metaKey ||
      ev.ctrlKey ||
      ev.target instanceof HTMLInputElement ||
      ev.target instanceof HTMLSelectElement
    )
      return;
    if (ev.key === '/') {
      ev.preventDefault();
      el<HTMLDetailsElement>('contents').open = true;
      search.focus();
      return;
    }
    const current = document.activeElement?.closest('article');
    if (!current) return;
    if (ev.key === 'o') current.querySelector('summary')?.click();
    if (ev.key === 'j' || ev.key === 'k') {
      const next = ev.key === 'j' ? current.nextElementSibling : current.previousElementSibling;
      if (next instanceof HTMLElement) next.focus();
    }
  });
  window.addEventListener('hashchange', go);
  render();
  go();
}
