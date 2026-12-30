import type { ReactNode } from 'react';
import type { ThemeId } from '../types/models';

export type KawaiiCharacterId = 'momo' | 'poko' | 'tama';
export type KawaiiMood = 'guide' | 'curious' | 'idea' | 'happy' | 'calm';
export type KawaiiTone = 'neutral' | 'good' | 'warn' | 'idea';

interface MangaMascotProps {
  character: KawaiiCharacterId;
  mood?: KawaiiMood;
  size?: number;
}

/**
 * 1970s Japanese & Korean Showa math-workbook chibi manga guide characters.
 * Handcrafted ink + risograph spot-color vectors on a 92×92 canvas with lively
 * 3/4 asymmetric poses, head tilts, mood-responsive eyebrows, and storybook props.
 * Always decorative (aria-hidden="true") — screen readers read the speech bubble text.
 */
export function MangaMascot({
  character,
  mood = 'guide',
  size = 76,
}: MangaMascotProps) {
  const ink = 'var(--ink)';
  const out = 2.25;
  const fine = 1.35;
  const cream = '#fffdf5';
  const skin = '#fde3c8';
  const cheek = '#eb7d73';
  const vermilion = '#c93f32';
  const teal = '#227265';
  const mustard = '#e2a528';
  const navy = '#28334a';
  const chestnut = '#bf7b46';
  const calico = '#df6c31';
  const shade = 'rgba(38, 28, 20, 0.13)';
  const sheen = 'rgba(255, 253, 245, 0.58)';

  // Floating 70s manga marks positioned strictly top-left so they stay clear of right-hand props
  const renderMangaMarks = () => {
    if (mood === 'happy') {
      return (
        <g stroke="none">
          <path
            d="M13 8 L14.8 13 L19.8 14.8 L14.8 16.6 L13 21.6 L11.2 16.6 L6.2 14.8 L11.2 13 Z"
            fill={vermilion}
          />
          <path
            d="M23 5 L24 7.8 L26.8 8.8 L24 9.8 L23 12.6 L22 9.8 L19.2 8.8 L22 7.8 Z"
            fill={mustard}
          />
        </g>
      );
    }
    if (mood === 'curious') {
      return (
        <g>
          <path
            d="M9.5 13 C9.5 8.8 17.5 8.8 17.5 13.4 C17.5 16.4 13.5 17 13.5 20.2"
            fill="none"
            stroke={vermilion}
            strokeWidth="2.7"
            strokeLinecap="round"
          />
          <circle cx="13.5" cy="24.2" r="1.8" fill={vermilion} stroke="none" />
        </g>
      );
    }
    if (mood === 'idea') {
      return (
        <g>
          <path
            d="M14.5 9.5 L16.2 14.2 L20.8 15.8 L16.2 17.4 L14.5 22 L12.8 17.4 L8.2 15.8 L12.8 14.2 Z"
            fill={mustard}
            stroke={ink}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 9 L6.2 6.5 M20.5 9 L22.8 6.5 M8 21.5 L5.6 23.2"
            fill="none"
            stroke={vermilion}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      );
    }
    if (mood === 'calm') {
      return (
        <g>
          <circle cx="12" cy="19.5" r="2.8" fill={teal} stroke="none" opacity="0.86" />
          <path
            d="M14.5 19.5 V11.2 L20.2 13"
            fill="none"
            stroke={teal}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    }
    return (
      <path
        d="M13.5 10.5 L14.9 14.2 L18.6 15.5 L14.9 16.8 L13.5 20.5 L12.1 16.8 L8.4 15.5 L12.1 14.2 Z"
        fill={mustard}
        stroke="none"
      />
    );
  };

  // Expressive mood-tuned eyebrows for human warmth
  const renderBrows = (lx: number, rx: number, y: number) => {
    if (mood === 'curious') {
      return (
        <g fill="none" stroke={ink} strokeWidth="1.55" strokeLinecap="round">
          <path d={`M${lx - 3.4} ${y + 0.8} Q${lx} ${y - 0.8} ${lx + 3.2} ${y + 0.4}`} />
          <path d={`M${rx - 3.2} ${y - 1.4} Q${rx} ${y - 3.4} ${rx + 3.5} ${y - 1.0}`} />
        </g>
      );
    }
    if (mood === 'happy' || mood === 'idea') {
      return (
        <g fill="none" stroke={ink} strokeWidth="1.55" strokeLinecap="round">
          <path d={`M${lx - 3.4} ${y - 0.4} Q${lx} ${y - 2.9} ${lx + 3.2} ${y - 0.6}`} />
          <path d={`M${rx - 3.2} ${y - 0.6} Q${rx} ${y - 2.9} ${rx + 3.4} ${y - 0.4}`} />
        </g>
      );
    }
    if (mood === 'calm') {
      return (
        <g fill="none" stroke={ink} strokeWidth="1.4" strokeLinecap="round" opacity="0.8">
          <path d={`M${lx - 3.2} ${y + 0.2} Q${lx} ${y - 0.8} ${lx + 3} ${y + 0.4}`} />
          <path d={`M${rx - 3} ${y + 0.4} Q${rx} ${y - 0.8} ${rx + 3.2} ${y + 0.2}`} />
        </g>
      );
    }
    return (
      <g fill="none" stroke={ink} strokeWidth="1.45" strokeLinecap="round">
        <path d={`M${lx - 3.2} ${y} Q${lx} ${y - 1.8} ${lx + 3} ${y - 0.3}`} />
        <path d={`M${rx - 3} ${y - 0.3} Q${rx} ${y - 1.8} ${rx + 3.2} ${y}`} />
      </g>
    );
  };

  // Classic 70s sparkly manga eyes glancing gently toward the speech bubble
  const renderMangaEyes = (lx: number, rx: number, y: number, eyeScale = 1, lashes = false) => {
    if (mood === 'happy') {
      return (
        <g fill="none" stroke={ink} strokeWidth="2.35" strokeLinecap="round">
          <path d={`M${lx - 4.2} ${y + 1.5} Q${lx} ${y - 4.3} ${lx + 4.2} ${y + 1.5}`} />
          <path d={`M${rx - 4.2} ${y + 1.5} Q${rx} ${y - 4.3} ${rx + 4.2} ${y + 1.5}`} />
        </g>
      );
    }
    if (mood === 'calm') {
      return (
        <g fill="none" stroke={ink} strokeWidth="2.1" strokeLinecap="round">
          <path d={`M${lx - 3.9} ${y - 0.4} Q${lx} ${y + 3.3} ${lx + 3.9} ${y - 0.4}`} />
          <path d={`M${rx - 3.9} ${y - 0.4} Q${rx} ${y + 3.3} ${rx + 3.9} ${y - 0.4}`} />
        </g>
      );
    }
    const rxEye = 3.15 * eyeScale;
    const ryEye = 3.85 * eyeScale;
    const lookX = mood === 'curious' ? 0.35 : 0.75;
    return (
      <g>
        {lashes && (
          <g fill="none" stroke={ink} strokeWidth="1.45" strokeLinecap="round">
            <path d={`M${lx - rxEye - 1.6} ${y - 2.1} L${lx - rxEye + 0.4} ${y - 1.2}`} />
            <path d={`M${rx + rxEye + 1.6} ${y - 2.1} L${rx + rxEye - 0.4} ${y - 1.2}`} />
          </g>
        )}
        <g stroke="none">
          <ellipse cx={lx} cy={y} rx={rxEye} ry={ryEye} fill={ink} />
          <ellipse cx={rx} cy={y} rx={rxEye} ry={ryEye} fill={ink} />
          <circle cx={lx - 0.7 + lookX} cy={y - 1.3} r={1.35 * eyeScale} fill="#ffffff" />
          <circle cx={rx - 0.7 + lookX} cy={y - 1.3} r={1.35 * eyeScale} fill="#ffffff" />
          <circle cx={lx + 1.05} cy={y + 1.45} r={0.72 * eyeScale} fill="#ffffff" />
          <circle cx={rx + 1.05} cy={y + 1.45} r={0.72 * eyeScale} fill="#ffffff" />
        </g>
      </g>
    );
  };

  const renderCheeks = (lx: number, rx: number, y: number) => (
    <g stroke="none">
      <ellipse
        cx={lx}
        cy={y}
        rx="4.3"
        ry="2.2"
        fill={cheek}
        opacity={mood === 'happy' ? '0.68' : '0.52'}
      />
      <ellipse
        cx={rx}
        cy={y}
        rx="4.3"
        ry="2.2"
        fill={cheek}
        opacity={mood === 'happy' ? '0.68' : '0.52'}
      />
    </g>
  );

  const ground = <ellipse cx="45" cy="84.5" rx="24" ry="3.8" fill={ink} opacity="0.12" />;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 92 92"
      aria-hidden="true"
      className="kawaii-mascot-svg"
    >
      {ground}

      {/* ================================================================
          MOMO — 1970s Showa Workbook Tutor (lively 3/4 stance, flipped bob,
          tiny red math workbook + yellow wooden pencil)
         ================================================================ */}
      {character === 'momo' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {/* Lively stepped legs & red Showa Mary-Jane shoes */}
          <path d="M38 72 L36.5 81 M52 72 L54.5 80.5" strokeWidth="4.6" stroke={skin} />
          <path d="M38 72 L36.5 81 M52 72 L54.5 80.5" strokeWidth="2" stroke={ink} fill="none" />
          <ellipse cx="35" cy="82" rx="5.6" ry="3.1" transform="rotate(-6 35 82)" fill={vermilion} />
          <ellipse cx="55.5" cy="81.5" rx="5.6" ry="3.1" transform="rotate(9 55.5 81.5)" fill={vermilion} />

          {/* Flowing pleated teal school jumper dress with warm fold lines */}
          <path
            d="M34 52 C31 59 27 68 26 74 C36 77 54 77 62 73 C60 66 57 58 54 52 Z"
            fill={teal}
          />
          <path
            d="M52 54 C55 61 57 68 59 73 C56 74 52 75 49 75 C51 68 51 60 52 54 Z"
            fill={shade}
            stroke="none"
          />
          <path d="M37 64 L35.5 74 M47 64 L48 74.5" fill="none" strokeWidth={fine} opacity="0.5" />

          {/* Crisp white Peter-Pan collar + fluttering red neckerchief */}
          <path
            d="M35 51.5 C36 59 42 60 44.5 55.5 C47 60 53 59 54 51.5 Z"
            fill={cream}
          />
          <path d="M44.5 56 L40 64 L44.5 62 L49.5 64.5 Z" fill={vermilion} />
          <circle cx="44.5" cy="56" r="2.4" fill={vermilion} />

          {/* Left arm — cheering up when happy, or cradling a tiny red math workbook */}
          {mood === 'happy' ? (
            <>
              <path d="M33 56 C24 52 19 45 22 40" fill="none" stroke={teal} strokeWidth="6.6" />
              <path d="M33 56 C24 52 19 45 22 40" fill="none" stroke={ink} strokeWidth={out} />
              <circle cx="21.5" cy="39.5" r="3.6" fill={skin} />
            </>
          ) : (
            <>
              {/* Little red-bound math workbook tucked under left arm */}
              <g transform="rotate(-14 27 65)">
                <rect x="19" y="57" width="14" height="15.5" rx="2.2" fill={vermilion} />
                <path d="M22 57.5 V72" stroke={cream} strokeWidth="1.5" opacity="0.8" />
                <rect x="24" y="61" width="6.5" height="4.5" rx="1" fill={cream} strokeWidth="1.1" />
              </g>
              <path d="M33 56 C27 59 26 65 30 67" fill="none" stroke={teal} strokeWidth="6.4" />
              <path d="M33 56 C27 59 26 65 30 67" fill="none" stroke={ink} strokeWidth={out} />
              <circle cx="30.5" cy="67" r="3.3" fill={skin} />
            </>
          )}

          {/* Right arm + jaunty yellow hexagonal wooden math pencil */}
          <path
            d={mood === 'calm' ? 'M55 56 C60 61 58 67 52 67' : 'M55 56 C63 53 69 47 70 42'}
            fill="none"
            stroke={teal}
            strokeWidth="6.6"
          />
          <path
            d={mood === 'calm' ? 'M55 56 C60 61 58 67 52 67' : 'M55 56 C63 53 69 47 70 42'}
            fill="none"
            stroke={ink}
            strokeWidth={out}
          />
          {mood !== 'calm' && (
            <g transform="translate(71.5 39.5) rotate(25)">
              <rect x="-2.5" y="-17.5" width="5" height="20.5" rx="1.1" fill={mustard} />
              <line x1="-0.8" y1="-16.5" x2="-0.8" y2="2" stroke={sheen} strokeWidth="1.1" />
              <polygon points="-2.5,-17.5 2.5,-17.5 0,-24" fill={cream} />
              <polygon points="-1,-21.4 1,-21.4 0,-24" fill={ink} stroke="none" />
              <rect x="-2.5" y="2.5" width="5" height="3.4" rx="0.9" fill={cheek} />
            </g>
          )}
          <circle
            cx={mood === 'calm' ? 51.5 : 70.5}
            cy={mood === 'calm' ? 67 : 42}
            r="3.5"
            fill={skin}
          />

          {/* Gently tilted head group for lively human expression */}
          <g transform="rotate(-4.5 45 36)">
            {/* Flipped-out 1970s bob hair silhouette */}
            <path
              d="M21 43 C19 22 29 10.5 45 10.5 C61 10.5 71 22 70 43 C70.5 49 67.5 53 61 52.5 C59 51 58 49 58 48 L31 48 C30 51 26 53 21.5 51 C19.5 49.5 20.5 46 21 43 Z"
              fill={navy}
            />
            {/* Soft ears */}
            <circle cx="26" cy="37.5" r="3.6" fill={skin} />
            <circle cx="64.5" cy="37.5" r="3.6" fill={skin} />
            {/* Organic soft-cheeked face contour */}
            <path
              d="M27 34 C27 22 34.5 17 45.5 17 C56.5 17 63.5 22 63.5 34 C64 44.5 57 52.5 45.5 52.5 C34 52.5 26.5 44.5 27 34 Z"
              fill={skin}
            />
            {/* Feathered Showa bangs + curved side locks + glossy manga sheen */}
            <path
              d="M25.5 33 C26.5 18 35 11.5 45.5 11.5 C56 11.5 64 18 65 33 C62 31 59 30 56 32 L54 25.5 L50.5 31 C46.5 29.5 42.5 29.5 38.5 31 L36.5 26 L33.5 31.5 C30 30 27.5 31 25.5 33 Z"
              fill={navy}
            />
            <path
              d="M35 16.5 Q45.5 13.5 55.5 16.8"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.2"
              opacity="0.48"
            />
            {/* Jaunty red ribbon hairclip on left bangs */}
            <g transform="translate(29 22.5) rotate(-18)">
              <path d="M0 0 C-3 -3.5 -6.5 -4 -7 -0.5 C-7 3 -3 3 0 0 Z" fill={vermilion} />
              <path d="M0 0 C3 -3.5 6.5 -4 7 -0.5 C7 3 3 3 0 0 Z" fill={vermilion} />
              <circle cx="0" cy="0" r="2.1" fill={mustard} />
            </g>

            {renderBrows(38, 53.5, 31.8)}
            {renderMangaEyes(38, 53.5, 37.8, 1, true)}
            {renderCheeks(32, 59, 42.5)}

            {/* Expressive mouth */}
            {mood === 'happy' && (
              <path d="M41.5 44.2 Q45.8 49.5 50 44.2 Z" fill={vermilion} />
            )}
            {mood === 'curious' && (
              <ellipse cx="45.8" cy="45.6" rx="2.1" ry="2.4" fill={vermilion} />
            )}
            {mood === 'idea' && (
              <path d="M42 44.5 Q45.8 49 49.5 44.5 Z" fill={vermilion} />
            )}
            {mood === 'guide' && (
              <path d="M42 44.8 Q45.8 48.2 49.5 44.8" fill="none" strokeWidth="1.9" />
            )}
            {mood === 'calm' && (
              <path d="M42.8 45.2 Q45.8 47.4 48.8 45.2" fill="none" strokeWidth="1.8" />
            )}
          </g>
        </g>
      )}

      {/* ================================================================
          POKO — 1970s Showa Workbook Bear Scholar (tilted yellow student cap,
          round scholar glasses, vest + bow tie, wooden chalk pointer)
         ================================================================ */}
      {character === 'poko' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {/* Lively stepped bear feet */}
          <ellipse cx="35.5" cy="81" rx="6.2" ry="3.4" transform="rotate(-6 35.5 81)" fill="#9c6134" />
          <ellipse cx="54.5" cy="80.5" rx="6.2" ry="3.4" transform="rotate(8 54.5 80.5)" fill="#9c6134" />

          {/* Plump pear-shaped bear body with subtle shading */}
          <path
            d="M28 63 C28 52 35 47 45 47 C55 47 62 52 62 63 C62 74 55 79.5 45 79.5 C35 79.5 28 74 28 63 Z"
            fill={chestnut}
          />
          <path
            d="M55 51 C60 56 61 65 58 74 C55 77 51 78.5 47 79 C54 73 57 62 55 51 Z"
            fill={shade}
            stroke="none"
          />
          {/* Cozy teal cardigan trim & cream belly patch */}
          <ellipse cx="45" cy="65.5" rx="10.2" ry="11" fill="#f8ecd4" stroke="none" />
          <path
            d="M35 51 C33 58 33 67 35 75 M55 51 C57 58 57 67 55 75"
            fill="none"
            stroke={teal}
            strokeWidth="3.6"
          />
          <path d="M35 51 C33 58 33 67 35 75 M55 51 C57 58 57 67 55 75" fill="none" strokeWidth={fine} />

          {/* Cheerful red scholar bow tie */}
          <path d="M45 50.5 L37.5 46.8 C36.5 49 36.5 52 37.5 54.2 Z" fill={vermilion} />
          <path d="M45 50.5 L52.5 46.8 C53.5 49 53.5 52 52.5 54.2 Z" fill={vermilion} />
          <circle cx="45" cy="50.5" r="2.5" fill={mustard} />

          {/* Left paw */}
          <path
            d={mood === 'happy' ? 'M29 59 C21 54 20 46 25 43.5' : 'M29 59 C23 63 25 70 31 68'}
            fill={chestnut}
          />
          {/* Right paw + slim wooden chalk pointer with red tip */}
          <path
            d={mood === 'calm' ? 'M60 59 C65 63 63 70 57 68' : 'M60 59 C67 55 72 49 69 44'}
            fill={chestnut}
          />
          {mood !== 'calm' && (
            <>
              <path d="M68 45.5 L83 29" stroke={mustard} strokeWidth="3.4" />
              <path d="M68 45.5 L83 29" stroke={ink} strokeWidth="1.2" opacity="0.4" />
              <circle cx="83.5" cy="28.5" r="2.5" fill={vermilion} stroke={ink} strokeWidth="1.5" />
            </>
          )}

          {/* Expressively tilted bear scholar head */}
          <g transform="rotate(4 45 36)">
            {/* Round warm bear ears */}
            <circle cx="27.5" cy="23.5" r="6.4" fill={chestnut} />
            <circle cx="27.5" cy="23.5" r="3.1" fill="#f8ecd4" stroke="none" />
            <circle cx="62.5" cy="23.5" r="6.4" fill={chestnut} />
            <circle cx="62.5" cy="23.5" r="3.1" fill="#f8ecd4" stroke="none" />

            {/* Soft rounded-cheek bear head */}
            <path
              d="M25.5 36.5 C25.5 25 33.5 19.5 45 19.5 C56.5 19.5 64.5 25 64.5 36.5 C64.5 46.5 56.5 52 45 52 C33.5 52 25.5 46.5 25.5 36.5 Z"
              fill={chestnut}
            />

            {/* Jaunty tilted 1970s yellow Showa student cap */}
            <g transform="rotate(-7 45 22)">
              <path d="M29 24.5 C31 11.5 59 11.5 61 24.5 Z" fill={mustard} />
              <path d="M35 16 Q45 13 54 16" fill="none" stroke={sheen} strokeWidth="2.1" />
              <path d="M26 24.5 Q46 20 68 25.2 Q59 29 45 27.5 Q32 27.5 26 24.5 Z" fill="#c98d1a" />
              <circle cx="45" cy="18.8" r="2.4" fill={cream} strokeWidth="1.2" />
            </g>

            {/* Plump cream muzzle */}
            <ellipse cx="45" cy="43" rx="8.8" ry="6.4" fill="#f8ecd4" stroke="none" />

            {renderBrows(37.5, 52.5, 29.8)}
            {renderMangaEyes(37.5, 52.5, 36.2, 0.92)}

            {/* Round scholar glasses with soft white lens glints */}
            <g fill="none" stroke={ink} strokeWidth="1.6">
              <circle cx="37.5" cy="36.2" r="5.8" />
              <circle cx="52.5" cy="36.2" r="5.8" />
              <path d="M43.3 36.2 H46.7" />
              <path d="M34.2 33.4 Q36 32 37.8 32.5 M49.2 33.4 Q51 32 52.8 32.5" stroke="#ffffff" strokeWidth="1.2" opacity="0.7" />
            </g>

            {renderCheeks(30, 60, 42)}

            {/* Shiny button nose & warm smile */}
            <ellipse cx="45" cy="40.6" rx="2.9" ry="2.0" fill={ink} stroke="none" />
            <circle cx="44" cy="40" r="0.7" fill="#ffffff" opacity="0.6" stroke="none" />
            {mood === 'happy' ? (
              <path d="M41.2 43.5 Q45 48.2 48.8 43.5 Z" fill={vermilion} />
            ) : mood === 'curious' ? (
              <circle cx="45" cy="45" r="2" fill={vermilion} />
            ) : (
              <path d="M41.8 44 Q45 46.6 48.2 44" fill="none" strokeWidth="1.75" />
            )}
          </g>
        </g>
      )}

      {/* ================================================================
          TAMA — 1970s Showa Lucky Calico Kitten Buddy (organic sweeping tail,
          tilted head, crimson collar + golden bell, waving beckoning paw)
         ================================================================ */}
      {character === 'tama' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {/* Sweeping organic calico tail curling up on left */}
          <path
            d="M30 71 C16 72 10 61 15 52 C18 46 25 48 23.5 54.5 C22 59.5 26 63.5 32 63.5"
            fill={cream}
          />
          <path
            d="M15 52 C17 48.5 21 47.5 23.2 49.5 C24 51 23.5 53 22 54.5 C19.5 53.5 17 53 15 52 Z"
            fill={calico}
            stroke="none"
          />

          {/* Cozy seated kitty paws */}
          <ellipse cx="36" cy="80.5" rx="5.8" ry="3.2" fill={cream} />
          <ellipse cx="53.5" cy="80.5" rx="5.8" ry="3.2" fill={cream} />

          {/* Plump pear-shaped lucky-cat body */}
          <path
            d="M30 64 C30 53 36 48 45 48 C54 48 60 53 60 64 C60 74.5 54 79.5 45 79.5 C36 79.5 30 74.5 30 64 Z"
            fill={cream}
          />
          {/* Hand-painted calico hip patch & soft shadow */}
          <path
            d="M30.5 60 C35.5 57 39.5 62 36.5 70 C32.5 69.5 30 65 30.5 60 Z"
            fill={calico}
            stroke="none"
          />
          <path
            d="M34 57 C36 55 38 56 38 58.5 C36.5 60 34 59 34 57 Z"
            fill={navy}
            opacity="0.78"
            stroke="none"
          />
          <path
            d="M30 64 C30 53 36 48 45 48 C54 48 60 53 60 64 C60 74.5 54 79.5 45 79.5 C36 79.5 30 74.5 30 64 Z"
            fill="none"
          />

          {/* Tucked left paw */}
          <ellipse cx="35.5" cy="65.5" rx="4.5" ry="3.8" fill={cream} />
          <path d="M34 65.5 V67.5 M36.8 65.5 V67.5" strokeWidth={fine} opacity="0.55" />

          {/* Right paw waving cheerily (classic Maneki-neko beckon) */}
          <path
            d={
              mood === 'calm'
                ? 'M56 63 C60.5 65 59.5 70 54 69.5'
                : 'M57 59 C67 56 73 46 69 39.5 C66 35 60.5 38 60.5 43.5 C60.5 49 57.5 52.5 55 54'
            }
            fill={cream}
          />
          {mood !== 'calm' && (
            <ellipse cx="65" cy="42.5" rx="2.1" ry="1.6" fill={cheek} opacity="0.5" stroke="none" />
          )}

          {/* Crimson braided collar + gleaming golden suzu bell */}
          <path d="M33 51.5 Q45 56.5 57 51.5" fill="none" stroke={vermilion} strokeWidth="5" />
          <path d="M33 51.5 Q45 56.5 57 51.5" fill="none" stroke={ink} strokeWidth="1.5" />
          <circle cx="45" cy="56.2" r="4.5" fill={mustard} />
          <circle cx="43.6" cy="54.7" r="1.2" fill={cream} stroke="none" />
          <path d="M42.8 57.6 H47.2" strokeWidth="1.25" />
          <circle cx="45" cy="57.6" r="1.15" fill={ink} stroke="none" />

          {/* Playfully tilted kitten head */}
          <g transform="rotate(-5 45 36)">
            {/* Curved organic kitty ears (left cream, right calico) */}
            <path d="M28 29 C25 20 24 12 27 11.5 C32 13 37 17 40 22 Z" fill={cream} />
            <path d="M28.5 25 C27 20 27 15.5 28.5 15 C31.5 16.5 34.5 19.5 36 22 Z" fill={cheek} opacity="0.5" stroke="none" />
            <path d="M62 29 C65 20 66 12 63 11.5 C58 13 53 17 50 22 Z" fill={calico} />
            <path d="M61.5 25 C63 20 63 15.5 61.5 15 C58.5 16.5 55.5 19.5 54 22 Z" fill={cheek} opacity="0.45" stroke="none" />

            {/* Soft rounded kitten head */}
            <path
              d="M25.5 36.5 C25.5 25.5 33.5 20 45 20 C56.5 20 64.5 25.5 64.5 36.5 C64.5 46.5 56.5 51.5 45 51.5 C33.5 51.5 25.5 46.5 25.5 36.5 Z"
              fill={cream}
            />
            {/* Organic calico forehead & temple patch */}
            <path
              d="M47 20.5 C56 21 63 26.5 63.5 33 C57 32 50 28.5 47 20.5 Z"
              fill={calico}
              stroke="none"
            />
            <path
              d="M55 24 C58.5 25 61 27.5 62 30 C58.5 29.5 56 27.5 55 24 Z"
              fill={navy}
              opacity="0.72"
              stroke="none"
            />
            {/* Crisp re-stroke around head */}
            <path
              d="M25.5 36.5 C25.5 25.5 33.5 20 45 20 C56.5 20 64.5 25.5 64.5 36.5 C64.5 46.5 56.5 51.5 45 51.5 C33.5 51.5 25.5 46.5 25.5 36.5 Z"
              fill="none"
            />

            {/* Gently sweeping whiskers */}
            <g fill="none" stroke={ink} strokeWidth={fine}>
              <path d="M21 37 Q24.5 36.5 28 37.5 M21.5 41.8 Q25 41 28.5 41.2" />
              <path d="M62 37.5 Q65.5 36.5 69 37 M61.5 41.2 Q65 41 68.5 41.8" />
            </g>

            {renderBrows(37.5, 52.5, 30.2)}
            {renderMangaEyes(37.5, 52.5, 36.2, 1, true)}
            {renderCheeks(31, 59, 41.2)}

            {/* Tiny pink triangle nose & classic :3 kitty mouth */}
            <polygon points="43.2,40 46.8,40 45,42.3" fill={cheek} stroke="none" />
            {mood === 'happy' ? (
              <path d="M40.8 43.2 Q45 48.5 49.2 43.2 Z" fill={vermilion} />
            ) : mood === 'curious' ? (
              <circle cx="45" cy="45" r="2" fill={vermilion} />
            ) : (
              <path
                d="M40.2 43.5 Q42.6 46 45 43.2 Q47.4 46 49.8 43.5"
                fill="none"
                strokeWidth="1.8"
              />
            )}
          </g>
        </g>
      )}

      {renderMangaMarks()}
    </svg>
  );
}

