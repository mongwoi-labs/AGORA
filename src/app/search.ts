export function matchesQuery(haystack: string, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return haystack.toLowerCase().includes(q);
}

export function downloadText(filename: string, text: string, type = 'application/json'): void {
  if (location.hostname === 'appassets.androidplatform.net') {
    const bridge = (
      window as Window & { AgoraExport?: { save: (filename: string, body: string) => void } }
    ).AgoraExport;
    if (bridge) {
      bridge.save(filename, text);
      return;
    }
  }
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.click();
  URL.revokeObjectURL(url);
}

export function readFileText(file: File): Promise<string> {
  return file.text();
}
