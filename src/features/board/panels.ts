import type { Slot } from './model';
type PanelBridge = {
  open: (
    url: string,
    slot: string,
    label: string,
  ) => Promise<'opened' | 'existing' | 'full' | 'blocked'>;
};
export const supported = new Set([
  'https://muse.ai/',
  'https://manus.im/',
  'https://claude.ai/',
  'https://chatgpt.com/',
  'https://gemini.google.com/',
]);
export const panelBridge = (window as Window & { agoraPanel?: PanelBridge }).agoraPanel;
// Provider pages do not get this bridge. The host resolves the destination independently.
export function launchPanel(s: Slot, url: string, notify: (text: string) => void) {
  const bridge = panelBridge;
  if (!bridge || !supported.has(url)) return false;
  void bridge
    .open(url, s.id, s.account || '')
    .then((status) => {
      if (status === 'full')
        notify('All panels are open. Close a panel to make room for this agent.');
      if (status === 'blocked')
        notify('Panel could not open. Use the desktop toolbar to add a session.');
      if (status === 'existing') notify('Returned to this agent’s panel. Paste the task there.');
    })
    .catch(() => notify('Could not open panel. Use the desktop toolbar.'));
  return true;
}
