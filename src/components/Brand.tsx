import { cx } from '../lib/cx';

/**
 * Lagos State University crest — refined vector mark used across the portal.
 * Every instance takes a unique `id` so gradient definitions never collide.
 */
export function Crest({ className, id = 'crest' }: { className?: string; id?: string }) {
  return (
    <svg
      className={cx('h-10 w-10 shrink-0 drop-shadow-xs', className)}
      viewBox="0 0 100 100"
      role="img"
      aria-label="Lagos State University crest"
    >
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1763bb" />
          <stop offset="0.55" stopColor="#0a3d7a" />
          <stop offset="1" stopColor="#041733" />
        </linearGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbe08a" />
          <stop offset="1" stopColor="#c9a227" />
        </linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.3" />
          <stop offset="0.45" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      <circle cx="50" cy="50" r="48.5" fill={`url(#${id}-bg)`} />
      <circle cx="50" cy="50" r="46.8" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="2.6" />
      <circle cx="50" cy="50" r="40.5" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="0.7" opacity="0.45" />
      <circle
        cx="50"
        cy="50"
        r="40.5"
        fill="none"
        stroke={`url(#${id}-gold)`}
        strokeWidth="3.2"
        strokeDasharray="0.6 3.4"
        opacity="0.5"
      />

      {/* Open book */}
      <path d="M24 63 Q37 56.5 50 60.5 Q63 56.5 76 63 L76 71.5 Q63 65 50 69 Q37 65 24 71.5 Z" fill={`url(#${id}-gold)`} />
      <path d="M24 63 Q37 56.5 50 60.5 L50 69 Q37 65 24 71.5 Z" fill="#fdf0bd" opacity="0.8" />
      <path d="M50 60.5 L50 69" stroke="#836815" strokeWidth="0.6" opacity="0.45" />

      {/* Torch */}
      <path d="M50 18.5 C55.6 25.5 55.6 31 50 36.6 C44.4 31 44.4 25.5 50 18.5 Z" fill={`url(#${id}-gold)`} />
      <path d="M50 24.4 C52.5 27.9 52.5 30.6 50 33.6 C47.5 30.6 47.5 27.9 50 24.4 Z" fill="#fff7dc" opacity="0.75" />
      <rect x="48.2" y="36.6" width="3.6" height="11.2" rx="0.8" fill={`url(#${id}-gold)`} />
      <rect x="45.2" y="47.4" width="9.6" height="2.4" rx="1.2" fill={`url(#${id}-gold)`} />

      {/* Motto ring */}
      <path id={`${id}-top`} d="M 12 50 A 38 38 0 0 1 88 50" fill="none" />
      <text fontSize="7.4" fontWeight="800" fill={`url(#${id}-gold)`} letterSpacing="1.4">
        <textPath href={`#${id}-top`} startOffset="50%" textAnchor="middle">
          LAGOS STATE UNIVERSITY
        </textPath>
      </text>
      <path id={`${id}-bottom`} d="M 12 50 A 38 38 0 0 0 88 50" fill="none" />
      <text fontSize="5.6" fontWeight="700" fill={`url(#${id}-gold)`} letterSpacing="0.6">
        <textPath href={`#${id}-bottom`} startOffset="50%" textAnchor="middle">
          FOR THE ADVANCEMENT OF SOCIETY
        </textPath>
      </text>

      <circle cx="50" cy="50" r="48.5" fill={`url(#${id}-sheen)`} />
    </svg>
  );
}

export function Wordmark({ inverted = false, compact = false }: { inverted?: boolean; compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <Crest
        className={compact ? 'h-8 w-8' : 'h-9 w-9 sm:h-10 sm:w-10'}
        id={inverted ? 'crest-inv' : 'crest'}
      />
      <div className="leading-tight">
        <p
          className={cx(
            'font-serif text-base font-semibold tracking-tight sm:text-lg',
            inverted ? 'text-white' : 'text-slate-900 dark:text-white',
          )}
        >
          ResultTrail
        </p>
        {!compact ? (
          <p
            className={cx(
              'hidden text-[10px] font-semibold tracking-[0.14em] uppercase sm:block',
              inverted ? 'text-white/65' : 'text-slate-500 dark:text-slate-400',
            )}
          >
            LASU Result Tracking Portal
          </p>
        ) : null}
      </div>
    </div>
  );
}
