const api = window.agora;
for (const b of document.querySelectorAll('[data-new]'))
  b.onclick = () => api.command('open', b.dataset.new);
document.querySelector('#grid').onclick = () => api.command('grid');
const layout = document.querySelector('#layout'),
  size = document.querySelector('#size');
layout.onchange = () => api.command('layout', layout.value);
size.oninput = () => api.command('ratio', Number(size.value));
api.onState(({ panes, focus, mode, ratio, narrow }) => {
  layout.value = mode;
  layout.title = narrow ? 'Grid used until there is enough space for columns' : 'Panel layout';
  layout.options[2].text = narrow ? 'Columns*' : 'Columns';
  size.hidden = mode !== 'lead' || panes.length < 2 || !!focus;
  size.value = ratio;
  const main = document.querySelector('main');
  main.replaceChildren();
  document.querySelector('#count').textContent = panes.length + ' / 4';
  for (const b of document.querySelectorAll('[data-new]'))
    b.disabled =
      panes.length === 4 && !(b.dataset.new === 'board' && panes.some((p) => p.kind === 'board'));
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
    name.textContent = i + 1 + '  ' + p.title;
    const domain = document.createElement('small');
    domain.textContent = p.domain + (p.message ? ' · ' + p.message : '');
    domain.title = domain.textContent;
    row.append(name, domain);
    for (const [action, label, title] of [
      ['lead', '◆', 'Make main panel'],
      ['reload', '↻', 'Reload'],
      ['external', '↗', 'Open official site in default browser'],
      ['focus', focus ? 'Grid' : 'Focus', 'Toggle focus'],
      ['close', '×', 'Close panel'],
    ]) {
      if (action === 'lead' && panes.length < 2) continue;
      if (action === 'external' && p.kind === 'board') continue;
      const b = document.createElement('button');
      b.textContent = label;
      b.title = title;
      b.setAttribute('aria-label', title + ' ' + p.title);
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
});
api.command('init');
