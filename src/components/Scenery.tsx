import { useState } from 'react';
import { CHARACTER_MAP } from '../constants/game';
import { AvatarId } from '../types';

/**
 * Dynamic Taman Langit 2D pastel cartoon backdrop (hills, clouds, crescent moon,
 * gentle stars, soft hanging lanterns). Adapts seamlessly to Night Mode.
 */
export function TamanLangitBackdrop({ nightMode }: { nightMode: boolean }) {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Sky wash */}
      <div
        className={`absolute inset-0 transition-colors duration-500 ${
          nightMode
            ? 'bg-gradient-to-b from-[#172334] via-[#1f2f45] to-[#233447]'
            : 'bg-gradient-to-b from-[#bfe0f5] via-[#dfeff9] to-[#fbf7ec]'
        }`}
      />

      {/* Crescent Moon & Gentle Stars */}
      <svg
        className="absolute top-0 left-0 w-full h-72 opacity-90"
        viewBox="0 0 1200 280"
        preserveAspectRatio="xMidYMin slice"
      >
        {/* Crescent moon top-right */}
        <g transform="translate(1030, 58)" className="motion-safe-float">
          <circle
            cx="0"
            cy="0"
            r="34"
            fill={nightMode ? '#f0cf7d' : '#ffe9a8'}
            opacity={nightMode ? 0.92 : 0.95}
          />
          <circle
            cx="14"
            cy="-10"
            r="28"
            fill={nightMode ? '#182436' : '#c6e3f6'}
          />
        </g>

        {/* Soft twinkling stars */}
        {[
          { x: 110, y: 48, r: 4.5, d: '0s' },
          { x: 240, y: 92, r: 3.5, d: '1.1s' },
          { x: 430, y: 42, r: 4, d: '0.6s' },
          { x: 660, y: 66, r: 3.5, d: '1.8s' },
          { x: 840, y: 40, r: 4.5, d: '0.3s' },
          { x: 940, y: 110, r: 3, d: '1.5s' },
          { x: 1130, y: 120, r: 3.8, d: '0.9s' },
        ].map((st, idx) => (
          <path
            key={idx}
            className="motion-safe-twinkle"
            style={{ animationDelay: st.d }}
            transform={`translate(${st.x}, ${st.y})`}
            d={`M0 ${-st.r * 1.8} L${st.r * 0.55} ${-st.r * 0.55} L${st.r * 1.8} 0 L${st.r * 0.55} ${st.r * 0.55} L0 ${st.r * 1.8} L${-st.r * 0.55} ${st.r * 0.55} L${-st.r * 1.8} 0 L${-st.r * 0.55} ${-st.r * 0.55} Z`}
            fill={nightMode ? '#f0cf7d' : '#fff4cf'}
          />
        ))}

        {/* Soft puffy clouds */}
        <g
          fill={nightMode ? '#2c415c' : '#fbf7ec'}
          opacity={nightMode ? 0.5 : 0.78}
        >
          <path d="M90 155 Q110 125 145 130 Q168 100 205 112 Q242 108 255 138 Q282 140 284 162 Q284 176 264 176 L108 176 Q82 176 90 155 Z" />
          <path d="M510 132 Q530 108 560 112 Q585 88 618 102 Q650 98 660 124 Q685 128 685 144 Q685 156 668 156 L526 156 Q504 156 510 132 Z" />
          <path d="M870 164 Q890 140 918 144 Q942 122 974 132 Q1004 132 1014 154 Q1034 156 1034 172 Q1034 184 1018 184 L886 184 Q864 184 870 164 Z" />
        </g>

        {/* Hanging lanterns on corners */}
        <g className="motion-safe-sway" transform="translate(64, 0)">
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="68"
            stroke={nightMode ? '#6e84a3' : '#8aa2bf'}
            strokeWidth="2"
          />
          <rect
            x="-9"
            y="68"
            width="18"
            height="5"
            rx="2.5"
            fill={nightMode ? '#7d683b' : '#b89652'}
          />
          <path
            d="M-11 73 Q-14 90 -8 102 L8 102 Q14 90 11 73 Z"
            fill={nightMode ? '#f0cf7d' : '#ffe9a8'}
            stroke={nightMode ? '#b0914f' : '#d6b265'}
            strokeWidth="1.5"
          />
          <circle
            cx="0"
            cy="88"
            r="6"
            fill="#fff8df"
            opacity={nightMode ? 0.6 : 0.85}
          />
        </g>
      </svg>

      {/* Rolling pastel hills at the bottom */}
      <svg
        className="absolute bottom-0 left-0 w-full h-44 sm:h-56"
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
      >
        <path
          d="M0 110 Q280 40 580 120 Q920 205 1240 90 Q1360 55 1440 85 L1440 240 L0 240 Z"
          fill={nightMode ? '#213a35' : '#d2ecd3'}
          opacity={nightMode ? 0.8 : 0.9}
        />
        <path
          d="M0 155 Q340 80 680 165 Q1050 230 1440 125 L1440 240 L0 240 Z"
          fill={nightMode ? '#1c312e' : '#bfe3c0'}
          opacity={nightMode ? 0.9 : 0.92}
        />
      </svg>
    </div>
  );
}

