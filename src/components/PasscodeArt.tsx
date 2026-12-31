import type { ThemeId } from '../types/models';
import { PictureArt } from './Icons';

const LETTER_PALETTE: Record<string, { bg: string; tilt: number }> = {
  lt_a: { bg: '#f4a398', tilt: -4 },
  lt_b: { bg: '#8ec4e6', tilt: 3 },
  lt_c: { bg: '#f7d36c', tilt: -3 },
  lt_d: { bg: '#95d4a6', tilt: 4 },
  lt_e: { bg: '#c7a4d6', tilt: -2 },
  lt_f: { bg: '#f4b078', tilt: 3 },
  lt_g: { bg: '#8cc9b9', tilt: -4 },
  lt_h: { bg: '#f29eb0', tilt: 2 },
  lt_k: { bg: '#9ab7e6', tilt: -3 },
  lt_m: { bg: '#f7c963', tilt: 4 },
  lt_n: { bg: '#9bd193', tilt: -3 },
  lt_p: { bg: '#f2a190', tilt: 3 },
  lt_r: { bg: '#8ec8e2', tilt: -4 },
  lt_s: { bg: '#d0a8d8', tilt: 3 },
  lt_t: { bg: '#f5b77b', tilt: -2 },
  lt_w: { bg: '#8ecbb2', tilt: 4 },
};

/**
 * Handcrafted kawaii vector art for all 80 ST Math-style passcode tiles
 * (16 Animals, 16 Foods, 16 Vehicles, 16 Wooden Letter Blocks, 16 Clothing items).
 * Automatically delegates legacy v1 picture IDs to PictureArt so existing accounts render seamlessly.
 */
