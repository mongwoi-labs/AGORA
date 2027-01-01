import { postNetwork } from './links';
import { initIndex } from './indexView';
import { packs } from './packs';

const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const pageURL = document.querySelector<HTMLLinkElement>('link[rel=canonical]')!.href;
const unlockKey = 'agora:handbooks:access:1';
const form = byId<HTMLFormElement>('post-form');
const field = byId<HTMLInputElement>('post-link');
const manual = byId('manual-copy');
const downloads = byId('downloads');
const area = byId('download-area');
const notice = byId('notice');
const feedback = byId('feedback');

function setComposer(id: string, endpoint: string, params: Record<string, string>) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams(params).toString();
  byId<HTMLAnchorElement>(id).href = url.href;
}
setComposer('post-x', 'https://twitter.com/intent/tweet', {
  text: 'One task, two approaches. Compare prompts for chat models and AI agents in this free 210-page handbook from @Mongwai95.',
  url: pageURL,
});
setComposer('post-fb', 'https://www.facebook.com/sharer/sharer.php', { u: pageURL });
setComposer('post-in', 'https://www.linkedin.com/sharing/share-offsite/', { url: pageURL });

function connection() {
  const offline = !navigator.onLine;
  document.body.classList.toggle('is-offline', offline);
  byId('offline').hidden = !offline;
  byId<HTMLButtonElement>('preview').disabled = offline;
  for (const link of downloads.querySelectorAll('a')) {
    if (offline) {
      link.removeAttribute('href');
      link.setAttribute('aria-disabled', 'true');
    } else {
      link.href = link.download;
      link.removeAttribute('aria-disabled');
    }
  }
}
function unlock(message: string, remember = true, scroll = true) {
  if (!area.hidden) {
    notice.textContent = message;
    return;
  }
  // The original file is a public edition. This is a local preference, never a claim of verification.
  if (remember) {
    try {
      localStorage.setItem(unlockKey, '1');
    } catch {
      message += ' This browser can only keep the download available until you leave this page.';
    }
  }
  field.value = '';
  form.hidden = true;
  resetFeedback();
  area.hidden = false;
  document.body.classList.add('unlocked');
  byId('action-title').textContent =
    packs.length === 1 ? 'Your PDF is ready' : 'Your PDFs are ready';
  byId('confirmation').textContent = message;
  byId('share-label').textContent = 'Share this page';
  for (const pack of packs) {
    const template = byId<HTMLTemplateElement>('file-template');
    const link = template.content.firstElementChild!.cloneNode(true) as HTMLAnchorElement;
    link.download = pack.file;
    const size = (pack.bytes / 1_000_000).toFixed(1) + ' MB';
    link.querySelector('span')!.textContent =
      packs.length === 1 ? 'Download PDF · ' + size : 'Download ' + pack.title + ' · ' + size;
    downloads.append(link);
  }
  connection();
  if (remember && scroll) {
    byId('action-title').tabIndex = -1;
    byId('action-title').focus({ preventScroll: true });
    byId('share').scrollIntoView({ block: 'nearest' });
  }
}

function resetFeedback() {
  feedback.textContent = '';
  field.removeAttribute('aria-invalid');
}
field.addEventListener('input', resetFeedback);
byId('paste').addEventListener('click', async () => {
  resetFeedback();
  try {
    const value = (await navigator.clipboard.readText()).trim();
    if (!value || value.length > field.maxLength) {
      feedback.textContent = 'Copy a single post link, then paste it here.';
    } else {
      field.value = value;
    }
  } catch {
    feedback.textContent = 'Paste manually with a long press, Ctrl+V or ⌘V.';
  }
  field.focus();
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const network = postNetwork(field.value);
  if (!network) {
    field.setAttribute('aria-invalid', 'true');
    feedback.textContent =
      'Use the HTTPS link to your X, Facebook or LinkedIn post. A profile or sharing window won’t work.';
    field.focus();
    return;
  }
  manual.hidden = true;
  unlock('Thanks for sharing on ' + network + '.');
});
function privateShare() {
  manual.hidden = true;
  unlock('Link copied. Paste it into a private message whenever you’re ready.');
}
byId('copy-link').addEventListener('click', async () => {
  notice.textContent = '';
  try {
    await navigator.clipboard.writeText(pageURL);
    privateShare();
  } catch {
    manual.hidden = false;
    const input = byId<HTMLInputElement>('page-url');
    input.value = pageURL;
    input.focus();
    input.select();
  }
});
byId('copied').addEventListener('click', privateShare);
window.addEventListener('offline', connection);
window.addEventListener('online', connection);
window.addEventListener('pageshow', connection);
connection();
try {
  if (localStorage.getItem(unlockKey) === '1')
    unlock('You already unlocked this edition in this browser.', false);
} catch {
  /* The reader can still use either path with storage blocked. */
}

// Full-size previews are requested only when someone opens them.
const reader = byId<HTMLDialogElement>('reader');
const sample = byId<HTMLImageElement>('sample');
const sheet = sample.parentElement!;
const imageMessage = byId('image-message');
const zoom = byId('zoom');
function showPage(agent: boolean) {
  byId('agent').setAttribute('aria-pressed', String(agent));
  byId('model').setAttribute('aria-pressed', String(!agent));
  sheet.scrollTo(0, 0);
  sample.alt = agent
    ? 'Page 17. The AI agent prompt sets up a tutoring workspace with quizzes, flashcards, examples and a study log.'
    : 'Page 16. The chat model prompt starts with three diagnostic questions and adapts the lesson to each answer.';
  const src = agent ? 'preview-17.jpg' : 'preview-16.jpg';
  if (sample.getAttribute('src') === src && sample.naturalWidth) return;
  sample.hidden = true;
  imageMessage.textContent = 'Loading preview…';
  sample.src = src;
}
sample.addEventListener('load', () => {
  sample.hidden = false;
  imageMessage.textContent = '';
});
sample.addEventListener('error', () => {
  sample.hidden = true;
  imageMessage.textContent = 'The preview could not load. Check your connection and try again.';
});
byId('preview').addEventListener('click', () => {
  reader.showModal();
  reader.classList.remove('zoomed');
  zoom.setAttribute('aria-pressed', 'false');
  showPage(false);
});
byId('close').addEventListener('click', () => reader.close());
reader.addEventListener('click', (event) => {
  if (event.target === reader) reader.close();
});
byId('model').addEventListener('click', () => showPage(false));
byId('agent').addEventListener('click', () => showPage(true));
zoom.addEventListener('click', () => {
  const active = reader.classList.toggle('zoomed');
  zoom.setAttribute('aria-pressed', String(active));
  sheet.scrollTo(0, 0);
});

initIndex(pageURL, packs[0].file, () => {
  if (area.hidden) {
    manual.hidden = true;
    unlock('Task link copied. Share it privately whenever you’re ready.', true, false);
    byId('index-notice').textContent =
      'Link copied. Your PDF is ready. Open a page directly or download the book above.';
  }
});
