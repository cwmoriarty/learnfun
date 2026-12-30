import type { ThemeId } from '../types/models';

export function PictureArt({
  id,
  theme = 'montessori',
  size = 44,
}: {
  id: string;
  theme?: ThemeId;
  size?: number;
}) {
  const kawaii = theme === 'kawaii70s';
  const bauhaus = theme === 'bauhaus';
  const sw = bauhaus ? 2.2 : 1.75;
  const ink = 'var(--ink)';
  const red = 'var(--piece-red)';
  const blue = 'var(--piece-blue)';
  const yellow = 'var(--piece-yellow)';
  const green = 'var(--piece-green)';
  const purple = 'var(--piece-purple)';
  const orange = 'var(--piece-orange)';

  const kawaiiFace = (cx: number, cy: number) =>
    kawaii ? (
      <g>
        <circle cx={cx - 4.5} cy={cy} r="1.35" fill={ink} />
        <circle cx={cx + 4.5} cy={cy} r="1.35" fill={ink} />
        <path
          d={`M ${cx - 2} ${cy + 2.5} Q ${cx} ${cy + 4.5} ${cx + 2} ${cy + 2.5}`}
          fill="none"
          stroke={ink}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </g>
    ) : null;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {id === 'acorn' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path d="M13 21 C13 33 19 40 24 41 C29 40 35 33 35 21 Z" fill={yellow} />
          <path d="M10 21 C10 13 17 11 24 11 C31 11 38 13 38 21 Z" fill={orange} />
          <path d="M24 11 L24 6" />
          {kawaiiFace(24, 29)}
        </g>
      )}
      {id === 'leaf' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 35 C11 17 22 9 37 10 C37 25 29 36 11 35 Z" fill={green} />
          <path d="M10 38 L29 19" fill="none" />
          <path d="M20 28 L26 28 M24 24 L24 18" fill="none" />
        </g>
      )}
      {id === 'tulip' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 27 L24 42" fill="none" />
          <path d="M24 37 C17 37 14 33 13 29 C18 29 22 32 24 37 Z" fill={green} />
          <path d="M24 37 C31 37 34 33 35 29 C30 29 26 32 24 37 Z" fill={green} />
          <path d="M14 14 L19 19 L24 10 L29 19 L34 14 C35 23 31 28 24 28 C17 28 13 23 14 14 Z" fill={red} />
        </g>
      )}
      {id === 'mushroom' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <rect x="19" y="25" width="10" height="15" rx="4" fill="#f7efe2" />
          <path d="M8 26 C8 14 16 9 24 9 C32 9 40 14 40 26 Z" fill={red} />
          <circle cx="17" cy="18" r="2.6" fill="#fffaf0" stroke="none" />
          <circle cx="29" cy="16" r="3" fill="#fffaf0" stroke="none" />
          <circle cx="24" cy="21" r="2" fill="#fffaf0" stroke="none" />
          {kawaiiFace(24, 33)}
        </g>
      )}
      {id === 'fox' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <polygon points="10,11 19,17 12,24" fill={orange} />
          <polygon points="38,11 29,17 36,24" fill={orange} />
          <path d="M11 22 C11 16 17 14 24 14 C31 14 37 16 37 22 L24 39 Z" fill={orange} />
          <polygon points="16,29 24,39 32,29 24,31" fill="#fffaf0" stroke="none" />
          <circle cx="19" cy="24" r="1.6" fill={ink} stroke="none" />
          <circle cx="29" cy="24" r="1.6" fill={ink} stroke="none" />
          <circle cx="24" cy="36" r="2.2" fill={ink} stroke="none" />
        </g>
      )}
      {id === 'owl' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path d="M13 12 L18 15 L30 15 L35 12 L36 33 C36 38 31 41 24 41 C17 41 12 38 12 33 Z" fill={purple} />
          <circle cx="19" cy="23" r="4.5" fill="#fffdf6" />
          <circle cx="29" cy="23" r="4.5" fill="#fffdf6" />
          <circle cx="19" cy="23" r="1.8" fill={ink} stroke="none" />
          <circle cx="29" cy="23" r="1.8" fill={ink} stroke="none" />
          <polygon points="24,25 21,30 27,30" fill={yellow} />
        </g>
      )}
      {id === 'turtle' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="38" cy="27" r="5" fill={green} />
          <circle cx="40" cy="26" r="1.2" fill={ink} stroke="none" />
          <rect x="13" y="32" width="5" height="6" rx="2" fill={green} />
          <rect x="27" y="32" width="5" height="6" rx="2" fill={green} />
          <path d="M9 32 C9 18 16 14 23 14 C30 14 35 19 35 32 Z" fill={green} />
          <path d="M15 24 L22 20 L29 24 L27 32 L17 32 Z" fill={yellow} opacity="0.6" />
        </g>
      )}
      {id === 'whale' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 29 C8 19 16 15 26 15 C34 15 38 20 38 27 L42 22 L41 31 L36 31 C33 35 27 36 18 36 C11 36 8 33 8 29 Z" fill={blue} />
          <path d="M23 14 C23 10 20 8 18 9 M23 14 C23 10 26 8 28 9" fill="none" />
          <circle cx="15" cy="25" r="1.7" fill="#ffffff" stroke="none" />
          <path d="M10 31 Q15 33 21 31" fill="none" stroke="#ffffff" strokeWidth="1.5" />
        </g>
      )}
      {id === 'boat' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <polygon points="24,8 24,29 11,29" fill={red} />
          <polygon points="26,13 37,29 26,29" fill={yellow} />
          <path d="M8 31 L40 31 L35 39 L13 39 Z" fill={blue} />
        </g>
      )}
      {id === 'kite' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <polygon points="24,6 37,19 24,33 11,19" fill={red} />
          <polygon points="24,6 37,19 24,19" fill={yellow} />
          <line x1="24" y1="6" x2="24" y2="33" />
          <line x1="11" y1="19" x2="37" y2="19" />
          <path d="M24 33 C24 38 30 38 30 43" fill="none" />
        </g>
      )}
      {id === 'train' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <rect x="8" y="18" width="29" height="15" rx="3" fill={red} />
          <rect x="8" y="12" width="13" height="8" rx="2" fill={yellow} />
          <rect x="28" y="11" width="5" height="7" rx="1" fill={blue} />
          <rect x="12" y="21" width="6" height="5" rx="1" fill="#fffdf6" />
          <circle cx="15" cy="36" r="4" fill={blue} />
          <circle cx="30" cy="36" r="4" fill={blue} />
          {kawaiiFace(27, 25)}
        </g>
      )}
      {id === 'lantern' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 11 C18 7 30 7 30 11" fill="none" />
          <rect x="15" y="11" width="18" height="4" rx="1.5" fill={ink} />
          <rect x="13" y="15" width="22" height="21" rx="8" fill={yellow} />
          <line x1="20" y1="15" x2="20" y2="36" opacity="0.5" />
          <line x1="28" y1="15" x2="28" y2="36" opacity="0.5" />
          <rect x="16" y="36" width="16" height="4" rx="1.5" fill={ink} />
        </g>
      )}
      {id === 'sun' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="24" cy="24" r="10" fill={yellow} />
          <path d="M24 5 V9 M24 39 V43 M5 24 H9 M39 24 H43 M10.5 10.5 L13.5 13.5 M34.5 34.5 L37.5 37.5 M37.5 10.5 L34.5 13.5 M13.5 34.5 L10.5 37.5" />
          {kawaiiFace(24, 24)}
        </g>
      )}
      {id === 'moon' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M31 11 C21 11 13 18 13 27 C13 35 20 40 29 39 C22 36 21 28 24 21 C26 16 28 13 31 11 Z"
            fill={yellow}
          />
          <circle cx="33" cy="19" r="2" fill={blue} stroke="none" />
          <circle cx="36" cy="27" r="1.5" fill={blue} stroke="none" />
        </g>
      )}
      {id === 'cloud' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M13 35 H35 C39 35 42 32 42 28 C42 24 39 21 35 21 C34 15 29 12 24 12 C18 12 14 16 13 21 C9 21 6 24 6 28 C6 32 9 35 13 35 Z"
            fill="#eef4f8"
          />
          {kawaiiFace(24, 26)}
        </g>
      )}
      {id === 'star' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <polygon
            points="24,6 29.4,17.2 41.8,19 32.8,27.6 35,40 24,34 13,40 15.2,27.6 6.2,19 18.6,17.2"
            fill={yellow}
          />
          {kawaiiFace(24, 24)}
        </g>
      )}
      {id === 'bear' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="14" cy="14" r="5" fill={orange} />
          <circle cx="34" cy="14" r="5" fill={orange} />
          <circle cx="24" cy="26" r="13" fill={orange} />
          <ellipse cx="24" cy="30" rx="6" ry="4.5" fill="#f7efe2" stroke="none" />
          <circle cx="19" cy="23" r="1.6" fill={ink} stroke="none" />
          <circle cx="29" cy="23" r="1.6" fill={ink} stroke="none" />
          <circle cx="24" cy="29" r="2" fill={ink} stroke="none" />
        </g>
      )}
      {id === 'rabbit' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="18" cy="13" rx="3.8" ry="9" fill="#fffdf6" />
          <ellipse cx="30" cy="13" rx="3.8" ry="9" fill="#fffdf6" />
          <circle cx="24" cy="29" r="11" fill="#fffdf6" />
          <circle cx="20" cy="27" r="1.6" fill={ink} stroke="none" />
          <circle cx="28" cy="27" r="1.6" fill={ink} stroke="none" />
          <polygon points="24,30 22,32.5 26,32.5" fill={red} stroke="none" />
        </g>
      )}
      {id === 'cat' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <polygon points="12,11 19,17 11,22" fill={yellow} />
          <polygon points="36,11 29,17 37,22" fill={yellow} />
          <circle cx="24" cy="27" r="12" fill={yellow} />
          <circle cx="19" cy="25" r="1.6" fill={ink} stroke="none" />
          <circle cx="29" cy="25" r="1.6" fill={ink} stroke="none" />
          <path d="M21 30 Q24 33 27 30" fill="none" />
        </g>
      )}
      {id === 'sprout' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 40 V22" fill="none" />
          <path d="M24 24 C15 24 10 19 10 12 C18 12 24 16 24 24 Z" fill={green} />
          <path d="M24 26 C33 26 38 21 38 14 C30 14 24 18 24 26 Z" fill={green} />
          <path d="M14 40 H34" fill="none" />
        </g>
      )}
    </svg>
  );
}

