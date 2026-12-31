import { lazy, Suspense, type ComponentProps } from 'react';
import { Dialog } from '../../design-system/Dialog';
const Library = lazy(() => import('./Library'));
export function LibraryDialog({
  onClose,
  ...props
}: ComponentProps<typeof Library> & { onClose: () => void }) {
  return (
    <Dialog title="Prompt library" wide onClose={onClose}>
      <Suspense fallback={<p role="status">Loading prompts…</p>}>
        <Library {...props} />
      </Suspense>
    </Dialog>
  );
}
