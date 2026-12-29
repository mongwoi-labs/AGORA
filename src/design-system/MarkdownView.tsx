import { useEffect, useRef } from 'react';
import { bindSafeLinks, renderSafeMarkdown } from '../security/markdown';

export function MarkdownView({ source }: { source: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    ref.current.innerHTML = renderSafeMarkdown(source);
    bindSafeLinks(ref.current);
  }, [source]);
  return <div className="markdown" ref={ref} />;
}