/**
 * Mascot "Lulu si Lentera" — friendly 2D lantern mascot who shares calm,
 * encouraging tips without cluttering or blocking Quran text.
 */
export function LuluMascot({
  size = 56,
  quiet = false,
  className = '',
}: {
  size?: number;
  quiet?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 90"
      className={`${quiet ? '' : 'motion-safe-float'} shrink-0 ${className}`}
      role="img"
      aria-label="Lulu si Lentera"
    >
      {/* Gentle outer glow */}
      <circle
        cx="40"
        cy="48"
        r={quiet ? 26 : 31}
        fill="#ffe9a8"
        opacity={quiet ? 0.22 : 0.38}
      />
      {/* Ring handle */}
      <circle
        cx="40"
        cy="12"
        r="5.5"
        fill="none"
        stroke="#2e4466"
        strokeWidth="2.5"
      />
      {/* Cap dome */}
      <path
        d="M24 28 Q40 13 56 28 Z"
        fill="#ffcbb5"
        stroke="#2e4466"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Lantern body */}
      <path
        d="M20 31 Q16 51 24 68 L56 68 Q64 51 60 31 Z"
        fill="#ffe9a8"
        stroke="#2e4466"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Inner soft light */}
      <ellipse cx="40" cy="49" rx="14" ry="13" fill="#fff7d9" opacity="0.85" />
      {/* Base */}
      <rect
        x="24"
        y="68"
        width="32"
        height="7"
        rx="3.5"
        fill="#bfe0f5"
        stroke="#2e4466"
        strokeWidth="2.3"
      />
      {/* Tiny decorative stand */}
      <path
        d="M32 75 L29 81 M48 75 L51 81"
        stroke="#2e4466"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      {/* Friendly eyes — calm closed-smile arcs when quiet listening */}
      {quiet ? (
        <>
          <path
            d="M29 48 Q32 45 35 48"
            fill="none"
            stroke="#2e4466"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M45 48 Q48 45 51 48"
            fill="none"
            stroke="#2e4466"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <circle cx="32.5" cy="46.5" r="2.6" fill="#2e4466" />
          <circle cx="47.5" cy="46.5" r="2.6" fill="#2e4466" />
          <circle cx="33.4" cy="45.6" r="0.9" fill="#fbf7ec" />
          <circle cx="48.4" cy="45.6" r="0.9" fill="#fbf7ec" />
        </>
      )}
      {/* Rosy cheeks */}
      <ellipse cx="26.5" cy="51.5" rx="3.2" ry="2" fill="#f7a88e" opacity="0.7" />
      <ellipse cx="53.5" cy="51.5" rx="3.2" ry="2" fill="#f7a88e" opacity="0.7" />
      {/* Gentle smile */}
      <path
        d="M35.5 53.5 Q40 57.5 44.5 53.5"
        fill="none"
        stroke="#2e4466"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Lulu hint bar placed softly above or beside tasks (never over Arabic verses).
 */
export function LuluHint({
  message,
  quiet = false,
  actionLabel,
  onAction,
}: {
  message: string;
  quiet?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-3xl px-4 py-3 bg-[#fff4cf]/90 dark:bg-[#3f3622]/90 border border-[#e6cf8b] dark:border-[#6e5f36]">
      <LuluMascot size={46} quiet={quiet} />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold tracking-wide text-[#7a5a18] dark:text-[#f0cf7d]">
          Lulu si Lentera
        </p>
        <p className="text-sm sm:text-[15px] leading-snug text-[#2e4466] dark:text-[#eef2f7]">
          {message}
        </p>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="shrink-0 min-h-[42px] px-4 py-2 rounded-2xl bg-[#3b6b94] hover:bg-[#2f5779] text-[#fbf7ec] text-sm font-bold whitespace-nowrap transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

/**
 * Character illustration portrait with fallback and calm listening mode.
 */
export function CharacterAvatar({
  avatarId,
  size = 'md',
  listening = false,
  className = '',
  rounded = 'rounded-full',
}: {
  avatarId: AvatarId | string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'hero';
  listening?: boolean;
  className?: string;
  rounded?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const info = CHARACTER_MAP[avatarId] || CHARACTER_MAP.hafiz;

  const sizeClass =
    size === 'xs'
      ? 'w-10 h-10'
      : size === 'sm'
      ? 'w-12 h-12'
      : size === 'md'
      ? 'w-16 h-16'
      : size === 'lg'
      ? 'w-24 h-24'
      : 'w-28 h-28 sm:w-36 sm:h-36 lg:w-44 lg:h-44';

  return (
    <div
      className={`relative shrink-0 overflow-hidden border-2 ${info.accentBorder} ${info.accentBg} ${sizeClass} ${rounded} ${
        listening ? 'opacity-95' : ''
      } ${className}`}
      title={listening ? `${info.name} sedang diam menyimak tilawah` : info.name}
    >
      {!imgError ? (
        <img
          src={info.image}
          alt={info.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center font-display font-bold text-lg text-[#2e4466] dark:text-[#eef2f7]">
          {info.name.slice(0, 1)}
        </div>
      )}
    </div>
  );
}