export function GameIcon({ iconKey, size = 24 }: { iconKey: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconKey === 'matrices' && (
        <>
          <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" />
          <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" />
          <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" />
          <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" strokeDasharray="2.2 2" />
        </>
      )}
      {iconKey === 'balance' && (
        <>
          <line x1="4" y1="9" x2="20" y2="9" />
          <polygon points="12,10 8,19 16,19" />
          <rect x="5" y="5" width="4" height="4" rx="0.8" />
          <rect x="15" y="5" width="4" height="4" rx="0.8" />
        </>
      )}
      {iconKey === 'tower' && (
        <>
          <line x1="3" y1="20" x2="21" y2="20" />
          <line x1="7" y1="7" x2="7" y2="20" />
          <line x1="12" y1="11" x2="12" y2="20" />
          <line x1="17" y1="15" x2="17" y2="20" />
          <circle cx="7" cy="11" r="2.2" fill="currentColor" />
          <circle cx="12" cy="15" r="2.2" />
        </>
      )}
      {iconKey === 'cardsort' && (
        <>
          <rect x="4" y="5" width="11" height="14" rx="2" />
          <path d="M15 8 H18 A2 2 0 0 1 20 10 V19 A2 2 0 0 1 18 21 H9 A2 2 0 0 1 7 19" />
          <circle cx="9.5" cy="12" r="2.2" />
        </>
      )}
      {iconKey === 'corsi' && (
        <>
          <rect x="3" y="4" width="5" height="5" rx="1" />
          <rect x="14" y="3" width="5" height="5" rx="1" fill="currentColor" />
          <rect x="9" y="11" width="5" height="5" rx="1" />
          <rect x="16" y="15" width="5" height="5" rx="1" />
          <rect x="3" y="15" width="5" height="5" rx="1" />
        </>
      )}
      {iconKey === 'flanker' && (
        <>
          <path d="M4 12 H9 M6.5 9.5 L4 12 L6.5 14.5" />
          <path d="M11 12 H15 M13 9 L16 12 L13 15" strokeWidth="2.1" />
          <path d="M17 12 H21 M18.5 9.5 L16 12 L18.5 14.5" />
        </>
      )}
      {iconKey === 'inhibition' && (
        <>
          <circle cx="8" cy="12" r="4" />
          <path d="M18 8 A4.5 4.5 0 1 0 18 16 A3.3 3.3 0 1 1 18 8 Z" />
        </>
      )}
      {iconKey === 'blocks' && (
        <>
          <rect x="4" y="4" width="16" height="16" rx="1.5" />
          <line x1="12" y1="4" x2="12" y2="20" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <polygon points="4,4 12,4 4,12" fill="currentColor" />
          <polygon points="12,12 20,12 20,20" fill="currentColor" />
        </>
      )}
      {iconKey === 'sliding' && (
        <>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <rect x="5.5" y="10" width="8" height="4" rx="1" fill="currentColor" />
          <rect x="15.5" y="5.5" width="3" height="9" rx="1" />
        </>
      )}
      {iconKey === 'mastermind' && (
        <>
          <circle cx="6" cy="8" r="2.2" fill="currentColor" />
          <circle cx="12" cy="8" r="2.2" />
          <circle cx="18" cy="8" r="2.2" fill="currentColor" />
          <circle cx="6" cy="16" r="2.2" />
          <circle cx="12" cy="16" r="2.2" fill="currentColor" />
          <circle cx="18" cy="16" r="2.2" />
        </>
      )}
      {iconKey === 'sudoku' && (
        <>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <line x1="9" y1="3" x2="9" y2="21" />
          <line x1="15" y1="3" x2="15" y2="21" />
          <line x1="3" y1="9" x2="21" y2="9" />
          <line x1="3" y1="15" x2="21" y2="15" />
        </>
      )}
      {iconKey === 'trails' && (
        <>
          <circle cx="6" cy="7" r="2.5" />
          <rect x="15" y="4.5" width="5" height="5" rx="1" />
          <circle cx="17" cy="17" r="2.5" />
          <rect x="4" y="14.5" width="5" height="5" rx="1" />
          <path d="M8.5 7 H15 M17.5 9.5 V14.5 M14.5 17 H9" strokeDasharray="2 2" />
        </>
      )}
      {iconKey === 'marbles' && (
        <>
          <circle cx="8" cy="6" r="2.5" fill="currentColor" />
          <line x1="5" y1="12" x2="14" y2="14" />
          <line x1="10" y1="18" x2="19" y2="16" />
          <circle cx="16" cy="10" r="1.5" />
        </>
      )}
      {iconKey === 'atelier' && (
        <>
          <polygon points="4,18 12,5 20,18" />
          <circle cx="12" cy="14" r="2" />
        </>
      )}
      {iconKey === 'loom' && (
        <>
          <line x1="4" y1="7" x2="20" y2="7" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <line x1="4" y1="17" x2="20" y2="17" />
          <circle cx="8" cy="7" r="2" fill="currentColor" />
          <circle cx="15" cy="12" r="2" fill="currentColor" />
          <circle cx="11" cy="17" r="2" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

export function UiIcon({
  name,
  size = 18,
}: {
  name:
    | 'home'
    | 'back'
    | 'sound_on'
    | 'sound_off'
    | 'voice'
    | 'hint'
    | 'refresh'
    | 'lock'
    | 'plus'
    | 'check'
    | 'close'
    | 'shelf'
    | 'print'
    | 'download'
    | 'upload'
    | 'play'
    | 'pause'
    | 'trash'
    | 'help'
    | 'edit'
    | 'key'
    | 'cloud'
    | 'copy';
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      {name === 'home' && <path d="M3 10.5 L12 3 L21 10.5 V20 A1 1 0 0 1 20 21 H4 A1 1 0 0 1 3 20 Z" />}
      {name === 'back' && <path d="M15 18 L9 12 L15 6" />}
      {name === 'sound_on' && (
        <>
          <polygon points="11,5 6,9 2,9 2,15 6,15 11,19" />
          <path d="M15.5 8.5 A5 5 0 0 1 15.5 15.5 M18.5 6 A9 9 0 0 1 18.5 18" />
        </>
      )}
      {name === 'sound_off' && (
        <>
          <polygon points="11,5 6,9 2,9 2,15 6,15 11,19" />
          <line x1="22" y1="9" x2="16" y2="15" />
          <line x1="16" y1="9" x2="22" y2="15" />
        </>
      )}
      {name === 'voice' && (
        <>
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11 A7 7 0 0 0 19 11 M12 18 V22 M8 22 H16" />
        </>
      )}
      {name === 'hint' && (
        <>
          <path d="M9 18 H15 M10 21 H14 M12 3 A6 6 0 0 0 8 13.5 C8.8 14.3 9 15 9 16 H15 C15 15 15.2 14.3 16 13.5 A6 6 0 0 0 12 3 Z" />
        </>
      )}
      {name === 'refresh' && (
        <>
          <path d="M21 12 A9 9 0 1 1 18.4 5.6" />
          <polyline points="21 3 21 9 15 9" />
        </>
      )}
      {name === 'lock' && (
        <>
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11 V7 A4 4 0 0 1 16 7 V11" />
        </>
      )}
      {name === 'plus' && <path d="M12 5 V19 M5 12 H19" />}
      {name === 'check' && <polyline points="4 12 9.5 17.5 20 6.5" />}
      {name === 'close' && <path d="M6 6 L18 18 M18 6 L6 18" />}
      {name === 'shelf' && (
        <>
          <line x1="3" y1="10" x2="21" y2="10" />
          <line x1="3" y1="19" x2="21" y2="19" />
          <circle cx="8" cy="7" r="2" />
          <rect x="14" y="5" width="4" height="5" rx="0.8" />
          <polygon points="10,19 13,13 16,19" />
        </>
      )}
      {name === 'print' && (
        <>
          <polyline points="6 9 6 3 18 3 18 9" />
          <path d="M6 18 H4 A2 2 0 0 1 2 16 V11 A2 2 0 0 1 4 9 H20 A2 2 0 0 1 22 11 V16 A2 2 0 0 1 20 18 H18" />
          <rect x="6" y="14" width="12" height="7" />
        </>
      )}
      {name === 'download' && (
        <>
          <path d="M12 3 V15 M7 10 L12 15 L17 10 M4 20 H20" />
        </>
      )}
      {name === 'upload' && (
        <>
          <path d="M12 15 V3 M7 8 L12 3 L17 8 M4 20 H20" />
        </>
      )}
      {name === 'help' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.5 A2.5 2.5 0 0 1 14.5 9.5 C14.5 11.5 12 12 12 14" />
          <circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none" />
        </>
      )}
      {name === 'edit' && (
        <>
          <path d="M4 20 H8 L19 9 L15 5 L4 16 V20 Z" />
          <path d="M13 7 L17 11" />
        </>
      )}
      {name === 'key' && (
        <>
          <circle cx="8" cy="15" r="4" />
          <path d="M11 12 L20 3 M17 6 L20 9 M14 9 L17 12" />
        </>
      )}
      {name === 'cloud' && (
        <path d="M7 18 H17.5 A4 4 0 0 0 18.2 10.1 A5.5 5.5 0 0 0 7.6 8.8 A4.2 4.2 0 0 0 7 18 Z" />
      )}
      {name === 'copy' && (
        <>
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15 H4 A1 1 0 0 1 3 14 V4 A1 1 0 0 1 4 3 H14 A1 1 0 0 1 15 4 V5" />
        </>
      )}
      {name === 'play' && <polygon points="6,4 20,12 6,20" fill="currentColor" />}
      {name === 'pause' && (
        <>
          <rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" />
          <rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" />
        </>
      )}
      {name === 'trash' && (
        <>
          <polyline points="3 6 5 6 21 6" />
          <path d="M8 6 V4 A1 1 0 0 1 9 3 H15 A1 1 0 0 1 16 4 V6 M19 6 L18 20 A1 1 0 0 1 17 21 H7 A1 1 0 0 1 6 20 L5 6" />
        </>
      )}
    </svg>
  );
}

export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <rect x="4" y="25" width="28" height="6" rx="2.5" fill="var(--surface-tray-edge)" />
      <rect x="8" y="10" width="4.5" height="16" rx="2.2" fill="var(--accent)" />
      <rect x="15.75" y="6" width="4.5" height="20" rx="2.2" fill="var(--piece-orange)" />
      <rect x="23.5" y="13" width="4.5" height="13" rx="2.2" fill="var(--piece-blue)" />
      <circle cx="10.25" cy="11.5" r="2.6" fill="var(--accent)" />
      <circle cx="18" cy="7.5" r="2.6" fill="var(--piece-orange)" />
      <circle cx="25.75" cy="14.5" r="2.6" fill="var(--piece-blue)" />
    </svg>
  );
}

