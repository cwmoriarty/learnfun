import type { WorldId } from '../types/models';

/**
 * Handcrafted miniature storybook emblems for the 6 Adventure Worlds
 * (Sunlit Meadow, Island Adventure, Ice Cave, Cloud Observatory, Coral Reef, Starlight Summit).
 */
export function WorldEmblem({ id, size = 28 }: { id: WorldId; size?: number }) {
  const ink = '#44322b';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      stroke={ink}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {id === 'meadow' && (
        <g>
          <circle cx="18" cy="18" r="15.5" fill="#dff2e4" />
          <circle cx="24" cy="11" r="4" fill="#f5c754" />
          <path d="M4 25 Q13 17 22 23 Q27 26 32 23 L32 29 A15.5 15.5 0 0 1 4 29 Z" fill="#6ab57e" />
          <circle cx="12" cy="24" r="2.2" fill="#f59aa0" strokeWidth="1.3" />
          <circle cx="23" cy="26" r="2" fill="#f5c754" strokeWidth="1.3" />
        </g>
      )}
      {id === 'island' && (
        <g>
          <circle cx="18" cy="18" r="15.5" fill="#d9f2f7" />
          <path d="M4 25 H32 L30 30 A15.5 15.5 0 0 1 6 30 Z" fill="#4fa6c4" />
          <path d="M8 25 Q18 18 28 25 Z" fill="#f5cf78" />
          <path d="M18 21 Q19 14 21 11" strokeWidth="2.2" />
          <path d="M21 11 Q14 8 11 13 M21 11 Q26 7 29 12 M21 11 Q23 14 27 16" stroke="#3f8f63" strokeWidth="2.2" />
        </g>
      )}
      {id === 'ice_cave' && (
        <g>
          <circle cx="18" cy="18" r="15.5" fill="#dcecfb" />
          <polygon points="8,28 13,12 18,28" fill="#8cc4f0" />
          <polygon points="15,28 21,8 27,28" fill="#b7dcf8" />
          <polygon points="22,28 27,15 31,28" fill="#6ca8df" />
          <circle cx="11" cy="11" r="1.6" fill="#fffdf8" stroke="none" />
          <circle cx="27" cy="10" r="1.4" fill="#fffdf8" stroke="none" />
        </g>
      )}
      {id === 'observatory' && (
        <g>
          <circle cx="18" cy="18" r="15.5" fill="#ebe5f9" />
          <path d="M10 26 V20 A8 8 0 0 1 26 20 V26 Z" fill="#fff8ec" />
          <line x1="21" y1="15" x2="29" y2="9" strokeWidth="2.6" />
          <circle cx="10" cy="11" r="2.2" fill="#f5c754" strokeWidth="1.2" />
          <path d="M7 27 Q18 24 29 27" stroke="#9982c9" strokeWidth="2.4" />
        </g>
      )}
      {id === 'coral_reef' && (
        <g>
          <circle cx="18" cy="18" r="15.5" fill="#fdebe6" />
          <path d="M12 29 V17 M12 22 L8 18 M12 20 L16 16" stroke="#df6c5c" strokeWidth="2.8" />
          <path d="M23 29 V15 M23 21 L28 17 M23 19 L19 15" stroke="#eb8c4f" strokeWidth="2.8" />
          <circle cx="17" cy="11" r="2" fill="#7ec4e8" strokeWidth="1.2" />
          <circle cx="25" cy="10" r="1.4" fill="#7ec4e8" strokeWidth="1.2" />
        </g>
      )}
      {id === 'starlight' && (
        <g>
          <circle cx="18" cy="18" r="15.5" fill="#2c4959" />
          <path d="M7 13 Q18 7 29 13" stroke="#74c69d" strokeWidth="2.6" />
          <polygon points="5,29 14,15 22,29" fill="#5b7f96" />
          <polygon points="14,29 23,13 31,29" fill="#7aa0b8" />
          <circle cx="18" cy="9" r="1.8" fill="#f6d167" stroke="none" />
          <circle cx="26" cy="11" r="1.3" fill="#f6d167" stroke="none" />
        </g>
      )}
    </svg>
  );
}
