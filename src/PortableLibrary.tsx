import { useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import type { LibraryItem } from './domain/library';
import './styles/global.css';
import Library from './features/prompts/Library';
import './styles/portable.css';

function download(item: LibraryItem) {
  const url = URL.createObjectURL(new Blob([item.body], { type: 'text/plain;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'AGORA-' + item.id + '.txt';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export default function PortableLibrary() {
  const [light, toggle] = useState(false);
  const [notice, show] = useState('');
  return (
    <main data-theme={light ? 'light' : 'dark'} className="portable">
      <div className="portable-bar">
        <strong>AGORA</strong>
        <span>By Mongwoi Labs</span>
      </div>
      <section className="dialog" aria-label="AGORA prompt library">
        <div className="row">
          <h2>Prompt library</h2>
          <button
            className="portable-theme"
            aria-label={light ? 'Use dark theme' : 'Use light theme'}
            onClick={() => toggle(!light)}
          >
            {light ? <Moon size={20} /> : <Sun size={20} />}
          </button>
        </div>
        <Library portable onUse={download} onWarning={show} />
      </section>
      {notice && (
        <div className="portable-warning" role="status">
          {notice}
          <button onClick={() => show('')}>Dismiss</button>
        </div>
      )}
    </main>
  );
}
