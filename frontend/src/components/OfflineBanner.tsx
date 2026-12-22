import { WifiOff, Database } from 'lucide-react';
import type { CachedPackageRecord } from '../services/offlineCache';

interface OfflineBannerProps {
  isOnline: boolean;
  cachedPackage: CachedPackageRecord | null;
}

export function OfflineBanner({ isOnline, cachedPackage }: OfflineBannerProps) {
  if (isOnline) {
    return null;
  }

  if (!cachedPackage) {
    return (
      <div
        className="offline-banner offline-banner-empty"
        role="status"
        data-testid="offline-banner"
      >
        <WifiOff size={16} strokeWidth={1.5} aria-hidden="true" />
        <div>
          <strong>Offline — no cached route package available</strong>
          <p>
            Connect to the network and tap &ldquo;Download Offline Package&rdquo;
            before driving in low-connectivity areas.
          </p>
        </div>
      </div>
    );
  }

  const formattedTime = new Date(cachedPackage.downloadedAt).toLocaleString();

  return (
    <div
      className="offline-banner offline-banner-cached"
      role="status"
      data-testid="offline-banner"
    >
      <Database size={16} strokeWidth={1.5} aria-hidden="true" />
      <div>
        <strong>Offline — using downloaded road data</strong>
        <p>
          Package: <code>{cachedPackage.packageData.package_id}</code> (cached{' '}
          {formattedTime}). Static road geometry only; live weather and traffic
          speed are unavailable.
        </p>
      </div>
    </div>
  );
}
