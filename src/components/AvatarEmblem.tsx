import React, { useEffect, useState } from 'react';
import type { AvatarAccent } from '../types';

const ACCENT_CLASSES: Record<AvatarAccent, string> = {
  dawn: 'bg-[#F3DFD7] text-[#6E3B33] dark:bg-[#3A2726] dark:text-[#F0C8BE]',
  rose: 'bg-[#F2DCE0] text-[#6E3545] dark:bg-[#3B242D] dark:text-[#EEC5D0]',
  sage: 'bg-[#DCEBE6] text-[#2B5347] dark:bg-[#1E3530] dark:text-[#B6DDD1]',
  slate: 'bg-[#E1E7F0] text-[#2F3E56] dark:bg-[#232F44] dark:text-[#C8D5EC]',
  twilight: 'bg-[#E3E0F2] text-[#3F3766] dark:bg-[#282442] dark:text-[#D0C8F2]',
  amber: 'bg-[#F2E6D2] text-[#624722] dark:bg-[#382C1D] dark:text-[#E8D2AE]',
};

interface AvatarEmblemProps {
  name: string;
  accent: AvatarAccent;
  photoData?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const AvatarEmblem: React.FC<AvatarEmblemProps> = ({
  name,
  accent,
  photoData,
  size = 'md',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoData]);

  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'RP';

  const sizeClasses =
    size === 'sm'
      ? 'h-10 w-10 text-xs rounded-xl'
      : size === 'lg'
        ? 'h-20 w-20 text-2xl rounded-2xl'
        : 'h-12 w-12 text-sm rounded-2xl';

  if (photoData && !imgFailed) {
    return (
      <img
        src={photoData}
        alt={`${name || 'Member'} profile picture`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`shrink-0 object-cover border border-line ${sizeClasses}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`theme-surface flex shrink-0 items-center justify-center font-display font-semibold tracking-wide ${sizeClasses} ${ACCENT_CLASSES[accent] || ACCENT_CLASSES.dawn}`}
    >
      {initials}
    </div>
  );
};
