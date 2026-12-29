import { BadgeId, CrownId } from '../types';

/**
 * Custom soft-pastel 2D SVG art for the 5 learning badges.
 */
export function BadgeIcon({
  badgeId,
  earned,
  size = 56,
}: {
  badgeId: BadgeId;
  earned: boolean;
  size?: number;
}) {
  const stroke = earned ? '#2e4466' : '#8a9ab0';
  const fillPrimary = earned
    ? badgeId === 'telinga_cermat'
      ? '#bfe0f5'
      : badgeId === 'sahabat_makna'
      ? '#bfe3c0'
      : badgeId === 'penyusun_ayat'
      ? '#ffe9a8'
      : badgeId === 'rajin_murajaah'
      ? '#ffcbb5'
      : '#d9dcf7'
    : '#e7e2d5';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={earned ? '' : 'opacity-65'}
      aria-hidden="true"
    >
      <circle
        cx="32"
        cy="32"
        r="27"
        fill={fillPrimary}
        stroke={stroke}
        strokeWidth="2.5"
      />
      <circle
        cx="32"
        cy="32"
        r="21"
        fill="none"
        stroke={stroke}
        strokeWidth="1.4"
        strokeDasharray="3 3"
        opacity="0.55"
      />

      {badgeId === 'telinga_cermat' && (
        <g stroke={stroke} strokeWidth="2.4" fill="none" strokeLinecap="round">
          <path d="M24 22 C24 16 40 16 40 28 C40 36 33 38 33 44 C33 47 28 48 26 45" />
          <path d="M29 25 C29 22 35 22 35 28 C35 33 29 35 29 39" />
          <path d="M44 26 Q48 32 44 38" />
        </g>
      )}

      {badgeId === 'sahabat_makna' && (
        <g stroke={stroke} strokeWidth="2.3" strokeLinejoin="round">
          <path d="M18 23 Q25 20 32 24 L32 44 Q25 40 18 43 Z" fill="#fbf7ec" />
          <path d="M46 23 Q39 20 32 24 L32 44 Q39 40 46 43 Z" fill="#fbf7ec" />
          <line x1="22" y1="30" x2="28" y2="30" strokeLinecap="round" />
          <line x1="22" y1="35" x2="28" y2="35" strokeLinecap="round" />
          <line x1="36" y1="30" x2="42" y2="30" strokeLinecap="round" />
          <line x1="36" y1="35" x2="42" y2="35" strokeLinecap="round" />
        </g>
      )}

      {badgeId === 'penyusun_ayat' && (
        <g stroke={stroke} strokeWidth="2.3" strokeLinejoin="round">
          <rect x="19" y="19" width="12" height="12" rx="3" fill="#fbf7ec" />
          <rect x="33" y="19" width="12" height="12" rx="3" fill="#ffcbb5" />
          <rect x="19" y="33" width="12" height="12" rx="3" fill="#bfe3c0" />
          <rect x="33" y="33" width="12" height="12" rx="3" fill="#fbf7ec" />
        </g>
      )}

      {badgeId === 'rajin_murajaah' && (
        <g stroke={stroke} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 32 A11 11 0 0 1 41 25" />
          <polyline points="38,20 42,25 36,27" />
          <path d="M43 32 A11 11 0 0 1 23 39" />
          <polyline points="26,44 22,39 28,37" />
        </g>
      )}

      {badgeId === 'hafal_surah' && (
        <g stroke={stroke} strokeWidth="2.3" strokeLinejoin="round">
          <path
            d="M32 17 L36.3 26.2 L46.4 27.5 L39 34.4 L40.9 44.5 L32 39.6 L23.1 44.5 L25 34.4 L17.6 27.5 L27.7 26.2 Z"
            fill="#ffe9a8"
          />
        </g>
      )}
    </svg>
  );
}

/**
 * Custom soft-pastel 2D SVG art for the 4 tier crowns + Juz 30 Grand Crown.
 */
export function CrownIcon({
  crownId,
  earned,
  size = 64,
}: {
  crownId: CrownId;
  earned: boolean;
  size?: number;
}) {
  const palette: Record<CrownId, { main: string; band: string; gem: string }> = {
    perunggu: { main: '#d6a98a', band: '#b57b52', gem: '#ffe9a8' },
    perak: { main: '#d4e2ec', band: '#9fb4c7', gem: '#bfe0f5' },
    emas: { main: '#ffe28f', band: '#d6b050', gem: '#ffcbb5' },
    permata: { main: '#a7dbc8', band: '#6aa692', gem: '#ffe9a8' },
    juz30: { main: '#ffe082', band: '#b789d6', gem: '#bfe0f5' },
  };
  const colors = earned
    ? palette[crownId]
    : { main: '#e2ddd1', band: '#c9c2b2', gem: '#d8d3c8' };
  const stroke = earned ? '#2e4466' : '#8a9ab0';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 72 60"
      className={earned ? '' : 'opacity-60'}
      aria-hidden="true"
    >
      {crownId === 'juz30' && earned && (
        <ellipse cx="36" cy="30" rx="32" ry="22" fill="#ffe9a8" opacity="0.45" />
      )}
      <path
        d="M12 44 L8 20 L24 31 L36 12 L48 31 L64 20 L60 44 Z"
        fill={colors.main}
        stroke={stroke}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <rect
        x="11"
        y="42"
        width="50"
        height="9"
        rx="4"
        fill={colors.band}
        stroke={stroke}
        strokeWidth="2.3"
      />
      <circle cx="8" cy="18" r="3.5" fill={colors.gem} stroke={stroke} strokeWidth="2" />
      <circle cx="36" cy="11" r="4.5" fill={colors.gem} stroke={stroke} strokeWidth="2" />
      <circle cx="64" cy="18" r="3.5" fill={colors.gem} stroke={stroke} strokeWidth="2" />
      <circle cx="36" cy="36" r="4" fill={colors.gem} stroke={stroke} strokeWidth="2" />
      {crownId === 'juz30' && (
        <>
          <circle cx="22" cy="46.5" r="2.2" fill="#ffcbb5" stroke={stroke} strokeWidth="1.2" />
          <circle cx="36" cy="46.5" r="2.6" fill="#bfe3c0" stroke={stroke} strokeWidth="1.2" />
          <circle cx="50" cy="46.5" r="2.2" fill="#bfe0f5" stroke={stroke} strokeWidth="1.2" />
        </>
      )}
    </svg>
  );
}