interface KawaiiGuideBubbleProps {
  theme: ThemeId;
  character?: KawaiiCharacterId;
  mood?: KawaiiMood;
  tone?: KawaiiTone;
  message: string;
  subtext?: string;
  compact?: boolean;
  align?: 'center' | 'start';
  live?: 'polite' | 'off';
  action?: ReactNode;
}

/**
 * 1970s Kawaii Workbook Manga Guide + Comic Speech Bubble.
 * Renders ONLY when theme === 'kawaii70s' so Montessori and Bauhaus stay clean.
 */
export function KawaiiGuideBubble({
  theme,
  character = 'momo',
  mood = 'guide',
  tone = 'neutral',
  message,
  subtext,
  compact = false,
  align = 'center',
  live = 'off',
  action,
}: KawaiiGuideBubbleProps) {
  if (theme !== 'kawaii70s') return null;

  const mascotSize = compact ? 76 : 94;

  return (
    <div
      className={`kawaii-guide-row ${compact ? 'compact' : ''} ${align === 'start' ? 'align-start' : ''}`}
    >
      <div className="kawaii-mascot-wrap" key={`${character}-${mood}`}>
        <MangaMascot character={character} mood={mood} size={mascotSize} />
      </div>

      <div
        className={`kawaii-bubble tone-${tone} ${compact ? 'compact' : ''}`}
        role={live === 'polite' ? 'status' : undefined}
        aria-live={live === 'polite' ? 'polite' : undefined}
      >
        {/* Seamless outlined comic speech-bubble pointer tail */}
        <svg
          className="kawaii-bubble-tail"
          width="16"
          height="26"
          viewBox="0 0 14 22"
          aria-hidden="true"
        >
          <path d="M14 3 L2 11.5 L14 19 Z" fill="var(--bubble-bg)" />
          <path
            d="M13 3.5 L2.2 11.5 L13 18.5"
            fill="none"
            stroke="var(--bubble-border)"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <div className="kawaii-bubble-body">
          <div className="kawaii-bubble-copy" key={message}>
            <p className="kawaii-bubble-text">{message}</p>
            {subtext ? <p className="kawaii-bubble-sub">{subtext}</p> : null}
          </div>
          {action ? <div className="kawaii-bubble-action">{action}</div> : null}
        </div>
      </div>
    </div>
  );
}
