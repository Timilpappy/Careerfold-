interface EmptyStateIllustrationProps {
  variant: 'bookmarks' | 'messages' | 'notifications' | 'feed' | 'circles';
}

export function EmptyStateIllustration({ variant }: EmptyStateIllustrationProps) {
  if (variant === 'bookmarks') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 120 90"
        fill="none"
        className="w-28 h-20 mx-auto text-slate-300 dark:text-slate-700"
      >
        <rect x="20" y="14" width="80" height="62" rx="10" className="stroke-current" strokeWidth="1.5" />
        <path d="M34 32H64M34 44H56M34 56H52" className="stroke-current" strokeWidth="1.5" strokeLinecap="round" />
        <path
          d="M74 14V46L82 40L90 46V14"
          fill="#1D4ED8"
          fillOpacity="0.14"
          stroke="#1D4ED8"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <circle cx="82" cy="60" r="6" fill="#059669" fillOpacity="0.18" stroke="#059669" strokeWidth="1.5" />
      </svg>
    );
  }

  if (variant === 'messages') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 120 90"
        fill="none"
        className="w-28 h-20 mx-auto text-slate-300 dark:text-slate-700"
      >
        <rect
          x="16"
          y="16"
          width="58"
          height="38"
          rx="10"
          fill="#1D4ED8"
          fillOpacity="0.08"
          stroke="#1D4ED8"
          strokeWidth="1.6"
        />
        <path d="M28 31H58M28 40H46" stroke="#1D4ED8" strokeWidth="1.5" strokeLinecap="round" />
        <rect
          x="46"
          y="38"
          width="58"
          height="36"
          rx="10"
          className="fill-white dark:fill-[#111827] stroke-current"
          strokeWidth="1.6"
        />
        <path d="M58 52H88M58 61H76" stroke="#059669" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (variant === 'notifications') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 120 90"
        fill="none"
        className="w-28 h-20 mx-auto text-slate-300 dark:text-slate-700"
      >
        <circle cx="60" cy="45" r="32" className="stroke-current" strokeWidth="1.5" strokeDasharray="4 4" />
        <path
          d="M44 52C44 41.5 51.2 34 60 34C68.8 34 76 41.5 76 52V59H44V52Z"
          fill="#1D4ED8"
          fillOpacity="0.1"
          stroke="#1D4ED8"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M55 63C56.2 65.5 58 67 60 67C62 67 63.8 65.5 65 63" stroke="#1D4ED8" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="76" cy="30" r="6" fill="#059669" fillOpacity="0.2" stroke="#059669" strokeWidth="1.5" />
      </svg>
    );
  }

  if (variant === 'circles') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 120 90"
        fill="none"
        className="w-28 h-20 mx-auto text-slate-300 dark:text-slate-700"
      >
        <circle cx="46" cy="45" r="22" fill="#1D4ED8" fillOpacity="0.1" stroke="#1D4ED8" strokeWidth="1.6" />
        <circle cx="74" cy="45" r="22" fill="#059669" fillOpacity="0.1" stroke="#059669" strokeWidth="1.6" />
        <circle cx="60" cy="45" r="7" className="fill-white dark:fill-[#111827] stroke-current" strokeWidth="1.5" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 90"
      fill="none"
      className="w-28 h-20 mx-auto text-slate-300 dark:text-slate-700"
    >
      <rect x="20" y="16" width="80" height="58" rx="10" className="stroke-current" strokeWidth="1.5" />
      <circle cx="38" cy="36" r="7" fill="#1D4ED8" fillOpacity="0.14" stroke="#1D4ED8" strokeWidth="1.5" />
      <path d="M52 33H84M52 41H74M32 56H86" className="stroke-current" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
