import { Download, ExternalLink } from 'lucide-react';
export function Install({ install }: { install?: () => void }) {
  const device =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      ? 'ios'
      : /Android/.test(navigator.userAgent)
        ? 'android'
        : /Mac/.test(navigator.platform)
          ? 'mac'
          : 'pc';
  return (
    <div className="kit">
      <strong>AGORA 2.7 · Web app</strong>
      {matchMedia('(display-mode: standalone)').matches ? (
        <p>You are using the installed web app.</p>
      ) : install ? (
        <button className="primary" onClick={install}>
          <Download />
          Install on this device
        </button>
      ) : (
        <p>
          {
            {
              ios: 'In Safari, tap Share → Add to Home Screen. Enable Open as Web App if available and tap Add.',
              android: 'In Chrome, open the ⋮ menu, then Add to Home screen → Install.',
              mac: 'Open the workspace in Safari and choose File → Add to Dock on supported Macs. In Chrome, use the install icon in the address bar.',
              pc: 'Open this workspace in Edge or Chrome. Choose the install icon in the address bar or use the browser’s Apps menu.',
            }[device]
          }
        </p>
      )}
      <p>
        Your saved work stays in this browser profile. Export important projects before switching
        devices or clearing site data.
      </p>
      <a
        href="https://github.com/mongwoi-labs/AGORA/releases/tag/v2.7.0"
        target="_blank"
        rel="noopener noreferrer"
      >
        Download AGORA 2.7 for Android, Windows or Mac <ExternalLink />
      </a>
      <a
        href="https://mongwoilabs.me/products/agora/#install"
        target="_blank"
        rel="noopener noreferrer"
      >
        Mongwoi Labs installation guide <ExternalLink />
      </a>
    </div>
  );
}
