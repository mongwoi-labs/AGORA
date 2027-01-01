import { lazy, Suspense, type ComponentProps } from 'react';
import { useAgora } from '../../app/store';
import { Dialog } from '../../design-system/Dialog';
const Library = lazy(() => import('./Library'));
export function LibraryDialog({
  onClose,
  ...props
}: Omit<ComponentProps<typeof Library>, 'portable' | 'onWarning'> & { onClose: () => void }) {
  const toast = useAgora((s) => s.toast);
  return (
    <Dialog title="Prompt library" wide onClose={onClose}>
      <Suspense fallback={<p role="status">Loading prompts…</p>}>
        <Library {...props} onWarning={toast} />
      </Suspense>
    </Dialog>
  );
}