export function PasscodeTileArt({
  id,
  theme = 'montessori',
  size = 54,
}: {
  id: string;
  theme?: ThemeId;
  size?: number;
}) {
  // Delegate legacy v1 IDs and shared icons seamlessly
  const legacyMap: Record<string, string> = {
    an_fox: 'fox',
    an_owl: 'owl',
    an_turtle: 'turtle',
    an_whale: 'whale',
    an_bear: 'bear',
    an_rabbit: 'rabbit',
    an_cat: 'cat',
    vh_boat: 'boat',
    vh_train: 'train',
  };
  if (legacyMap[id]) {
    return <PictureArt id={legacyMap[id]} theme={theme} size={size} />;
  }
  if (!id.includes('_')) {
    return <PictureArt id={id} theme={theme} size={size} />;
  }

  const bauhaus = theme === 'bauhaus';
  const kawaii = theme === 'kawaii70s';
  const ink = bauhaus ? 'var(--ink)' : '#44322b';
  const out = bauhaus ? 2.25 : 2.05;
  const fine = 1.35;
  const cream = '#fffbf3';
  const blush = '#f59aa0';
  const sheen = 'rgba(255, 253, 248, 0.65)';
  const red = bauhaus ? 'var(--piece-red)' : '#df6c5c';
  const blue = bauhaus ? 'var(--piece-blue)' : '#66a5cc';
  const yellow = bauhaus ? 'var(--piece-yellow)' : '#f5c754';
  const green = bauhaus ? 'var(--piece-green)' : '#52a178';
  const purple = bauhaus ? 'var(--piece-purple)' : '#9473a1';
  const orange = bauhaus ? 'var(--piece-orange)' : '#eb8c4f';

  // Category 4: Handcrafted colorful wooden Montessori/kawaii letter blocks (16 letters)
  if (id.startsWith('lt_')) {
    const letter = id.slice(3).toUpperCase();
    const spec = LETTER_PALETTE[id] ?? { bg: yellow, tilt: -3 };
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
        <ellipse cx="32" cy="57" rx="18" ry="2.6" fill={ink} opacity="0.1" />
        <g transform={`rotate(${bauhaus ? 0 : spec.tilt} 32 32)`}>
          <rect
            x="9"
            y="9"
            width="46"
            height="46"
            rx={bauhaus ? 4 : 13}
            fill={spec.bg}
            stroke={ink}
            strokeWidth={out}
          />
          <rect
            x="14"
            y="14"
            width="36"
            height="36"
            rx={bauhaus ? 2 : 9}
            fill={cream}
            stroke={ink}
            strokeWidth="1.2"
            opacity="0.92"
          />
          <text
            x="32"
            y="41.5"
            textAnchor="middle"
            fill={ink}
            fontSize="27"
            fontWeight="700"
            fontFamily="'Hiragino Maru Gothic ProN', 'Quicksand', 'Avenir Next Rounded', sans-serif"
          >
            {letter}
          </text>
          {!bauhaus && <circle cx="44.5" cy="19.5" r="2" fill={spec.bg} />}
        </g>
      </svg>
    );
  }

  const face = (cx: number, cy: number, spread = 6.5, r = 2.1, showBlush = true) => (
    <g stroke="none">
      <circle cx={cx - spread} cy={cy} r={r} fill={ink} />
      <circle cx={cx + spread} cy={cy} r={r} fill={ink} />
      <circle cx={cx - spread - 0.6} cy={cy - 0.7} r={r * 0.42} fill="#fff" />
      <circle cx={cx + spread - 0.6} cy={cy - 0.7} r={r * 0.42} fill="#fff" />
      {showBlush && (
        <>
          <ellipse cx={cx - spread - 3.2} cy={cy + 2.4} rx="2.6" ry="1.5" fill={blush} opacity={bauhaus ? 0.35 : 0.62} />
          <ellipse cx={cx + spread + 3.2} cy={cy + 2.4} rx="2.6" ry="1.5" fill={blush} opacity={bauhaus ? 0.35 : 0.62} />
        </>
      )}
    </g>
  );

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
        {/* ======================== ANIMALS (remaining 9) ======================== */}
        {id === 'an_dog' && (
          <g transform="rotate(-4 32 34)">
            <path d="M16 25 C9 29 9 43 16 44 C20 44 21 36 21 29 Z" fill="#a8764c" />
            <path d="M48 25 C55 29 55 43 48 44 C44 44 43 36 43 29 Z" fill="#a8764c" />
            <path d="M17 35 C17 22 24 16 32 16 C40 16 47 22 47 35 C47 46 40 52 32 52 C24 52 17 46 17 35 Z" fill="#e5be91" />
            <ellipse cx="32" cy="40" rx="8.5" ry="6.5" fill={cream} stroke="none" />
            {face(32, 33, 6.8, 2.2)}
            <ellipse cx="32" cy="37.5" rx="3" ry="2.1" fill={ink} stroke="none" />
            <path d="M29 41 Q30.5 43.2 32 41 Q33.5 43.2 35 41" fill="none" strokeWidth={fine} />
            <path d="M30.5 42.5 C30.5 45.5 33.5 45.5 33.5 42.5 Z" fill={blush} stroke="none" />
          </g>
        )}
        {id === 'an_frog' && (
          <g transform="rotate(3 32 36)">
            <circle cx="21" cy="21" r="7.5" fill="#7ec987" />
            <circle cx="43" cy="21" r="7.5" fill="#7ec987" />
            <circle cx="21" cy="21" r="4.2" fill={cream} stroke="none" />
            <circle cx="43" cy="21" r="4.2" fill={cream} stroke="none" />
            <path d="M13 38 C13 26 21 21 32 21 C43 21 51 26 51 38 C51 49 43 53 32 53 C21 53 13 49 13 38 Z" fill="#7ec987" />
            <ellipse cx="32" cy="45" rx="13" ry="6.5" fill="#e4f7dc" stroke="none" />
            <circle cx="21.5" cy="21" r="2.2" fill={ink} stroke="none" />
            <circle cx="42.5" cy="21" r="2.2" fill={ink} stroke="none" />
            <circle cx="20.8" cy="20.2" r="0.85" fill="#fff" stroke="none" />
            <circle cx="41.8" cy="20.2" r="0.85" fill="#fff" stroke="none" />
            <ellipse cx="19" cy="36" rx="3.4" ry="2" fill={blush} opacity="0.65" stroke="none" />
            <ellipse cx="45" cy="36" rx="3.4" ry="2" fill={blush} opacity="0.65" stroke="none" />
            <path d="M24 36 Q32 42 40 36" fill="none" strokeWidth="1.8" />
          </g>
        )}
        {id === 'an_penguin' && (
          <g transform="rotate(-4 32 34)">
            <ellipse cx="24" cy="54" rx="5.5" ry="2.8" fill={yellow} />
            <ellipse cx="40" cy="54" rx="5.5" ry="2.8" fill={yellow} />
            <path d="M16 36 C16 18 22 10 32 10 C42 10 48 18 48 36 C48 48 42 54 32 54 C22 54 16 48 16 36 Z" fill="#4b6887" />
            <path d="M32 22 C27 18 20 20 20 27 C20 34 22 50 32 50 C42 50 44 34 44 27 C44 20 37 18 32 22 Z" fill={cream} stroke="none" />
            {face(32, 27.5, 6.2, 2.1)}
            <path d="M29 30 Q32 28.5 35 30 Q32 34 29 30 Z" fill={yellow} />
            <path d="M18 38 Q32 42 46 38 C46 41 43 43 32 44 C21 43 18 41 18 38 Z" fill={green} />
          </g>
        )}
        {id === 'an_lion' && (
          <g transform="rotate(3 32 33)">
            {/* Fluffy scalloped mane */}
            <path
              d="M32 8 C37 8 40 11 43 11 C48 11 52 16 51 21 C55 24 56 30 53 34 C55 39 52 45 47 46 C45 51 39 54 34 52 C30 55 23 53 21 48 C15 48 11 43 13 38 C9 34 10 27 14 24 C13 18 17 13 22 14 C25 10 28 8 32 8 Z"
              fill={orange}
            />
            <circle cx="32" cy="33" r="14.5" fill={yellow} />
            {face(32, 32, 6, 2.1)}
            <polygon points="29.5,35.5 34.5,35.5 32,38.2" fill={ink} stroke="none" />
            <path d="M28.5 40 Q30.2 42 32 40 Q33.8 42 35.5 40" fill="none" strokeWidth={fine} />
          </g>
        )}
        {id === 'an_panda' && (
          <g transform="rotate(-4 32 34)">
            <circle cx="17" cy="18" r="6.8" fill={ink} />
            <circle cx="47" cy="18" r="6.8" fill={ink} />
            <path d="M13 35 C13 22 21 16 32 16 C43 16 51 22 51 35 C51 47 43 53 32 53 C21 53 13 47 13 35 Z" fill={cream} />
            <ellipse cx="23.5" cy="34.5" rx="6.2" ry="5" transform="rotate(-14 23.5 34.5)" fill={ink} stroke="none" />
            <ellipse cx="40.5" cy="34.5" rx="6.2" ry="5" transform="rotate(14 40.5 34.5)" fill={ink} stroke="none" />
            <circle cx="24" cy="34" r="1.9" fill="#fff" stroke="none" />
            <circle cx="40" cy="34" r="1.9" fill="#fff" stroke="none" />
            <ellipse cx="18.5" cy="41" rx="3" ry="1.8" fill={blush} opacity="0.65" stroke="none" />
            <ellipse cx="45.5" cy="41" rx="3" ry="1.8" fill={blush} opacity="0.65" stroke="none" />
            <ellipse cx="32" cy="38.5" rx="2.8" ry="1.9" fill={ink} stroke="none" />
            <path d="M29 42 Q30.5 44 32 42 Q33.5 44 35 42" fill="none" strokeWidth={fine} />
          </g>
        )}
        {id === 'an_duck' && (
          <g transform="rotate(-4 32 35)">
            <path d="M12 42 C12 31 20 28 31 28 C33 17 42 13 48 18 C53 22 53 30 47 34 C49 45 42 52 29 52 C18 52 12 48 12 42 Z" fill={yellow} />
            <path d="M49 23 C54 22 57 25 56 28 C54 30 50 29 48 28 Z" fill={orange} />
            <path d="M21 38 C26 35 34 36 37 41 C33 45 25 45 21 41 Z" fill="#f7d87c" strokeWidth={fine} />
            <circle cx="43.5" cy="22.5" r="2.1" fill={ink} stroke="none" />
            <circle cx="42.8" cy="21.8" r="0.8" fill="#fff" stroke="none" />
            <ellipse cx="43" cy="26.8" rx="2.5" ry="1.4" fill={blush} opacity="0.65" stroke="none" />
            <path d="M10 54 Q21 51 32 54 Q43 57 54 54" fill="none" stroke={blue} strokeWidth="2.1" />
          </g>
        )}
        {id === 'an_bee' && (
          <g transform="rotate(-8 32 34)">
            <ellipse cx="26" cy="20" rx="7.5" ry="10" transform="rotate(-24 26 20)" fill="#e8f6fc" />
            <ellipse cx="39" cy="19" rx="7" ry="9.5" transform="rotate(20 39 19)" fill="#e8f6fc" />
            <ellipse cx="32" cy="36" rx="17" ry="13.5" fill={yellow} />
            <path d="M29 23 V49 M38 24 V48" stroke={ink} strokeWidth="4.2" />
            <path d="M49 36 L55 36" strokeWidth="2.2" />
            <circle cx="21" cy="34" r="2.1" fill={ink} stroke="none" />
            <circle cx="20.4" cy="33.3" r="0.75" fill="#fff" stroke="none" />
            <ellipse cx="22.5" cy="38.5" rx="2.5" ry="1.4" fill={blush} opacity="0.65" stroke="none" />
            <path d="M18 39 Q21 41.5 24 39.5" fill="none" strokeWidth={fine} />
          </g>
        )}
        {id === 'an_octopus' && (
          <g>
            <path d="M18 42 C12 45 10 52 15 53 C19 53 20 48 23 46 M26 45 C24 51 25 56 29 55 M38 45 C40 51 39 56 35 55 M46 42 C52 45 54 52 49 53 C45 53 44 48 41 46" fill="none" stroke={red} strokeWidth="5.4" />
            <path d="M18 42 C12 45 10 52 15 53 M46 42 C52 45 54 52 49 53" fill="none" stroke={ink} strokeWidth={out} />
            <path d="M15 31 C15 17 22 11 32 11 C42 11 49 17 49 31 C49 41 42 46 32 46 C22 46 15 41 15 31 Z" fill={red} />
            <path d="M23 16 Q32 13.5 41 16" fill="none" stroke={sheen} strokeWidth="2.1" />
            {face(32, 32, 6.5, 2.2)}
            <path d="M29.5 36.5 Q32 39 34.5 36.5" fill="none" strokeWidth={fine} />
          </g>
        )}
        {id === 'an_dino' && (
          <g transform="rotate(-4 32 34)">
            <path d="M27 11 L32 14 L27 18 M21 18 L25 22 L19 25 M16 28 L20 32 L14 35" fill={yellow} strokeWidth="1.4" />
            <path d="M16 45 C14 37 19 29 26 26 C26 16 32 11 40 12 C48 13 52 19 50 26 C49 30 43 32 39 32 C41 37 44 43 44 51 H36 V46 H26 V51 H18 C17 48 16 47 16 45 Z" fill={green} />
            <circle cx="42" cy="19.5" r="2.1" fill={ink} stroke="none" />
            <circle cx="41.3" cy="18.8" r="0.8" fill="#fff" stroke="none" />
            <ellipse cx="42" cy="23.5" rx="2.4" ry="1.4" fill={blush} opacity="0.6" stroke="none" />
            <path d="M44 25 Q47.5 26 49.5 24" fill="none" strokeWidth={fine} />
          </g>
        )}

        {/* ======================== FOODS (16) ======================== */}
        {id === 'fd_apple' && (
          <g transform="rotate(-6 32 34)">
            <path d="M32 18 C32 11 35 8 38 8" fill="none" strokeWidth="2.4" />
            <path d="M34 15 C40 10 47 10 48 16 C44 19 39 19 34 15 Z" fill={green} />
            <path d="M32 20 C24 16 14 22 14 34 C14 46 22 54 32 52 C42 54 50 46 50 34 C50 22 40 16 32 20 Z" fill={red} />
            <path d="M21 26 C19 30 19 35 21 39" fill="none" stroke={sheen} strokeWidth="2.4" />
            {kawaii && face(32, 36, 5.5, 1.7)}
          </g>
        )}
        {id === 'fd_banana' && (
          <g transform="rotate(-8 32 34)">
            <path d="M43 12 C48 25 43 41 25 48 C18 50 13 48 12 44 C26 41 37 31 39 14 Z" fill={yellow} />
            <path d="M39 14 L42 9 L45 12" fill="#8b6547" />
            <path d="M20 44 C31 40 39 32 41 21" fill="none" stroke={sheen} strokeWidth="2" />
          </g>
        )}
        {id === 'fd_berry' && (
          <g transform="rotate(-7 32 34)">
            <path d="M18 24 C17 37 24 52 32 54 C40 52 47 37 46 24 C42 19 22 19 18 24 Z" fill={red} />
            <path d="M21 22 L27 16 L32 21 L37 16 L43 22 L37 25 L32 22 L27 25 Z" fill={green} />
            <g fill={yellow} stroke="none">
              <circle cx="26" cy="31" r="1.4" />
              <circle cx="36" cy="30" r="1.4" />
              <circle cx="31" cy="37" r="1.4" />
              <circle cx="27" cy="43" r="1.4" />
              <circle cx="37" cy="42" r="1.4" />
            </g>
          </g>
        )}
        {id === 'fd_pizza' && (
          <g transform="rotate(-10 32 34)">
            <path d="M14 20 Q32 10 50 20 L32 54 Z" fill={yellow} />
            <path d="M12 20 Q32 10 52 20 C51 24 48 25 46 24 Q32 16 18 24 C16 25 13 24 12 20 Z" fill={orange} />
            <circle cx="27" cy="29" r="3.4" fill={red} strokeWidth={fine} />
            <circle cx="37" cy="31" r="3.2" fill={red} strokeWidth={fine} />
            <circle cx="32" cy="41" r="3" fill={red} strokeWidth={fine} />
            <circle cx="33" cy="25" r="1.8" fill={green} stroke="none" />
          </g>
        )}
        {id === 'fd_cake' && (
          <g>
            <path d="M14 34 H50 V50 C50 53 47 54 44 54 H20 C17 54 14 53 14 50 Z" fill="#f7e3b7" />
            <path d="M14 34 C14 29 18 27 22 27 H42 C46 27 50 29 50 34 C47 38 43 34 40 38 C36 34 32 39 28 36 C24 39 18 38 14 34 Z" fill={blush} />
            <rect x="29.5" y="15" width="5" height="12" rx="1.5" fill={blue} />
            <path d="M32 7 C34.5 10.5 35 14 32 15.5 C29 14 29.5 10.5 32 7 Z" fill={yellow} stroke={orange} strokeWidth="1.4" />
          </g>
        )}
        {id === 'fd_donut' && (
          <g transform="rotate(-6 32 32)">
            <circle cx="32" cy="32" r="20" fill="#e6b67c" />
            <path
              d="M13 30 C14 19 22 12 32 12 C42 12 50 19 51 30 C48 34 44 30 41 34 C38 30 35 33 32 32 C29 33 26 30 23 34 C20 30 16 34 13 30 Z"
              fill={blush}
            />
            <circle cx="32" cy="32" r="7" fill={cream} />
            <g strokeWidth="2.1">
              <path d="M23 20 L26 22" stroke={yellow} />
              <path d="M37 18 L40 20" stroke={blue} />
              <path d="M43 26 L45 29" stroke={green} />
              <path d="M19 27 L22 28" stroke={cream} />
            </g>
          </g>
        )}
        {id === 'fd_icecream' && (
          <g transform="rotate(-6 32 34)">
            <path d="M22 33 L42 33 L32 56 Z" fill="#e8b878" />
            <path d="M26 38 L37 44 M29 46 L35 49" stroke={orange} strokeWidth={fine} opacity="0.6" />
            <circle cx="25" cy="27" r="9" fill={blush} />
            <circle cx="39" cy="27" r="9" fill="#9bd8b2" />
            <circle cx="32" cy="19" r="9.5" fill={cream} />
            <circle cx="32" cy="10" r="3.4" fill={red} strokeWidth={fine} />
          </g>
        )}
        {id === 'fd_cookie' && (
          <g transform="rotate(6 32 32)">
            <path d="M32 12 C43 11 52 20 52 31 C53 43 43 52 32 52 C20 52 12 43 12 32 C12 20 21 13 32 12 Z" fill="#dfb074" />
            <g fill="#5b3e2e" stroke="none">
              <circle cx="24" cy="25" r="3" />
              <circle cx="38" cy="23" r="2.8" />
              <circle cx="31" cy="34" r="3.2" />
              <circle cx="22" cy="39" r="2.6" />
              <circle cx="41" cy="38" r="3" />
            </g>
            <path d="M20 20 Q26 16 32 16" fill="none" stroke={sheen} strokeWidth="2" />
          </g>
        )}
        {id === 'fd_carrot' && (
          <g transform="rotate(28 32 34)">
            <path d="M32 16 C27 9 23 11 26 17 M32 16 C32 8 36 8 35 16 M32 16 C38 10 41 13 37 18" fill="none" stroke={green} strokeWidth="2.8" />
            <path d="M23 20 C23 16 41 16 41 20 L34 54 C33 56 31 56 30 54 Z" fill={orange} />
            <path d="M27 26 H34 M28 34 H36 M29 42 H34" stroke={ink} strokeWidth={fine} opacity="0.55" />
          </g>
        )}
        {id === 'fd_cheese' && (
          <g transform="rotate(-6 32 34)">
            <path d="M12 28 L44 15 C49 20 52 25 52 30 V47 H12 Z" fill={yellow} />
            <path d="M12 28 H52" strokeWidth={fine} />
            <circle cx="24" cy="38" r="3.6" fill={orange} opacity="0.65" strokeWidth={fine} />
            <circle cx="38" cy="40" r="2.8" fill={orange} opacity="0.65" strokeWidth={fine} />
            <circle cx="44" cy="33" r="2.2" fill={orange} opacity="0.65" strokeWidth={fine} />
          </g>
        )}
        {id === 'fd_egg' && (
          <g transform="rotate(-5 32 33)">
            <path d="M16 32 C12 22 22 14 33 14 C46 14 54 24 50 35 C52 44 43 52 31 50 C19 52 10 43 16 32 Z" fill={cream} />
            <circle cx="32" cy="32" r="10.5" fill={yellow} />
            <path d="M26 27 C27.5 25 30 24.5 32 25" fill="none" stroke={sheen} strokeWidth="2.2" />
            {kawaii && face(32, 33, 4.5, 1.5)}
          </g>
        )}
        {id === 'fd_bread' && (
          <g transform="rotate(-4 32 34)">
            <path d="M15 27 C11 22 15 14 24 15 C28 12 36 12 40 15 C49 14 53 22 49 27 V49 C49 52 46 53 43 53 H21 C18 53 15 52 15 49 Z" fill="#d99f62" />
            <path d="M19 28 C16 24 19 18 26 19 C29 17 35 17 38 19 C45 18 48 24 45 28 V48 H19 Z" fill="#f9eed6" strokeWidth={fine} />
            {kawaii && face(32, 35, 5.8, 1.7)}
          </g>
        )}
        {id === 'fd_corn' && (
          <g transform="rotate(-14 32 34)">
            <ellipse cx="32" cy="29" rx="11.5" ry="18" fill={yellow} />
            <path d="M25 22 H39 M24 29 H40 M25 36 H39 M32 14 V44" stroke={orange} strokeWidth="1.2" opacity="0.65" />
            <path d="M32 54 C20 52 15 41 18 30 C23 36 27 42 32 48 Z" fill={green} />
            <path d="M32 54 C44 52 49 41 46 30 C41 36 37 42 32 48 Z" fill={green} />
          </g>
        )}
        {id === 'fd_melon' && (
          <g transform="rotate(-10 32 36)">
            <path d="M10 26 A23 23 0 0 0 54 26 Z" fill={green} />
            <path d="M14 26 A19 19 0 0 0 50 26 Z" fill={cream} stroke="none" />
            <path d="M17 26 A16 16 0 0 0 47 26 Z" fill={red} strokeWidth={fine} />
            <g fill={ink} stroke="none">
              <circle cx="26" cy="32" r="1.4" />
              <circle cx="32" cy="35" r="1.4" />
              <circle cx="38" cy="32" r="1.4" />
            </g>
          </g>
        )}
        {id === 'fd_pretzel' && (
          <g transform="rotate(-4 32 33)">
            <path
              d="M21 44 C11 40 10 22 22 18 C32 15 36 28 45 43 M43 44 C53 40 54 22 42 18 C32 15 28 28 19 43 M19 42 Q32 52 45 42"
              fill="none"
              stroke="#c98647"
              strokeWidth="6.4"
            />
            <path
              d="M21 44 C11 40 10 22 22 18 C32 15 36 28 45 43 M43 44 C53 40 54 22 42 18 C32 15 28 28 19 43 M19 42 Q32 52 45 42"
              fill="none"
              stroke={ink}
              strokeWidth="1.6"
            />
          </g>
        )}
        {id === 'fd_cherry' && (
          <g>
            <path d="M23 36 C25 22 33 14 38 11 C38 18 42 26 42 38" fill="none" stroke={green} strokeWidth="2.4" />
            <path d="M38 12 C45 10 51 12 51 17 C46 19 41 17 38 12 Z" fill={green} />
            <circle cx="22" cy="43" r="10.5" fill={red} />
            <circle cx="42" cy="44" r="10.5" fill={red} />
            <circle cx="18.5" cy="39.5" r="2.2" fill={sheen} stroke="none" />
            <circle cx="38.5" cy="40.5" r="2.2" fill={sheen} stroke="none" />
          </g>
        )}

        {/* ======================== VEHICLES (remaining 14) ======================== */}
        {id === 'vh_car' && (
          <g>
            <path d="M18 32 L23 20 C25 18 39 18 41 20 L46 32 Z" fill={blue} />
            <path d="M23 30 L26 22 H38 L41 30 Z" fill={cream} strokeWidth={fine} />
            <path d="M10 34 C10 30 14 29 19 29 H45 C50 29 54 31 54 36 V44 H10 Z" fill={red} />
            <circle cx="20" cy="45" r="6" fill={ink} />
            <circle cx="20" cy="45" r="2.5" fill={yellow} stroke="none" />
            <circle cx="44" cy="45" r="6" fill={ink} />
            <circle cx="44" cy="45" r="2.5" fill={yellow} stroke="none" />
            <circle cx="51" cy="36" r="2" fill={yellow} stroke="none" />
          </g>
        )}
        {id === 'vh_bus' && (
          <g>
            <rect x="9" y="18" width="46" height="27" rx="6" fill={yellow} />
            <rect x="14" y="23" width="9" height="9" rx="2" fill={cream} strokeWidth={fine} />
            <rect x="26" y="23" width="9" height="9" rx="2" fill={cream} strokeWidth={fine} />
            <rect x="38" y="23" width="12" height="9" rx="2" fill={cream} strokeWidth={fine} />
            <line x1="10" y1="36" x2="54" y2="36" stroke={orange} strokeWidth="2.4" />
            <circle cx="20" cy="46" r="5.5" fill={ink} />
            <circle cx="20" cy="46" r="2.2" fill={cream} stroke="none" />
            <circle cx="44" cy="46" r="5.5" fill={ink} />
            <circle cx="44" cy="46" r="2.2" fill={cream} stroke="none" />
          </g>
        )}
        {id === 'vh_plane' && (
          <g transform="rotate(-14 32 32)">
            <path d="M26 28 L18 12 L26 12 L37 26 Z" fill={blue} />
            <path d="M26 36 L18 52 L26 52 L37 38 Z" fill={blue} />
            <path d="M10 32 C10 27 18 25 36 25 C48 25 55 28 55 32 C55 36 48 39 36 39 C18 39 10 37 10 32 Z" fill={red} />
            <path d="M11 29 L7 20 L14 21 L18 27 Z" fill={yellow} />
            <circle cx="32" cy="31" r="2.2" fill={cream} stroke="none" />
            <circle cx="40" cy="31" r="2.2" fill={cream} stroke="none" />
          </g>
        )}
        {id === 'vh_rocket' && (
          <g transform="rotate(24 32 32)">
            <path d="M26 44 C26 51 32 56 32 56 C32 56 38 51 38 44 Z" fill={orange} />
            <path d="M29 45 C29 49 32 52 32 52 C32 52 35 49 35 45 Z" fill={yellow} stroke="none" />
            <path d="M22 36 L13 45 L22 44 Z M42 36 L51 45 L42 44 Z" fill={red} />
            <path d="M32 9 C40 16 43 27 42 43 H22 C21 27 24 16 32 9 Z" fill={cream} />
            <path d="M26 18 Q32 16 38 18 C36 13 34 11 32 9 C30 11 28 13 26 18 Z" fill={red} />
            <circle cx="32" cy="29" r="5" fill={blue} />
            <circle cx="30.5" cy="27.5" r="1.4" fill="#fff" stroke="none" />
          </g>
        )}
        {id === 'vh_bike' && (
          <g>
            <circle cx="17" cy="42" r="9.5" fill="none" strokeWidth="2.4" />
            <circle cx="47" cy="42" r="9.5" fill="none" strokeWidth="2.4" />
            <path d="M17 42 L29 27 H42 L31 42 Z M42 27 L47 42 M26 23 H33 M40 20 H46 L42 27" fill="none" stroke={red} strokeWidth="2.6" />
            <circle cx="17" cy="42" r="2.2" fill={yellow} strokeWidth={fine} />
            <circle cx="47" cy="42" r="2.2" fill={yellow} strokeWidth={fine} />
          </g>
        )}
        {id === 'vh_truck' && (
          <g>
            <rect x="8" y="21" width="28" height="22" rx="3.5" fill={green} />
            <path d="M36 27 H49 L55 34 V43 H36 Z" fill={orange} />
            <path d="M40 30 H47 L51 35 H40 Z" fill={cream} strokeWidth={fine} />
            <circle cx="19" cy="45" r="5.8" fill={ink} />
            <circle cx="19" cy="45" r="2.3" fill={yellow} stroke="none" />
            <circle cx="45" cy="45" r="5.8" fill={ink} />
            <circle cx="45" cy="45" r="2.3" fill={yellow} stroke="none" />
          </g>
        )}
        {id === 'vh_heli' && (
          <g>
            <line x1="12" y1="15" x2="52" y2="15" strokeWidth="2.6" />
            <line x1="32" y1="15" x2="32" y2="23" strokeWidth="2.4" />
            <path d="M22 33 H11 L8 27" fill="none" stroke={red} strokeWidth="3.2" />
            <path d="M21 33 C21 24 28 21 39 21 C48 21 53 26 53 34 C53 41 47 44 37 44 C26 44 21 40 21 33 Z" fill={red} />
            <path d="M35 24 C43 24 49 27 49 33 H35 Z" fill={cream} strokeWidth={fine} />
            <path d="M24 50 H48 M30 44 V50 M42 44 V50" fill="none" strokeWidth="2.2" />
          </g>
        )}
        {id === 'vh_sub' && (
          <g>
            <path d="M32 23 V13 H39" fill="none" strokeWidth="2.6" />
            <path d="M26 26 V20 C26 18 38 18 38 20 V26 Z" fill={orange} />
            <ellipse cx="34" cy="36" rx="20" ry="12" fill={yellow} />
            <path d="M14 36 L8 30 V42 Z" fill={red} />
            <circle cx="28" cy="36" r="3.6" fill={blue} />
            <circle cx="39" cy="36" r="3.6" fill={blue} />
            <path d="M9 52 Q21 49 33 52 Q45 55 56 52" fill="none" stroke={blue} strokeWidth="2.1" />
          </g>
        )}
        {id === 'vh_balloon' && (
          <g>
            <path d="M26 42 L28 48 M38 42 L36 48" strokeWidth={fine} />
            <rect x="25" y="48" width="14" height="9" rx="2.5" fill={orange} />
            <path d="M15 26 C15 14 23 8 32 8 C41 8 49 14 49 26 C49 35 41 42 32 43 C23 42 15 35 15 26 Z" fill={red} />
            <path d="M25 10 C22 18 22 33 27 42 M39 10 C42 18 42 33 37 42" fill="none" stroke={yellow} strokeWidth="3.2" />
            <path d="M15 26 C15 14 23 8 32 8 C41 8 49 14 49 26 C49 35 41 42 32 43 C23 42 15 35 15 26 Z" fill="none" />
          </g>
        )}
        {id === 'vh_tractor' && (
          <g>
            <path d="M14 20 H30 V35 H14 Z" fill={cream} />
            <path d="M11 19 H33" strokeWidth="2.8" stroke={green} />
            <path d="M30 27 H49 V40 H14 V35 H30 Z" fill={green} />
            <path d="M44 27 V18" strokeWidth="2.6" />
            <circle cx="21" cy="43" r="9" fill={ink} />
            <circle cx="21" cy="43" r="4" fill={yellow} stroke="none" />
            <circle cx="46" cy="46" r="5.5" fill={ink} />
            <circle cx="46" cy="46" r="2.2" fill={yellow} stroke="none" />
          </g>
        )}
        {id === 'vh_scooter' && (
          <g>
            <path d="M42 16 H48 M44 16 L47 45" fill="none" stroke={blue} strokeWidth="2.8" />
            <path d="M17 45 H47" stroke={red} strokeWidth="4.2" />
            <circle cx="17" cy="48" r="5.5" fill={yellow} />
            <circle cx="47" cy="48" r="5.5" fill={yellow} />
          </g>
        )}
        {id === 'vh_ship' && (
          <g>
            <rect x="20" y="18" width="24" height="14" rx="2.5" fill={cream} />
            <rect x="25" y="11" width="6" height="8" rx="1" fill={red} />
            <rect x="35" y="11" width="6" height="8" rx="1" fill={red} />
            <path d="M8 32 H56 L50 46 H14 Z" fill={blue} />
            <circle cx="24" cy="39" r="2.2" fill={yellow} stroke="none" />
            <circle cx="32" cy="39" r="2.2" fill={yellow} stroke="none" />
            <circle cx="40" cy="39" r="2.2" fill={yellow} stroke="none" />
            <path d="M8 52 Q20 49 32 52 Q44 55 56 52" fill="none" stroke={blue} strokeWidth="2.2" />
          </g>
        )}
        {id === 'vh_blimp' && (
          <g transform="rotate(-6 32 32)">
            <path d="M14 25 L8 18 L18 22 Z M14 37 L8 44 L18 40 Z" fill={red} />
            <rect x="27" y="42" width="12" height="6" rx="2" fill={yellow} />
            <ellipse cx="34" cy="31" rx="21" ry="13" fill={purple} />
            <path d="M14 31 H54" stroke={yellow} strokeWidth="3.2" />
            <ellipse cx="34" cy="31" rx="21" ry="13" fill="none" />
          </g>
        )}
        {id === 'vh_sled' && (
          <g transform="rotate(-6 32 35)">
            <path d="M14 32 H50" stroke={red} strokeWidth="5.5" />
            <path d="M14 32 H50" stroke={ink} strokeWidth="1.6" />
            <path d="M22 35 V44 M42 35 V44" strokeWidth="2.2" />
            <path d="M11 45 H48 C53 45 55 41 53 38" fill="none" stroke={orange} strokeWidth="3" />
          </g>
        )}

        {/* ======================== CLOTHING (16) ======================== */}
        {id === 'cl_hat' && (
          <g transform="rotate(-7 32 35)">
            <ellipse cx="32" cy="41" rx="23" ry="7" fill={yellow} />
            <path d="M18 39 C19 23 24 17 32 17 C40 17 45 23 46 39 Z" fill={yellow} />
            <path d="M18 35 Q32 38 46 35" fill="none" stroke={red} strokeWidth="4" />
          </g>
        )}
        {id === 'cl_crown' && (
          <g transform="rotate(-5 32 34)">
            <path d="M12 45 L9 21 L22 31 L32 15 L42 31 L55 21 L52 45 Z" fill={yellow} />
            <circle cx="9" cy="19" r="2.6" fill={red} strokeWidth={fine} />
            <circle cx="32" cy="13" r="3" fill={blue} strokeWidth={fine} />
            <circle cx="55" cy="19" r="2.6" fill={red} strokeWidth={fine} />
            <circle cx="32" cy="36" r="3" fill={red} strokeWidth={fine} />
          </g>
        )}
        {id === 'cl_boot' && (
          <g transform="rotate(-6 32 34)">
            <path d="M21 14 H37 V36 H46 C51 36 53 40 53 45 V50 H19 V14 Z" fill={red} />
            <path d="M19 48 H53" stroke={yellow} strokeWidth="3.5" />
            <path d="M21 20 H37" stroke={cream} strokeWidth="2.4" />
          </g>
        )}
        {id === 'cl_sock' && (
          <g transform="rotate(-10 32 34)">
            <path d="M23 12 H39 V34 L47 41 C51 45 48 52 42 52 L28 49 C23 47 22 42 23 36 Z" fill={blue} />
            <path d="M23 18 H39" stroke={cream} strokeWidth="3.2" />
            <path d="M23 24 H39" stroke={yellow} strokeWidth="2.6" />
          </g>
        )}
        {id === 'cl_coat' && (
          <g>
            <path d="M22 14 L10 24 L15 34 L21 30 V52 H43 V30 L49 34 L54 24 L42 14 L32 21 Z" fill={green} />
            <line x1="32" y1="21" x2="32" y2="52" strokeWidth={fine} />
            <circle cx="36" cy="31" r="1.8" fill={yellow} stroke="none" />
            <circle cx="36" cy="39" r="1.8" fill={yellow} stroke="none" />
            <circle cx="36" cy="47" r="1.8" fill={yellow} stroke="none" />
          </g>
        )}
        {id === 'cl_shirt' && (
          <g>
            <path d="M22 15 Q32 21 42 15 L53 23 L48 33 L42 30 V51 H22 V30 L16 33 L11 23 Z" fill={blue} />
            <path d="M26 32 L32 26 L38 32 L35 39 H29 Z" fill={yellow} strokeWidth={fine} />
          </g>
        )}
        {id === 'cl_dress' && (
          <g>
            <path d="M24 14 Q32 19 40 14 L44 26 L51 52 H13 L20 26 Z" fill={blush} />
            <path d="M20 29 H44" stroke={red} strokeWidth="3" />
            <circle cx="32" cy="29" r="2.6" fill={yellow} strokeWidth={fine} />
          </g>
        )}
        {id === 'cl_scarf' && (
          <g>
            <path d="M13 24 C13 17 22 15 32 15 C42 15 51 17 51 24 C51 30 43 32 32 32 C21 32 13 30 13 24 Z" fill={red} />
            <path d="M35 28 H47 V52 H35 Z" fill={red} />
            <path d="M35 35 H47 M35 43 H47" stroke={yellow} strokeWidth="2.6" />
            <path d="M37 52 V56 M41 52 V56 M45 52 V56" strokeWidth={fine} />
          </g>
        )}
        {id === 'cl_mitten' && (
          <g transform="rotate(-10 32 34)">
            <path d="M22 45 V25 C22 16 28 12 34 12 C41 12 46 17 46 25 V45 Z" fill={purple} />
            <path d="M22 33 C15 33 13 27 17 24 C20 22 23 25 23 29" fill={purple} />
            <rect x="20" y="43" width="28" height="8" rx="3" fill={cream} />
          </g>
        )}
        {id === 'cl_glasses' && (
          <g transform="rotate(-4 32 34)">
            <circle cx="20" cy="35" r="10.5" fill="#e6f5fc" />
            <circle cx="44" cy="35" r="10.5" fill="#e6f5fc" />
            <path d="M30.5 34 Q32 31 33.5 34" fill="none" strokeWidth="2.4" />
            <path d="M9.5 33 L7 25 M54.5 33 L57 25" fill="none" strokeWidth="2.2" />
            <path d="M16 31 Q19 28.5 22 30 M40 31 Q43 28.5 46 30" fill="none" stroke="#fff" strokeWidth="2" />
          </g>
        )}
        {id === 'cl_cap' && (
          <g transform="rotate(-5 32 35)">
            <path d="M13 38 C13 22 21 16 31 16 C41 16 47 22 47 38 Z" fill={orange} />
            <path d="M34 36 C44 35 55 37 56 41 C53 44 42 43 13 40 Z" fill={yellow} />
            <circle cx="30" cy="14.5" r="2.6" fill={red} strokeWidth={fine} />
          </g>
        )}
        {id === 'cl_shorts' && (
          <g>
            <path d="M14 17 H50 L53 48 H36 L32 35 L28 48 H11 Z" fill={blue} />
            <path d="M14 23 H50" stroke={yellow} strokeWidth="2.8" />
          </g>
        )}
        {id === 'cl_bow' && (
          <g transform="rotate(-8 32 32)">
            <path d="M30 32 C18 19 8 22 10 34 C12 45 22 44 30 34 Z" fill={red} />
            <path d="M34 32 C46 19 56 22 54 34 C52 45 42 44 34 34 Z" fill={red} />
            <circle cx="32" cy="33" r="5.5" fill={yellow} />
          </g>
        )}
        {id === 'cl_bag' && (
          <g>
            <path d="M25 18 C25 11 39 11 39 18" fill="none" strokeWidth="2.6" />
            <path d="M15 28 C15 19 22 16 32 16 C42 16 49 19 49 28 V49 C49 52 46 54 43 54 H21 C18 54 15 52 15 49 Z" fill={green} />
            <rect x="21" y="34" width="22" height="14" rx="4" fill={yellow} />
            <path d="M21 39 H43" strokeWidth={fine} />
          </g>
        )}
        {id === 'cl_cape' && (
          <g>
            <path d="M24 15 L12 52 Q32 48 52 52 L40 15 Q32 21 24 15 Z" fill={purple} />
            <path d="M23 16 Q32 22 41 16" fill="none" stroke={yellow} strokeWidth="3.2" />
            <circle cx="32" cy="19.5" r="3" fill={yellow} strokeWidth={fine} />
          </g>
        )}
        {id === 'cl_beanie' && (
          <g transform="rotate(-6 32 36)">
            <circle cx="32" cy="13" r="5.5" fill={cream} />
            <path d="M15 40 C15 24 22 17 32 17 C42 17 49 24 49 40 Z" fill={red} />
            <rect x="13" y="38" width="38" height="11" rx="4.5" fill={yellow} />
            <path d="M21 39 V48 M28 39 V48 M36 39 V48 M43 39 V48" strokeWidth={fine} opacity="0.55" />
          </g>
        )}
      </g>
    </svg>
  );
}
