const api = window.agora;
const glyphs = {
  lead: 'M8 1.5 14.5 8 8 14.5 1.5 8Z M8 6v4 M6 8h4',
  reload: 'M13.5 6A5.6 5.6 0 1 0 13 11 M13.5 2v4h-4',
  external:
    'M9 2.5h4.5V7 M13.5 2.5 7 9 M6 3.5H3A1 1 0 0 0 2 4.5V13a1 1 0 0 0 1 1h8.5a1 1 0 0 0 1-1v-3',
  close: 'M4 4l8 8 M12 4l-8 8',
};
function drawAction(button, action) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', glyphs[action]);
  svg.append(path);
  button.append(svg);
}
for (const b of document.querySelectorAll('[data-new]'))
  b.onclick = () => api.command('open', b.dataset.new);
document.querySelector('#grid').onclick = () => api.command('grid');
const layout = document.querySelector('#layout'),
  size = document.querySelector('#size');
layout.onchange = () => api.command('layout', layout.value);
size.oninput = () => api.command('ratio', Number(size.value));
const service = document.querySelector('#service'),
  tabs = document.querySelector('#tabs');
service.onchange = () => {
  if (service.value) api.command('open', service.value);
  service.value = '';
};
tabs.onchange = () => api.command(tabs.value ? 'focus' : 'grid', tabs.value);
api.onState(({ panes, focus, mode, ratio, narrow, choices, limit, first, capacity, theme }) => {
  document.documentElement.dataset.theme = theme;
  const board = panes.find((p) => p.kind === 'board');
  document
    .querySelector('[data-new]')
    .setAttribute('aria-pressed', String(!!board && (board.id === focus || panes.length === 1)));
  document.querySelector('#grid').setAttribute('aria-pressed', String(!focus && panes.length > 1));
  if (service.options.length === 1)
    for (const item of choices) service.add(new Option(item.name, item.id));
  const count = panes.filter((p) => p.kind !== 'board').length;
  service.disabled = count >= limit;
  service.options[0].text = service.disabled ? 'Tabs full' : '+ Add AI tab';
  service.title = service.disabled ? 'Close a tab to add another' : 'Open a separate AI session';
  const total = Math.ceil(panes.length / capacity);
  const overview = total > 1 ? 'Group ' + (1 + first / capacity) + ' / ' + total : 'All tabs';
  tabs.replaceChildren(
    new Option(overview, ''),
    ...panes.map((p, i) => new Option(i + 1 + '  ' + p.title, p.id)),
  );
  tabs.value = focus ?? '';
  for (const [id, delta] of [
    ['previous', -1],
    ['next', 1],
  ]) {
    const button = document.getElementById(id);
    button.hidden = total < 2;
    const to = first + delta * capacity;
    button.disabled = to < 0 || to >= panes.length;
    button.onclick = () => api.command('page', to);
  }
  layout.value = mode;
  layout.title = narrow ? 'Grid used until there is enough space for columns' : 'Panel layout';
  layout.options[2].text = narrow ? 'Columns*' : 'Columns';
  size.hidden = mode !== 'lead' || panes.length < 2 || !!focus;
  size.value = ratio;
  const main = document.querySelector('main');
  const previous = main.contains(document.activeElement)
    ? document.activeElement.dataset.key
    : null;
  main.replaceChildren();
  document.querySelector('#count').textContent = count + ' / ' + limit + ' tabs';
  if (!panes.length) {
    const p = document.createElement('p');
    p.textContent =
      'Add an agent above. Each website opens with a fresh session. Closing a panel ends its local session.';
    main.append(p);
  }
  for (const [i, p] of panes.entries()) {
    if (!p.shown) continue;
    const row = document.createElement('section');
    Object.assign(row.style, {
      left: p.x + 'px',
      top: p.y + 'px',
      width: p.width + 'px',
    });
    const name = document.createElement('strong');
    const number = document.createElement('span');
    number.className = 'number';
    number.textContent = String(i + 1).padStart(2, '0');
    name.textContent = p.title;
    name.title = p.title;
    row.dataset.active = String(p.id === focus || (mode === 'lead' && i === first));
    row.setAttribute('aria-label', p.title);
    const domain = document.createElement('small');
    domain.textContent = p.domain + (p.message ? ' · ' + p.message : '');
    domain.title = domain.textContent;
    row.append(number, name, domain);
    for (const [action, label, title] of [
      ['lead', null, 'Make main panel'],
      ['reload', null, 'Reload'],
      ['external', null, 'Open official site in default browser'],
      ['focus', focus ? 'Grid' : 'Focus', 'Toggle focus'],
      ['close', null, 'Close panel'],
    ]) {
      if (action === 'lead' && panes.length < 2) continue;
      if (action === 'external' && p.kind === 'board') continue;
      const b = document.createElement('button');
      b.dataset.key = p.id + ':' + action;
      b.dataset.action = action;
      if (action === 'focus') b.textContent = label;
      else drawAction(b, action);
      b.title = title;
      b.setAttribute(
        'aria-label',
        (action === 'focus' && focus ? 'Grid · Exit focus for' : title) + ' ' + p.title,
      );
      b.onclick = () => {
        if (
          action === 'close' &&
          !confirm(
            'Close this panel? Website session data will be discarded. This does not cancel remote tasks.',
          )
        )
          return;
        api.command(action, p.id);
      };
      row.append(b);
    }
    main.append(row);
  }
  if (previous) {
    const match = [...main.querySelectorAll('button')].find((b) => b.dataset.key === previous);
    (match ?? tabs).focus({ preventScroll: true });
  }
});
