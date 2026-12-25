import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-medium text-ink shadow-md"
    >
      <WifiOff className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
      <span>Offline mode — showing cached app shell</span>
    </div>
  );
};