export function WonderMiniatureArt({ id, size = 56 }: { id: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      <g stroke="var(--ink)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        {id === 'top' && (
          <>
            <line x1="28" y1="8" x2="28" y2="16" />
            <ellipse cx="28" cy="24" rx="16" ry="7" fill="var(--piece-yellow)" />
            <polygon points="14,26 42,26 28,48" fill="var(--piece-red)" />
          </>
        )}
        {id === 'crane' && (
          <>
            <polygon points="28,16 8,24 24,30" fill="var(--surface-raised)" />
            <polygon points="28,16 48,22 32,30" fill="var(--piece-blue)" opacity="0.85" />
            <polygon points="22,30 34,30 28,44" fill="var(--piece-yellow)" />
            <polyline points="20,26 14,13 18,16" fill="none" />
          </>
        )}
        {id === 'pendulum' && (
          <>
            <line x1="12" y1="10" x2="44" y2="10" />
            <line x1="28" y1="10" x2="35" y2="38" />
            <circle cx="36" cy="40" r="7" fill="var(--piece-yellow)" />
          </>
        )}
        {id === 'abacus' && (
          <>
            <rect x="8" y="10" width="40" height="36" rx="4" fill="var(--surface-tray)" />
            <line x1="10" y1="21" x2="46" y2="21" />
            <line x1="10" y1="35" x2="46" y2="35" />
            <circle cx="17" cy="21" r="4" fill="var(--piece-red)" />
            <circle cx="26" cy="21" r="4" fill="var(--piece-red)" />
            <circle cx="37" cy="35" r="4" fill="var(--accent)" />
            <circle cx="28" cy="35" r="4" fill="var(--accent)" />
          </>
        )}
        {id === 'windmill' && (
          <>
            <line x1="28" y1="26" x2="28" y2="48" />
            <polygon points="28,26 14,14 28,14" fill="var(--piece-red)" />
            <polygon points="28,26 40,12 40,26" fill="var(--piece-yellow)" />
            <polygon points="28,26 42,38 28,38" fill="var(--piece-blue)" />
            <polygon points="28,26 16,40 16,26" fill="var(--accent)" />
            <circle cx="28" cy="26" r="3" fill="var(--surface-raised)" />
          </>
        )}
        {id === 'prism' && (
          <>
            <polygon points="28,10 46,44 10,44" fill="#eef6fb" />
            <line x1="4" y1="29" x2="21" y2="29" stroke="var(--piece-yellow)" strokeWidth="2.5" />
            <line x1="36" y1="27" x2="52" y2="22" stroke="var(--piece-red)" strokeWidth="2" />
            <line x1="37" y1="31" x2="52" y2="31" stroke="var(--accent)" strokeWidth="2" />
            <line x1="38" y1="35" x2="52" y2="40" stroke="var(--piece-blue)" strokeWidth="2" />
          </>
        )}
        {id === 'mobile' && (
          <>
            <line x1="28" y1="6" x2="28" y2="16" />
            <line x1="12" y1="16" x2="44" y2="16" />
            <line x1="12" y1="16" x2="12" y2="26" />
            <line x1="44" y1="16" x2="44" y2="30" />
            <circle cx="12" cy="31" r="5" fill="var(--piece-red)" />
            <polygon points="44,30 50,42 38,42" fill="var(--piece-blue)" />
            <line x1="28" y1="16" x2="28" y2="36" />
            <rect x="23" y="36" width="10" height="10" rx="2" fill="var(--piece-yellow)" />
          </>
        )}
        {id === 'kalimba' && (
          <>
            <rect x="11" y="14" width="34" height="34" rx="10" fill="var(--surface-tray)" />
            <circle cx="28" cy="35" r="5" fill="var(--ink)" opacity="0.22" stroke="none" />
            <rect x="17" y="10" width="3.5" height="15" rx="1.5" fill="var(--piece-blue)" />
            <rect x="23" y="8" width="3.5" height="19" rx="1.5" fill="var(--accent)" />
            <rect x="29.5" y="8" width="3.5" height="19" rx="1.5" fill="var(--accent)" />
            <rect x="35.5" y="10" width="3.5" height="15" rx="1.5" fill="var(--piece-blue)" />
            <line x1="13" y1="19" x2="43" y2="19" strokeWidth="2.2" />
          </>
        )}
        {id === 'train_stamp' && (
          <>
            <rect x="12" y="30" width="32" height="14" rx="3" fill="var(--piece-red)" />
            <rect x="12" y="38" width="32" height="6" rx="1" fill="var(--ink)" opacity="0.18" stroke="none" />
            <rect x="22" y="18" width="12" height="12" rx="3" fill="var(--surface-tray)" />
            <circle cx="28" cy="14" r="6" fill="var(--piece-orange)" />
          </>
        )}
        {id === 'rings' && (
          <>
            <line x1="28" y1="10" x2="28" y2="44" strokeWidth="3" />
            <rect x="10" y="38" width="36" height="8" rx="4" fill="var(--piece-red)" />
            <rect x="14" y="30" width="28" height="8" rx="4" fill="var(--piece-orange)" />
            <rect x="18" y="22" width="20" height="8" rx="4" fill="var(--piece-yellow)" />
            <rect x="21" y="14" width="14" height="8" rx="4" fill="var(--accent)" />
          </>
        )}
        {id === 'boat_fold' && (
          <>
            <polygon points="28,12 18,32 38,32" fill="var(--surface-raised)" />
            <polygon points="7,30 49,30 40,42 16,42" fill="var(--piece-blue)" />
            <polyline points="16,42 28,32 40,42" fill="var(--surface-subtle)" />
          </>
        )}
        {id === 'compass' && (
          <>
            <circle cx="28" cy="29" r="17" fill="var(--surface-tray)" />
            <circle cx="28" cy="29" r="13" fill="var(--surface-raised)" />
            <polygon points="28,17 32,29 28,27 24,29" fill="var(--piece-red)" />
            <polygon points="28,41 32,29 28,31 24,29" fill="var(--piece-blue)" />
            <circle cx="28" cy="29" r="2" fill="var(--ink)" />
            <rect x="24" y="8" width="8" height="4" rx="1.5" fill="var(--piece-yellow)" />
          </>
        )}
        {id === 'owl_doll' && (
          <>
            <path d="M16 14 L22 18 L34 18 L40 14 L42 36 C42 43 35 46 28 46 C21 46 14 43 14 36 Z" fill="var(--piece-purple)" />
            <circle cx="22" cy="27" r="5" fill="var(--surface-raised)" />
            <circle cx="34" cy="27" r="5" fill="var(--surface-raised)" />
            <circle cx="22" cy="27" r="2" fill="var(--ink)" stroke="none" />
            <circle cx="34" cy="27" r="2" fill="var(--ink)" stroke="none" />
            <polygon points="28,29 25,35 31,35" fill="var(--piece-yellow)" />
          </>
        )}
        {id === 'tangram_cat' && (
          <>
            <polygon points="16,14 23,22 16,26" fill="var(--piece-orange)" />
            <polygon points="40,14 33,22 40,26" fill="var(--piece-yellow)" />
            <polygon points="16,26 40,26 28,36" fill="var(--piece-red)" />
            <polygon points="28,36 16,46 40,46" fill="var(--accent)" />
            <circle cx="23" cy="28" r="1.4" fill="var(--ink)" stroke="none" />
            <circle cx="33" cy="28" r="1.4" fill="var(--ink)" stroke="none" />
          </>
        )}
        {id === 'bell' && (
          <>
            <path d="M24 12 C24 8 32 8 32 12" fill="none" />
            <path d="M15 37 C15 24 20 14 28 14 C36 14 41 24 41 37 L45 41 H11 Z" fill="var(--piece-yellow)" />
            <circle cx="28" cy="43" r="4" fill="var(--piece-orange)" />
          </>
        )}
        {id === 'kite_spool' && (
          <>
            <rect x="13" y="13" width="30" height="6" rx="3" fill="var(--surface-tray-edge)" />
            <rect x="13" y="37" width="30" height="6" rx="3" fill="var(--surface-tray-edge)" />
            <rect x="17" y="19" width="22" height="18" fill="var(--accent-tint)" />
            <line x1="17" y1="23" x2="39" y2="23" stroke="var(--accent)" strokeWidth="2.2" />
            <line x1="17" y1="28" x2="39" y2="28" stroke="var(--piece-orange)" strokeWidth="2.2" />
            <line x1="17" y1="33" x2="39" y2="33" stroke="var(--accent)" strokeWidth="2.2" />
            <path d="M39 28 C46 28 48 36 42 46" fill="none" stroke="var(--piece-orange)" strokeWidth="1.8" />
            <circle cx="42" cy="46" r="2.2" fill="var(--piece-red)" stroke="none" />
          </>
        )}
        {id === 'sundial' && (
          <>
            <ellipse cx="28" cy="34" rx="18" ry="11" fill="var(--surface-tray)" />
            <ellipse cx="28" cy="32" rx="15" ry="8" fill="var(--surface-raised)" />
            <polygon points="28,14 28,32 39,30" fill="var(--piece-yellow)" />
            <line x1="28" y1="14" x2="28" y2="32" strokeWidth="2" />
          </>
        )}
        {id === 'tuning_fork' && (
          <>
            <line x1="28" y1="32" x2="28" y2="48" strokeWidth="3.5" />
            <path d="M19 10 V24 C19 30 23 32 28 32 C33 32 37 30 37 24 V10" fill="none" strokeWidth="3.5" />
            <path d="M12 14 C10 17 10 21 12 24" fill="none" stroke="var(--accent)" strokeWidth="1.8" />
            <path d="M44 14 C46 17 46 21 44 24" fill="none" stroke="var(--accent)" strokeWidth="1.8" />
          </>
        )}
      </g>
    </svg>
  );
}
