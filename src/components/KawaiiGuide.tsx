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
 * Pure vector ink + risograph spot-color fills designed on an 88×88 canvas.
 * Always decorative (aria-hidden="true") — screen readers read the speech bubble text.
 */
export function MangaMascot({
  character,
  mood = 'guide',
  size = 76,
}: MangaMascotProps) {
  const ink = 'var(--ink)';
  const sw = 2.05;
  const cream = '#fffdf5';
  const skin = '#fde3c8';
  const cheek = '#eb7d73';
  const vermilion = '#c93f32';
  const teal = '#227265';
  const mustard = '#e2a528';
  const navy = '#28334a';
  const chestnut = '#bf7b46';
  const calico = '#df6c31';

  const renderMangaMarks = () => {
    if (mood === 'happy') {
      return (
        <g stroke="none">
          {/* Twin 70s manga 4-point sparkles cleanly clear of hands/pencils */}
          <path
            d="M14 9 L15.8 14 L20.8 15.8 L15.8 17.6 L14 22.6 L12.2 17.6 L7.2 15.8 L12.2 14 Z"
            fill={vermilion}
          />
          <path
            d="M72 6 L73.3 9.5 L76.8 10.8 L73.3 12.1 L72 15.6 L70.7 12.1 L67.2 10.8 L70.7 9.5 Z"
            fill={mustard}
          />
        </g>
      );
    }
    if (mood === 'curious') {
      return (
        <g>
          {/* Vintage workbook hand-lettered ? mark on top-left clear of right-hand pencil/pointer */}
          <path
            d="M10.5 13 C10.5 9.2 17.8 9.2 17.8 13.4 C17.8 16.2 14.1 16.8 14.1 19.8"
            fill="none"
            stroke={vermilion}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="14.1" cy="23.8" r="1.75" fill={vermilion} stroke="none" />
        </g>
      );
    }
    if (mood === 'idea') {
      return (
        <g>
          {/* Classic manga idea spark burst on top-left clear of right-hand pencil/pointer */}
          <path
            d="M15 10 L16.6 14.4 L21 16 L16.6 17.6 L15 22 L13.4 17.6 L9 16 L13.4 14.4 Z"
            fill={mustard}
            stroke={ink}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M9 9.5 L6.8 7 M21 9.5 L23 7 M8.5 21.5 L6.2 23"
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
          {/* Gentle soothing musical / breath puff on top-left */}
          <circle cx="12.5" cy="19" r="2.7" fill={teal} stroke="none" opacity="0.82" />
          <path
            d="M15 19 V11.2 L20.2 12.8"
            fill="none"
            stroke={teal}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    }
    // Default 'guide' sparkle on top-left
    return (
      <path
        d="M14 11 L15.3 14.5 L18.8 15.8 L15.3 17.1 L14 20.6 L12.7 17.1 L9.2 15.8 L12.7 14.5 Z"
        fill={mustard}
        stroke="none"
      />
    );
  };

  const renderMangaEyes = (lx: number, rx: number, y: number, eyeScale = 1) => {
    if (mood === 'happy') {
      return (
        <g fill="none" stroke={ink} strokeWidth="2.3" strokeLinecap="round">
          <path d={`M${lx - 4} ${y + 1.5} Q${lx} ${y - 4.2} ${lx + 4} ${y + 1.5}`} />
          <path d={`M${rx - 4} ${y + 1.5} Q${rx} ${y - 4.2} ${rx + 4} ${y + 1.5}`} />
        </g>
      );
    }
    if (mood === 'calm') {
      return (
        <g fill="none" stroke={ink} strokeWidth="2.1" strokeLinecap="round">
          <path d={`M${lx - 3.8} ${y - 0.5} Q${lx} ${y + 3.2} ${lx + 3.8} ${y - 0.5}`} />
          <path d={`M${rx - 3.8} ${y - 0.5} Q${rx} ${y + 3.2} ${rx + 3.8} ${y - 0.5}`} />
        </g>
      );
    }
    // Classic 70s sparkly manga eyes with double white catchlights
    const rxEye = 3.1 * eyeScale;
    const ryEye = 3.8 * eyeScale;
    const dx = mood === 'guide' ? 0.6 : 0;
    return (
      <g stroke="none">
        <ellipse cx={lx} cy={y} rx={rxEye} ry={ryEye} fill={ink} />
        <ellipse cx={rx} cy={y} rx={rxEye} ry={ryEye} fill={ink} />
        <circle cx={lx - 0.8 + dx} cy={y - 1.3} r={1.35 * eyeScale} fill="#ffffff" />
        <circle cx={rx - 0.8 + dx} cy={y - 1.3} r={1.35 * eyeScale} fill="#ffffff" />
        <circle cx={lx + 1.0} cy={y + 1.4} r={0.7 * eyeScale} fill="#ffffff" />
        <circle cx={rx + 1.0} cy={y + 1.4} r={0.7 * eyeScale} fill="#ffffff" />
      </g>
    );
  };

  const renderCheeks = (lx: number, rx: number, y: number) => (
    <g stroke="none">
      <ellipse
        cx={lx}
        cy={y}
        rx="4.2"
        ry="2.2"
        fill={cheek}
        opacity={mood === 'happy' ? '0.68' : '0.52'}
      />
      <ellipse
        cx={rx}
        cy={y}
        rx="4.2"
        ry="2.2"
        fill={cheek}
        opacity={mood === 'happy' ? '0.68' : '0.52'}
      />
    </g>
  );

  const ground = <ellipse cx="43" cy="81.5" rx="23" ry="3.8" fill={ink} opacity="0.12" />;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 88 88"
      aria-hidden="true"
      className="kawaii-mascot-svg"
    >
      {ground}

      {/* ================================================================
          MOMO — 1970s Showa Schoolgirl Workbook Tutor (bob cut + pencil)
         ================================================================ */}
      {character === 'momo' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          {/* Bob haircut back silhouette */}
          <path
            d="M19 42 C18 21 28 11 44 11 C60 11 70 21 69 42 C69 49 64 52 59 50 L29 50 C24 52 19 49 19 42 Z"
            fill={navy}
          />
          {/* Little legs & red Showa shoes */}
          <path d="M36 70 V78 M50 70 V78" strokeWidth="4.2" stroke={skin} />
          <path d="M36 71 V78 M50 71 V78" strokeWidth="1.9" stroke={ink} fill="none" />
          <ellipse cx="35.5" cy="79" rx="5.2" ry="3" fill={vermilion} />
          <ellipse cx="50.5" cy="79" rx="5.2" ry="3" fill={vermilion} />

          {/* Teal school smock dress */}
          <path
            d="M32 51 L26 72 C33 74.5 53 74.5 60 72 L54 51 Z"
            fill={teal}
          />
          {/* Crisp white Peter-Pan / sailor collar */}
          <path
            d="M34 51 C35 58 41 59 43 55 C45 59 51 58 52 51 Z"
            fill={cream}
          />
          {/* Vermilion neckerchief knot */}
          <polygon points="43,55 39,62 43,60.5 47,62" fill={vermilion} />
          <circle cx="43" cy="55.5" r="2.2" fill={vermilion} />

          {/* Left arm */}
          {mood === 'happy' ? (
            <path d="M31 55 C23 51 20 45 23 41" fill="none" stroke={teal} strokeWidth="6.4" />
          ) : (
            <path d="M31 55 C25 58 24 63 27 65" fill="none" stroke={teal} strokeWidth="6.4" />
          )}
          {mood === 'happy' ? (
            <>
              <path d="M31 55 C23 51 20 45 23 41" fill="none" stroke={ink} strokeWidth={sw} />
              <circle cx="22.5" cy="40.5" r="3.4" fill={skin} />
            </>
          ) : (
            <>
              <path d="M31 55 C25 58 24 63 27 65" fill="none" stroke={ink} strokeWidth={sw} />
              <circle cx="27.5" cy="65.2" r="3.2" fill={skin} />
            </>
          )}

          {/* Right arm + yellow wooden math pencil pointing toward bubble */}
          <path
            d={mood === 'calm' ? 'M55 55 C60 59 59 64 55 65' : 'M55 55 C62 52 66 47 67 43'}
            fill="none"
            stroke={teal}
            strokeWidth="6.4"
          />
          <path
            d={mood === 'calm' ? 'M55 55 C60 59 59 64 55 65' : 'M55 55 C62 52 66 47 67 43'}
            fill="none"
            stroke={ink}
            strokeWidth={sw}
          />
          {mood !== 'calm' && (
            <g transform="translate(68 41) rotate(24)">
              {/* Classic yellow hexagon pencil */}
              <rect x="-2.4" y="-17" width="4.8" height="20" rx="1" fill={mustard} />
              <polygon points="-2.4,-17 2.4,-17 0,-23" fill={cream} />
              <polygon points="-0.9,-20.6 0.9,-20.6 0,-23" fill={ink} stroke="none" />
              <rect x="-2.4" y="2.5" width="4.8" height="3.2" rx="0.8" fill={cheek} />
            </g>
          )}
          <circle
            cx={mood === 'calm' ? 54.5 : 67.5}
            cy={mood === 'calm' ? 65.2 : 43}
            r="3.4"
            fill={skin}
          />

          {/* Little ears */}
          <circle cx="24.5" cy="36.5" r="3.6" fill={skin} />
          <circle cx="63.5" cy="36.5" r="3.6" fill={skin} />

          {/* Round cute face */}
          <ellipse cx="44" cy="36" rx="18.5" ry="16" fill={skin} />

          {/* Blunt 70s bangs + glossy manga highlight */}
          <path
            d="M25 32 C26 18 34 12 44 12 C54 12 62 18 63 32 C59 29 55 29 52 31 L50 26 L47 30.5 C43 29.5 39 29.5 35 30.5 L33 26.5 L31 30.5 C28 29.5 26 30.5 25 32 Z"
            fill={navy}
          />
          <path
            d="M34 17 Q44 14 54 17"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.1"
            opacity="0.45"
          />

          {/* Cute red ribbon hairclip on left bangs */}
          <g transform="translate(27 23) rotate(-18)">
            <polygon points="0,0 -5.5,-3.6 -5.5,3.6" fill={vermilion} />
            <polygon points="0,0 5.5,-3.6 5.5,3.6" fill={vermilion} />
            <circle cx="0" cy="0" r="2" fill={mustard} />
          </g>

          {/* Eyes, cheeks, and expressive mouth */}
          {renderMangaEyes(36.5, 51.5, 36.8, 1)}
          {renderCheeks(31, 57, 41.5)}

          {mood === 'happy' && (
            <path d="M40 43.2 Q44 48.2 48 43.2 Z" fill={vermilion} />
          )}
          {mood === 'curious' && (
            <circle cx="44" cy="44.5" r="2.1" fill={vermilion} />
          )}
          {mood === 'idea' && (
            <path d="M40.5 43.5 Q44 47.6 47.5 43.5 Z" fill={vermilion} />
          )}
          {mood === 'guide' && (
            <path d="M40.5 43.8 Q44 47 47.5 43.8" fill="none" strokeWidth="1.9" />
          )}
          {mood === 'calm' && (
            <path d="M41.2 44.2 Q44 46.2 46.8 44.2" fill="none" strokeWidth="1.8" />
          )}
        </g>
      )}

      {/* ================================================================
          POKO — 1970s Showa Workbook Bear Scholar (yellow cap + glasses)
         ================================================================ */}
      {character === 'poko' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          {/* Feet */}
          <ellipse cx="34" cy="78" rx="6" ry="3.4" fill="#9c6134" />
          <ellipse cx="52" cy="78" rx="6" ry="3.4" fill="#9c6134" />

          {/* Chubby standing bear body */}
          <ellipse cx="43" cy="61" rx="16" ry="15.5" fill={chestnut} />
          <ellipse cx="43" cy="63" rx="10" ry="10.5" fill="#f8ecd4" stroke="none" />

          {/* Cute red workbook bowtie / scarf */}
          <polygon points="43,49 36,45.5 36,52.5" fill={vermilion} />
          <polygon points="43,49 50,45.5 50,52.5" fill={vermilion} />
          <circle cx="43" cy="49" r="2.4" fill={mustard} />

          {/* Left paw */}
          <path
            d={mood === 'happy' ? 'M28 57 C21 52 20 45 25 43' : 'M28 57 C23 61 24 67 29 66'}
            fill={chestnut}
          />
          {/* Right paw + slim chalk pointer toward bubble */}
          <path
            d={mood === 'calm' ? 'M58 57 C63 61 62 67 57 66' : 'M58 57 C65 54 69 48 67 44'}
            fill={chestnut}
          />
          {mood !== 'calm' && (
            <path
              d="M66 45 L79 30"
              stroke={mustard}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          )}
          {mood !== 'calm' && (
            <circle cx="79.5" cy="29.5" r="2.2" fill={vermilion} stroke={ink} strokeWidth="1.4" />
          )}

          {/* Round bear ears */}
          <circle cx="26" cy="23" r="6.2" fill={chestnut} />
          <circle cx="26" cy="23" r="3" fill="#f8ecd4" stroke="none" />
          <circle cx="60" cy="23" r="6.2" fill={chestnut} />
          <circle cx="60" cy="23" r="3" fill="#f8ecd4" stroke="none" />

          {/* Head */}
          <ellipse cx="43" cy="35.5" rx="18.5" ry="15.5" fill={chestnut} />

          {/* Iconic 1970s yellow Showa schoolboy cap */}
          <path
            d="M27 24 C29 12 57 12 59 24 Z"
            fill={mustard}
          />
          <path
            d="M25 24 Q44 20 65 24.5 Q57 28 44 27 Q31 27 25 24 Z"
            fill="#c98d1a"
          />
          <circle cx="43" cy="18.5" r="2.3" fill={cream} stroke="none" />

          {/* Cream muzzle */}
          <ellipse cx="43" cy="41.5" rx="8.5" ry="6.2" fill="#f8ecd4" stroke="none" />

          {/* Eyes */}
          {renderMangaEyes(35.5, 50.5, 35, 0.92)}

          {/* Tiny round scholar glasses */}
          <g fill="none" stroke={ink} strokeWidth="1.55">
            <circle cx="35.5" cy="35" r="5.6" />
            <circle cx="50.5" cy="35" r="5.6" />
            <path d="M41.1 35 H44.9" />
          </g>

          {renderCheeks(28.5, 57.5, 40.5)}

          {/* Button bear nose & mouth */}
          <ellipse cx="43" cy="39.4" rx="2.7" ry="1.9" fill={ink} stroke="none" />
          {mood === 'happy' ? (
            <path d="M39.5 42.2 Q43 46.8 46.5 42.2 Z" fill={vermilion} />
          ) : mood === 'curious' ? (
            <circle cx="43" cy="43.5" r="2" fill={vermilion} />
          ) : (
            <path d="M40 42.8 Q43 45.2 46 42.8" fill="none" strokeWidth="1.7" />
          )}
        </g>
      )}

      {/* ================================================================
          TAMA — 1970s Showa Lucky Calico Kitten Buddy (red bell collar)
         ================================================================ */}
      {character === 'tama' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          {/* Curled calico tail */}
          <path
            d="M28 69 C15 69 12 58 17 51 C20 47 25 49 23 54 C21 58 24 62 30 62"
            fill={cream}
          />
          <circle cx="18.5" cy="51.5" r="3.2" fill={calico} stroke="none" />

          {/* Seated paws */}
          <ellipse cx="35" cy="78" rx="5.5" ry="3.2" fill={cream} />
          <ellipse cx="51" cy="78" rx="5.5" ry="3.2" fill={cream} />

          {/* Plump lucky-cat body */}
          <ellipse cx="43" cy="61.5" rx="15" ry="15" fill={cream} />
          {/* Cute calico patch on hip */}
          <path d="M29 58 C34 55 37 61 34 67 C30 67 28 62 29 58 Z" fill={calico} stroke="none" />

          {/* Left paw tucked */}
          <ellipse cx="33" cy="63" rx="4.2" ry="3.6" fill={cream} />

          {/* Right paw waving cheerily (Maneki-neko pose!) */}
          <path
            d={
              mood === 'calm'
                ? 'M54 61 C58 63 57 67 52 67'
                : 'M55 58 C65 55 70 46 66 40 C63 36 58 39 58 44 C58 49 55 52 53 53'
            }
            fill={cream}
          />

          {/* Red collar & shiny golden bell */}
          <path d="M31 50 Q43 54.5 55 50" fill="none" stroke={vermilion} strokeWidth="4.6" />
          <path d="M31 50 Q43 54.5 55 50" fill="none" stroke={ink} strokeWidth="1.5" />
          <circle cx="43" cy="54.2" r="4.2" fill={mustard} />
          <circle cx="43" cy="55.3" r="1.1" fill={ink} stroke="none" />

          {/* Pointy kitty ears */}
          <polygon points="27,28 24,13 38,22" fill={cream} />
          <polygon points="27.8,25 26.2,16.8 34,22" fill={cheek} opacity="0.55" stroke="none" />
          <polygon points="59,28 62,13 48,22" fill={calico} />
          <polygon points="58.2,25 59.8,16.8 52,22" fill={cheek} opacity="0.45" stroke="none" />

          {/* Round kitten head */}
          <ellipse cx="43" cy="35.5" rx="18.5" ry="15" fill={cream} />
          {/* Calico forehead patch */}
          <path d="M45 21 C54 21 60 26 60 32 C54 31 48 28 45 21 Z" fill={calico} stroke="none" />
          {/* Re-stroke top head outline cleanly over patch */}
          <ellipse cx="43" cy="35.5" rx="18.5" ry="15" fill="none" />

          {/* Whiskers */}
          <g stroke={ink} strokeWidth="1.45">
            <path d="M21 37 H27 M21 41.5 H27.5" />
            <path d="M59 37 H65 M58.5 41.5 H65" />
          </g>

          {renderMangaEyes(35.5, 50.5, 35.2, 1)}
          {renderCheeks(29.5, 56.5, 40)}

          {/* Tiny pink triangle nose & classic :3 kitty mouth */}
          <polygon points="41.2,39 44.8,39 43,41.2" fill={cheek} stroke="none" />
          {mood === 'happy' ? (
            <path d="M39 42 Q43 47 47 42 Z" fill={vermilion} />
          ) : mood === 'curious' ? (
            <circle cx="43" cy="43.8" r="1.9" fill={vermilion} />
          ) : (
            <path
              d="M38.5 42.5 Q40.8 44.8 43 42.2 Q45.2 44.8 47.5 42.5"
              fill="none"
              strokeWidth="1.75"
            />
          )}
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

  const mascotSize = compact ? 74 : 92;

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
          <path
            d="M14 3 L2 11.5 L14 19 Z"
            fill="var(--bubble-bg)"
          />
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
