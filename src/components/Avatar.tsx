import { useState } from 'react';

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

const PALETTES = [
  'bg-blue-600/12 text-blue-700 dark:bg-blue-500/25 dark:text-blue-200',
  'bg-emerald-600/12 text-emerald-700 dark:bg-emerald-500/25 dark:text-emerald-200',
  'bg-amber-500/15 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200',
  'bg-cyan-600/12 text-cyan-800 dark:bg-cyan-500/25 dark:text-cyan-200',
  'bg-rose-500/12 text-rose-700 dark:bg-rose-500/25 dark:text-rose-200',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getPaletteIndex(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % PALETTES.length;
  }
  return Math.abs(hash);
}

const SIZE_CLASSES = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
};

export function Avatar({ name, src, size = 'md' }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover shrink-0 border border-slate-200/70 dark:border-slate-700/70`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${SIZE_CLASSES[size]} ${PALETTES[getPaletteIndex(name)]} rounded-full flex items-center justify-center font-display font-semibold shrink-0 select-none`}
    >
      {getInitials(name)}
    </div>
  );
}

interface CoverImageProps {
  src?: string | null;
  alt: string;
  accentColor?: string;
  className?: string;
  scrim?: boolean;
  children?: React.ReactNode;
}

export function CoverImage({
  src,
  alt,
  accentColor = '#1D4ED8',
  className = 'h-40 w-full',
  scrim = true,
  children,
}: CoverImageProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <div className={`${className} relative overflow-hidden bg-slate-900`}>
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {scrim && (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0B1324]/55 via-[#0B1324]/15 to-transparent pointer-events-none"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 ring-1 ring-inset ring-black/10 dark:ring-white/10 pointer-events-none"
        />
        {children}
      </div>
    );
  }

  return (
    <div
      className={`${className} relative overflow-hidden flex items-end p-4`}
      style={{
        background: `linear-gradient(135deg, ${accentColor}2E 0%, ${accentColor}14 55%, #0B13241C 100%)`,
      }}
    >
      <svg
        aria-hidden="true"
        className="absolute right-3 top-3 w-20 h-20 opacity-15"
        viewBox="0 0 80 80"
        fill="none"
      >
        <circle cx="40" cy="40" r="28" stroke={accentColor} strokeWidth="1.5" />
        <circle cx="40" cy="40" r="16" stroke={accentColor} strokeWidth="1.5" strokeDasharray="4 4" />
      </svg>
      {children}
    </div>
  );
}
