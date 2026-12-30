import { useEffect } from 'react';
import markup from './entry.html?raw';
function setupEntry() {
  const canvas = document.querySelector<HTMLCanvasElement>('.sky canvas');
  let live = true;
  let stop: (() => void) | undefined;
  if (canvas)
    void import('./sky').then((m) => {
      if (live && canvas.isConnected) stop = m.sky(canvas);
    });
  const enter = () => {
    location.hash = '#/home';
  };
  const buttons = document.querySelectorAll('[data-enter-workspace]');
  buttons.forEach((b) => b.addEventListener('click', enter));
  return () => {
    live = false;
    stop?.();
    buttons.forEach((b) => b.removeEventListener('click', enter));
  };
}
export function Landing() {
  useEffect(setupEntry, []);
  return <div dangerouslySetInnerHTML={{ __html: markup }} />;
}
