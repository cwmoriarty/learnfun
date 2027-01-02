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

/**
 * Serene, low-stimulation panoramic storybook backdrops for each of the 6 Adventure Worlds.
 * Rendered softly behind the Playroom hero, World Passport postcard, and active puzzle stages
 * so worlds feel alive without adding visual clutter or high-contrast distractions.
 */
export function WorldBackdrop({
  id,
  className = '',
  intensity = 'soft',
}: {
  id: WorldId;
  className?: string;
  intensity?: 'soft' | 'card';
}) {
  const opacity = intensity === 'card' ? 0.92 : 0.42;
  return (
    <svg
      className={`world-backdrop ${className}`}
      viewBox="0 0 1200 280"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      style={{ opacity }}
    >
      {id === 'meadow' && (
        <g>
          <rect width="1200" height="280" fill="#eef7f0" />
          <circle cx="1010" cy="76" r="42" fill="#f6d984" opacity="0.72" />
          <path d="M120 74 Q146 52 178 66 Q204 56 224 76 H112 Z" fill="#ffffff" opacity="0.82" />
          <path d="M720 62 Q750 40 788 54 Q814 48 830 66 H712 Z" fill="#ffffff" opacity="0.78" />
          <path d="M0 198 Q260 120 560 185 Q880 245 1200 162 V280 H0 Z" fill="#bfe2c8" />
          <path d="M0 228 Q340 166 690 218 Q980 258 1200 202 V280 H0 Z" fill="#92cc9f" />
          <g fill="#f5a4a9">
            <circle cx="164" cy="238" r="5" />
            <circle cx="482" cy="222" r="4.5" />
            <circle cx="924" cy="234" r="5" />
          </g>
          <g fill="#f5cf64">
            <circle cx="290" cy="246" r="4.5" />
            <circle cx="760" cy="242" r="5" />
            <circle cx="1080" cy="228" r="4.5" />
          </g>
        </g>
      )}
      {id === 'island' && (
        <g>
          <rect width="1200" height="280" fill="#eaf6f8" />
          <circle cx="210" cy="78" r="38" fill="#f8d87e" opacity="0.78" />
          <path d="M0 176 H1200 V280 H0 Z" fill="#9ad4e3" />
          <path d="M60 204 Q160 194 260 204 M540 216 Q660 205 780 216 M920 198 Q1030 188 1140 198" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
          <path d="M740 236 Q940 156 1160 236 Z" fill="#f3d58e" />
          <path d="M956 190 Q972 126 992 98" fill="none" stroke="#8a6c4e" strokeWidth="9" strokeLinecap="round" />
          <path d="M992 98 Q934 78 906 110 M992 98 Q1040 72 1066 108 M992 98 Q1016 118 1048 134 M992 98 Q954 114 934 134" fill="none" stroke="#539e72" strokeWidth="8" strokeLinecap="round" />
          {/* Tiny distant sailboat */}
          <path d="M312 174 L334 132 L346 174 Z" fill="#fffdf8" />
          <path d="M304 176 H354 L344 186 H314 Z" fill="#d97b66" />
        </g>
      )}
      {id === 'ice_cave' && (
        <g>
          <rect width="1200" height="280" fill="#ebf4fc" />
          {/* Soft crystal glacier arches */}
          <polygon points="0,280 0,72 140,18 240,120 160,280" fill="#cde4f7" />
          <polygon points="1200,280 1200,66 1050,24 940,128 1030,280" fill="#cde4f7" />
          <polygon points="150,280 235,108 320,280" fill="#b4d6f2" />
          <polygon points="270,280 350,152 430,280" fill="#d6eaf9" />
          <polygon points="810,280 900,118 990,280" fill="#b4d6f2" />
          <polygon points="910,280 1005,146 1090,280" fill="#9bc5e9" />
          {/* Gentle shimmering crystal snow floor & lanterns */}
          <path d="M0 232 Q360 202 720 226 Q960 242 1200 218 V280 H0 Z" fill="#dff0fc" />
          <circle cx="235" cy="96" r="14" fill="#fff7d6" opacity="0.82" />
          <circle cx="900" cy="108" r="12" fill="#fff7d6" opacity="0.78" />
          <circle cx="590" cy="70" r="6" fill="#ffffff" opacity="0.9" />
          <circle cx="670" cy="98" r="5" fill="#ffffff" opacity="0.8" />
        </g>
      )}
      {id === 'observatory' && (
        <g>
          <rect width="1200" height="280" fill="#f1ecfa" />
          <circle cx="195" cy="72" r="26" fill="#f7da84" opacity="0.8" />
          <circle cx="206" cy="66" r="23" fill="#f1ecfa" />
          {/* Star flecks */}
          <g fill="#c9b4eb">
            <circle cx="380" cy="54" r="4" />
            <circle cx="520" cy="78" r="3.5" />
            <circle cx="710" cy="48" r="4.5" />
            <circle cx="880" cy="76" r="3.5" />
          </g>
          {/* Pastel cloud sea */}
          <path d="M0 212 Q110 162 240 198 Q360 148 510 194 Q680 156 840 196 Q1010 154 1200 198 V280 H0 Z" fill="#ddd2f4" />
          <path d="M0 238 Q190 196 390 228 Q610 192 840 232 Q1030 202 1200 228 V280 H0 Z" fill="#faf7ff" />
          {/* Observatory dome */}
          <path d="M926 218 V168 A68 68 0 0 1 1062 168 V218 Z" fill="#fffaf0" stroke="#9982c9" strokeWidth="4" />
          <line x1="1018" y1="138" x2="1096" y2="86" stroke="#7c66b0" strokeWidth="10" strokeLinecap="round" />
        </g>
      )}
      {id === 'coral_reef' && (
        <g>
          <rect width="1200" height="280" fill="#fceee9" />
          {/* Soft underwater light beams */}
          <polygon points="240,0 380,0 260,280 120,280" fill="#fffaf2" opacity="0.52" />
          <polygon points="740,0 900,0 780,280 610,280" fill="#fffaf2" opacity="0.46" />
          {/* Sandy sea floor */}
          <path d="M0 226 Q320 196 660 226 Q940 248 1200 212 V280 H0 Z" fill="#f3d4be" />
          {/* Gentle coral branches */}
          <path d="M140 250 V142 M140 192 L96 154 M140 176 L186 144" fill="none" stroke="#e38d7c" strokeWidth="14" strokeLinecap="round" />
          <path d="M1040 248 V132 M1040 184 L992 146 M1040 168 L1088 134" fill="none" stroke="#ebaa72" strokeWidth="14" strokeLinecap="round" />
          <path d="M936 254 Q920 196 942 152" fill="none" stroke="#8ec7a3" strokeWidth="10" strokeLinecap="round" />
          {/* Soft bubbles */}
          <g fill="#a9d7ec" opacity="0.72">
            <circle cx="220" cy="112" r="10" />
            <circle cx="246" cy="84" r="6" />
            <circle cx="962" cy="96" r="9" />
            <circle cx="988" cy="68" r="5.5" />
          </g>
        </g>
      )}
      {id === 'starlight' && (
        <g>
          <rect width="1200" height="280" fill="#e6f1f2" />
          {/* Serene aurora ribbons */}
          <path d="M0 98 Q300 28 600 84 Q900 138 1200 58" fill="none" stroke="#74c69d" strokeWidth="36" strokeLinecap="round" opacity="0.34" />
          <path d="M0 128 Q320 68 650 112 Q960 154 1200 86" fill="none" stroke="#79b4d9" strokeWidth="26" strokeLinecap="round" opacity="0.28" />
          {/* Mountain ridge */}
          <polygon points="0,280 180,126 370,280" fill="#b4d0da" />
          <polygon points="240,280 460,104 680,280" fill="#9bc0cd" />
          <polygon points="620,280 860,114 1100,280" fill="#b4d0da" />
          <polygon points="880,280 1070,136 1200,280" fill="#8bb2c0" />
          {/* Star flecks */}
          <g fill="#f2c95d" opacity="0.85">
            <circle cx="150" cy="54" r="4" />
            <circle cx="430" cy="48" r="4.5" />
            <circle cx="770" cy="56" r="4" />
            <circle cx="1010" cy="46" r="5" />
          </g>
        </g>
      )}
    </svg>
  );
}
