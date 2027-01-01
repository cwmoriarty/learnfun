import type { AvatarJacketId, ThemeId } from '../types/models';

const JACKET_PALETTES: Record<
  Exclude<AvatarJacketId, 'none'>,
  { body: string; trim: string; accent: string; lapel: string; striped?: boolean }
> = {
  red: { body: '#df5d52', trim: '#b74238', accent: '#f6d167', lapel: '#fff8ec' },
  blue: { body: '#5a98c8', trim: '#3f76a1', accent: '#f5c754', lapel: '#fff8ec' },
  yellow: { body: '#f2c14e', trim: '#d59f2c', accent: '#6b4c3b', lapel: '#ffe89e' },
  green: { body: '#4a9b6f', trim: '#2e6f4c', accent: '#fff8ec', lapel: '#fff8ec' },
  purple: { body: '#8b6ab0', trim: '#66488a', accent: '#f6d167', lapel: '#e6daf5' },
  pink: { body: '#eb8fa0', trim: '#cc687b', accent: '#fff8ec', lapel: '#fff4f6' },
  stripe: { body: '#4977a8', trim: '#31567d', accent: '#df5d52', lapel: '#fff8ec', striped: true },
};

/**
 * Kawaii storybook full-body character avatars for learnfun players.
 * Designed on an 88×88 canvas with soft mochi-round head proportions,
 * warm cocoa ink contours, wide-set glossy low-placed eyes, rosy oval cheeks,
 * high tucked smiles, pastel-warm coats, and charming storybook props.
 */
export function AvatarCharacter({
  id,
  jacketId = 'none',
  theme = 'montessori',
  size = 56,
}: {
  id: string;
  jacketId?: AvatarJacketId;
  theme?: ThemeId;
  size?: number;
}) {
  const bauhaus = theme === 'bauhaus';
  // Warm cocoa ink softens characters into Japanese kawaii stationery style; Bauhaus keeps crisp ink
  const ink = bauhaus ? 'var(--ink)' : '#44322b';
  const out = bauhaus ? 2.35 : 2.15;
  const fine = 1.45;
  const cream = '#fffbf3';
  const blush = '#f59aa0';
  const blushOpacity = bauhaus ? 0.42 : 0.68;
  const sheen = 'rgba(255, 253, 248, 0.66)';

  // Softened kawaii-storybook pigments harmonizing across all three themes
  const red = bauhaus ? 'var(--piece-red)' : '#df6c5c';
  const blue = bauhaus ? 'var(--piece-blue)' : '#66a5cc';
  const yellow = bauhaus ? 'var(--piece-yellow)' : '#f5c754';
  const green = bauhaus ? 'var(--piece-green)' : '#52a178';
  const purple = bauhaus ? 'var(--piece-purple)' : '#9473a1';
  const orange = bauhaus ? 'var(--piece-orange)' : '#eb8c4f';

  // Classic Japanese kawaii eyes: glossy dark beans with oversized starry double catchlights & rosy cheeks
  const renderKawaiiEyes = (
    lx: number,
    ly: number,
    rx: number,
    ry: number,
    r = 3.15,
    lookX = 0.35,
    showBlush = true
  ) => (
    <g stroke="none">
      <ellipse cx={lx} cy={ly} rx={r * 0.96} ry={r * 1.06} fill={ink} />
      <ellipse cx={rx} cy={ry} rx={r * 0.96} ry={r * 1.06} fill={ink} />
      {/* Big starry main catchlight */}
      <circle cx={lx - r * 0.28 + lookX} cy={ly - r * 0.32} r={r * 0.46} fill="#ffffff" />
      <circle cx={rx - r * 0.28 + lookX} cy={ry - r * 0.32} r={r * 0.46} fill="#ffffff" />
      {/* Soft twinkle secondary dot */}
      <circle cx={lx + r * 0.36} cy={ly + r * 0.38} r={r * 0.22} fill="#ffffff" opacity="0.9" />
      <circle cx={rx + r * 0.36} cy={ry + r * 0.38} r={r * 0.22} fill="#ffffff" opacity="0.9" />
      {showBlush && (
        <>
          <ellipse
            cx={lx - 4.7}
            cy={ly + 3.4}
            rx="4.1"
            ry="2.35"
            fill={blush}
            opacity={blushOpacity}
          />
          <ellipse
            cx={rx + 4.7}
            cy={ry + 3.4}
            rx="4.1"
            ry="2.35"
            fill={blush}
            opacity={blushOpacity}
          />
        </>
      )}
    </g>
  );

  const ground = (cx = 43, rx = 22) => (
    <ellipse cx={cx} cy="80.5" rx={rx} ry="3.8" fill={ink} opacity="0.09" />
  );

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 88 88"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {/* 1. RACCOON — squishy mochi cheeks, cozy cocoa bandit mask, hugging a tiny golden acorn */}
      {id === 'raccoon' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(42, 24)}
          {/* Fluffy ringed tail curling cheerily up-right */}
          <path
            d="M52 70 C68 71 80 60 77 45 C75 35 66 33 61 41 C58 46 60 55 50 60 Z"
            fill="#b5ada3"
          />
          <path d="M64 39 C69 40 74 44 76 49" fill="none" stroke="#53463f" strokeWidth="4.2" />
          <path d="M61 50 C66 51 71 55 73 60" fill="none" stroke="#53463f" strokeWidth="4.2" />
          <path d="M56 60 C61 62 64 65 65 68" fill="none" stroke="#53463f" strokeWidth="3.6" />
          <path
            d="M52 70 C68 71 80 60 77 45 C75 35 66 33 61 41 C58 46 60 55 50 60 Z"
            fill="none"
          />

          {/* Plump stubby kawaii bean body */}
          <path
            d="M24 62 C24 50 31 46 40 46 C49 46 56 51 56 63 C56 73 49 77 39 77 C29 77 24 72 24 62 Z"
            fill="#b5ada3"
          />
          <ellipse cx="39" cy="64" rx="10" ry="10.5" fill="#f3ece1" stroke="none" />
          <ellipse cx="31" cy="77" rx="6" ry="3.4" fill="#53463f" transform="rotate(-7 31 77)" />
          <ellipse cx="48" cy="77.5" rx="5.8" ry="3.4" fill="#53463f" transform="rotate(8 48 77.5)" />

          {/* Tiny stubby paw holding golden acorn */}
          <path d="M26 57 C19 58 19 65 26 66 C29 66 31 63 31 61" fill="#53463f" />
          <g transform="translate(20 59) rotate(-18)">
            <path d="M-4.4 -1 C-4.4 5 -2 8 0 8.5 C2 8 4.4 5 4.4 -1 Z" fill={yellow} strokeWidth={fine} />
            <path d="M-5.4 -1 C-5.4 -5 -2.4 -6 0 -6 C2.4 -6 5.4 -5 5.4 -1 Z" fill={orange} strokeWidth={fine} />
            <path d="M0 -6 V-8.5" strokeWidth={fine} />
          </g>
          <path d="M51 57 C55 61 52 66 46 65" fill="#53463f" />

          {/* Big squishy mochi head tilted +4° */}
          <g transform="rotate(4 40 34)">
            {/* Soft round kawaii ears */}
            <path d="M19 27 C15 16 22 10 30 17 Z" fill="#8f867d" />
            <path d="M21 23.5 C19.5 18 23.5 15 27.5 18.5 Z" fill={cream} stroke="none" />
            <path d="M60 27 C64 16 57 10 49 17 Z" fill="#8f867d" />
            <path d="M58 23.5 C59.5 18 55.5 15 51.5 18.5 Z" fill={cream} stroke="none" />

            {/* Wide squishy dumpling head silhouette */}
            <path
              d="M16 37 C16 22 26 15 40 15 C54 15 64 22 64 37 C64 47 54 52 40 52 C26 52 16 47 16 37 Z"
              fill="#b5ada3"
            />
            <path d="M32 19 Q40 17 48 19" fill="none" stroke={sheen} strokeWidth="2.2" />
            {/* Rounded soft bandit patches */}
            <ellipse cx="29" cy="36.5" rx="9.5" ry="7.2" fill="#53463f" stroke="none" transform="rotate(-8 29 36.5)" />
            <ellipse cx="51" cy="36.5" rx="9.5" ry="7.2" fill="#53463f" stroke="none" transform="rotate(8 51 36.5)" />
            {/* Soft cream muzzle right between low-set eyes */}
            <ellipse cx="40" cy="41.5" rx="10" ry="7.2" fill={cream} stroke="none" />

            {/* Big sparkling kawaii eyes + soft strawberry cheeks */}
            <g stroke="none">
              <circle cx="29.5" cy="36.5" r="3.4" fill="#ffffff" />
              <circle cx="50.5" cy="36.5" r="3.4" fill="#ffffff" />
              <circle cx="30" cy="36.5" r="2.25" fill={ink} />
              <circle cx="50" cy="36.5" r="2.25" fill={ink} />
              <circle cx="29.2" cy="35.5" r="0.95" fill="#ffffff" />
              <circle cx="49.2" cy="35.5" r="0.95" fill="#ffffff" />
              <ellipse cx="23.5" cy="42.5" rx="3.8" ry="2.2" fill={blush} opacity={blushOpacity} />
              <ellipse cx="56.5" cy="42.5" rx="3.8" ry="2.2" fill={blush} opacity={blushOpacity} />
            </g>
            {/* Tiny nose & high ω smile tucked snugly between eyes */}
            <ellipse cx="40" cy="39.2" rx="2.7" ry="1.9" fill={ink} stroke="none" />
            <path d="M36.5 42.5 Q38.2 44.6 40 42.5 Q41.8 44.6 43.5 42.5" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}

      {/* 2. PENGUIN — round mochi baby penguin waddling in mint scarf with waving flipper */}
      {id === 'penguin' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(44, 24)}
          {/* Chubby waddling feet */}
          <ellipse cx="32" cy="76.5" rx="7" ry="3.8" fill={yellow} transform="rotate(-14 32 76.5)" />
          <ellipse cx="55" cy="77" rx="7" ry="3.8" fill={yellow} transform="rotate(8 55 77)" />

          <g transform="rotate(-4 44 48)">
            {/* Stubby happy waving left flipper & cozy right flipper */}
            <path d="M23 47 C12 41 11 31 18 30 C23 29 26 37 26 44 Z" fill="#4b6887" />
            <path d="M64 49 C74 52 74 62 67 64 C62 64 60 57 61 52 Z" fill="#4b6887" />

            {/* Super-plump mochi teardrop body */}
            <path
              d="M21 50 C20 26 29 14 44 14 C59 14 68 26 67 50 C67 68 58 76 44 76 C30 76 21 68 21 50 Z"
              fill="#4b6887"
            />
            <path d="M35 19 Q44 16 53 19.5" fill="none" stroke={sheen} strokeWidth="2.4" />
            {/* Marshmallow cream face & wide plump belly */}
            <path
              d="M44 29 C38 23 28 25 27 34 C26.5 40 29 44 27 52 C25 61 30 73 44 73 C58 73 63 61 61 52 C59 44 61.5 40 61 34 C60 25 50 23 44 29 Z"
              fill={cream}
              stroke="none"
            />

            {/* Wide-set low kawaii eyes + strawberry cheeks */}
            {renderKawaiiEyes(34.5, 36, 53.5, 36, 3.15, 0.3, true)}
            {/* Sweet petite golden diamond beak right between eyes */}
            <path d="M40.2 38.2 Q44 36.2 47.8 38.2 Q44 43.2 40.2 38.2 Z" fill={yellow} />

            {/* Soft cozy knit scarf with fluttering tail */}
            <path
              d="M24 47.5 Q44 53.5 64 47.5 C64 52 61 55 56 55.5 Q44 58 31 55.5 C26 54.5 24 51.5 24 47.5 Z"
              fill={green}
            />
            <path
              d="M51 52 C55 57 57 63 55 68 L50.5 65.5 L47.5 68 C47.5 62 47.5 57 46.5 53 Z"
              fill={green}
            />
            <path d="M34 52 V55 M43 53 V56" fill="none" stroke={cream} strokeWidth="1.5" opacity="0.7" />
          </g>
        </g>
      )}

      {/* 3. FOX — fluffy apricot mochi fox with huge plush cream-tipped tail & cute cheek puffs */}
      {id === 'fox' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(45, 26)}
          {/* Oversized plush tail curling warmly up-right */}
          <path
            d="M49 73 C69 75 82 61 78 44 C75 35 66 34 62 42 C60 49 59 58 49 63 Z"
            fill={orange}
          />
          <path
            d="M78 44 C75 35 66 34 62 42 C66 46 72 47 78 46 Z"
            fill={cream}
            stroke="none"
          />
          <path
            d="M49 73 C69 75 82 61 78 44 C75 35 66 34 62 42 C60 49 59 58 49 63 Z"
            fill="none"
          />

          {/* Compact stubby kawaii body */}
          <path
            d="M25 63 C25 51 31 47 40 47 C49 47 55 52 55 63 C55 73 49 77 39 77 C29 77 25 72 25 63 Z"
            fill={orange}
          />
          <ellipse cx="39" cy="64" rx="9" ry="10" fill={cream} stroke="none" />
          <ellipse cx="32" cy="77" rx="5.4" ry="3.4" fill="#594136" transform="rotate(-7 32 77)" />
          <ellipse cx="46" cy="77.5" rx="5.4" ry="3.4" fill="#594136" transform="rotate(6 46 77.5)" />
          <path d="M27 59 C23 64 26 69 32 67" fill="#594136" />

          {/* Big squishy mochi fox head (-5°) */}
          <g transform="rotate(-5 40 34)">
            {/* Big expressive plush ears */}
            <path d="M19 30 C16 19 20 9 25 9 C31 12 35 18 36 22 Z" fill={orange} />
            <path d="M22.5 25 C22 19 24 14 26.5 13.5 C29.5 16 31.5 20 32.5 22 Z" fill={cream} stroke="none" />
            <path d="M60 30 C64 20 62 10 56 10 C50 13 46 18 45 22 Z" fill={orange} />
            <path d="M56.5 26 C58.5 20 58 15 55.5 14.5 C52.5 17 50.5 20 49.5 22 Z" fill={cream} stroke="none" />

            {/* Soft dumpling fox face with fluffy cheek ruffs */}
            <path
              d="M16 37 C16 23 26 16 40 16 C54 16 64 23 64 37 C64 46 54 52 40 52 C26 52 16 46 16 37 Z"
              fill={orange}
            />
            {/* Cream snowy cheek sweeps */}
            <path d="M16.5 39 C23 36 32 39 40 51.5 C27 51.5 17.5 46 16.5 39 Z" fill={cream} stroke="none" />
            <path d="M63.5 39 C57 36 48 39 40 51.5 C53 51.5 62.5 46 63.5 39 Z" fill={cream} stroke="none" />
            <path
              d="M16 37 C16 23 26 16 40 16 C54 16 64 23 64 37 C64 46 54 52 40 52 C26 52 16 46 16 37 Z"
              fill="none"
            />
            <path d="M33 20 Q40 18 47 20" fill="none" stroke={sheen} strokeWidth="2.1" />

            {renderKawaiiEyes(30, 36.5, 50, 36.5, 3.1, 0.35, true)}
            <ellipse cx="40" cy="40.2" rx="2.6" ry="1.8" fill={ink} stroke="none" />
            <path d="M36.5 43.2 Q38.2 45.4 40 43.2 Q41.8 45.4 43.5 43.2" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}

      {/* 4. DRAGON — chubby mint-matcha baby dragon with cream horns & floating star puff */}
      {id === 'dragon' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(42, 24)}
          {/* Curled stubby dragon tail with coral-peach heart tip */}
          <path d="M51 70 C65 71 75 62 73 50 C72 45 68 44 66 47" fill="none" stroke={green} strokeWidth="7.2" />
          <path d="M51 70 C65 71 75 62 73 50" fill="none" stroke={ink} strokeWidth={out} />
          <path d="M71 40 C76 44 77 50 71 52 C66 50 67 44 71 40 Z" fill={orange} />

          {/* Tiny butter-yellow scalloped wings */}
          <path d="M25 50 C13 41 10 50 15 57 C19 54 22 57 25 55 Z" fill={yellow} />
          <path d="M54 49 C66 40 69 49 64 56 C60 53 57 56 54 54 Z" fill={yellow} />

          {/* Plump baby dragon body */}
          <path
            d="M24 62 C24 49 31 46 40 46 C49 46 56 51 56 62 C56 72 49 77 40 77 C30 77 24 72 24 62 Z"
            fill={green}
          />
          <ellipse cx="40" cy="64" rx="10" ry="10.5" fill="#fff7dc" stroke="none" />
          <path d="M32 61 Q40 63 48 61 M32 67.5 Q40 69.5 48 67.5" fill="none" stroke={yellow} strokeWidth="1.7" />
          <ellipse cx="32" cy="77" rx="5.8" ry="3.4" fill={green} transform="rotate(-8 32 77)" />
          <ellipse cx="49" cy="77.5" rx="5.6" ry="3.4" fill={green} transform="rotate(8 49 77.5)" />
          <path d="M25 56 C18 54 18 48 24 48" fill={green} />
          <path d="M54 57 C60 60 59 65 53 64" fill={green} />

          {/* Squishy big mochi dragon head (+4°) */}
          <g transform="rotate(4 40 34)">
            <path d="M26 22 C22 15 24 10 28 11 C31 13.5 32.5 16.5 33.5 19.5 Z" fill="#fff7dc" />
            <path d="M54 22 C58 15 56 10 52 11 C49 13.5 47.5 16.5 46.5 19.5 Z" fill="#fff7dc" />
            <path d="M37 18 L40 13.5 L43 18 Z" fill={yellow} strokeWidth={fine} />
            <path
              d="M17 36 C17 22 27 16 40 16 C53 16 63 22 63 36 C63 46 53 51 40 51 C27 51 17 46 17 36 Z"
              fill={green}
            />
            <path d="M32 20 Q40 18 48 20" fill="none" stroke={sheen} strokeWidth="2.1" />
            {renderKawaiiEyes(30.5, 35.5, 49.5, 35.5, 3.15, 0.35, true)}
            <circle cx="37.2" cy="39" r="1.2" fill={ink} stroke="none" />
            <circle cx="42.8" cy="39" r="1.2" fill={ink} stroke="none" />
            <path d="M36 42.5 Q40 46 44 42.5" fill="none" strokeWidth={fine} />
          </g>
          {/* Floating pastel star puff */}
          <path
            d="M13 24 L14.6 27.6 L18.2 29.2 L14.6 30.8 L13 34.4 L11.4 30.8 L7.8 29.2 L11.4 27.6 Z"
            fill={yellow}
            stroke={orange}
            strokeWidth="1.2"
          />
        </g>
      )}

      {/* 5. SPARKY — butter-lemon mochi electric critter with rosy berry cheeks & lightning tail */}
      {id === 'sparky' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(42, 22)}
          {/* Lightning bolt tail */}
          <path
            d="M50 64 L62 54 L57 48 L73 34 L79 41 L66 52 L71 57 L52 70 Z"
            fill={yellow}
          />
          <path d="M50 64 L58 58 L59 64 L52 70 Z" fill={orange} stroke="none" />
          <path d="M50 64 L62 54 L57 48 L73 34 L79 41 L66 52 L71 57 L52 70 Z" fill="none" />

          <g transform="rotate(-5 40 48)">
            <ellipse cx="32" cy="75.5" rx="5.8" ry="3.4" fill="#fae078" transform="rotate(-14 32 75.5)" />
            <ellipse cx="48" cy="76" rx="5.8" ry="3.4" fill="#fae078" transform="rotate(12 48 76)" />

            <path
              d="M25 61 C25 49 31 45 40 45 C49 45 55 50 55 61 C55 71 49 76 40 76 C31 76 25 71 25 61 Z"
              fill="#fae078"
            />
            <ellipse cx="40" cy="63" rx="9" ry="9.5" fill="#fff7d2" stroke="none" />
            <path d="M26 54 C19 52 19 46 25 47" fill="#fae078" />
            <path d="M53 55 C59 58 58 63 52 62" fill="#fae078" />

            {/* Expressive asymmetric tipped ears */}
            <path d="M24 26 C18 16 15 8 18 7 C24 10 30 15 33 21 Z" fill="#fae078" />
            <path d="M17 10 C16 7.5 17.5 7 18.8 7.6 C22 9.5 24.5 11.8 26 13.8 C22.5 14 19.5 13 17 10 Z" fill={ink} stroke="none" />
            <path d="M54 25 C63 18 71 17 72 20 C67 25 61 29 55 30 Z" fill="#fae078" />
            <path d="M66 18.5 C69.5 17.8 71.5 18.5 72 20 C70 22.5 67.5 24.5 65 25.5 C65 22.5 65 20.5 66 18.5 Z" fill={ink} stroke="none" />

            {/* Big squishy mochi head */}
            <path
              d="M17 36 C17 22 27 16 40 16 C53 16 63 22 63 36 C63 46 53 51 40 51 C27 51 17 46 17 36 Z"
              fill="#fae078"
            />
            <path d="M32 20 Q40 18 48 20" fill="none" stroke={sheen} strokeWidth="2.1" />
            {/* Signature round rosy spark cheeks */}
            <circle cx="24" cy="40.5" r="4.5" fill={red} opacity="0.88" stroke="none" />
            <circle cx="56" cy="40.5" r="4.5" fill={red} opacity="0.88" stroke="none" />
            {renderKawaiiEyes(31.5, 35.5, 48.5, 35.5, 3.15, 0.35, false)}
            <circle cx="40" cy="38.5" r="1.4" fill={ink} stroke="none" />
            <path d="M36 41.8 Q38 44.2 40 41.8 Q42 44.2 44 41.8" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}

      {/* 6. MOSSY — chubby pastel-sage botanical buddy with blooming blossom bud */}
      {id === 'mossy' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(44, 26)}
          {/* Sprouting leaves & sweet pink-gold bud */}
          <path d="M44 26 C35 12 20 12 19 21 C25 27 35 28 44 26 Z" fill={green} />
          <path d="M46 25 C56 14 69 16 70 24 C64 29 54 29 46 25 Z" fill={green} />
          <path d="M45 24 C44 17 47 12 51 10" fill="none" stroke={green} strokeWidth="3" />
          <circle cx="51.5" cy="12" r="5.5" fill={blush} />
          <circle cx="51.5" cy="12" r="2.2" fill={yellow} stroke="none" />

          {/* Plump squishy sage critter */}
          <path
            d="M19 56 C19 42 29 36 44 36 C59 36 69 44 68 57 C67 68 58 75 44 75 C29 75 19 68 19 56 Z"
            fill="#95d5a0"
          />
          <ellipse cx="42" cy="63" rx="13" ry="8.5" fill="#e6f7e1" stroke="none" />
          <path d="M25 66 C24 72 27 77 32 77 C36 77 37 72 35 67 Z" fill="#74bc82" />
          <path d="M51 66 C52 72 55 77 60 77 C64 77 65 72 62 67 Z" fill="#74bc82" />

          <g transform="rotate(-3 40 40)">
            <path
              d="M18 41 C18 28 28 22 41 22 C54 22 63 29 63 41 C63 51 54 56 41 56 C28 56 18 51 18 41 Z"
              fill="#95d5a0"
            />
            <path d="M33 26 Q41 24 49 26" fill="none" stroke={sheen} strokeWidth="2.1" />
            {renderKawaiiEyes(31, 41, 50, 41, 3.2, 0.35, true)}
            <path d="M36 45.5 Q40.5 49.5 45 45.5" fill="none" strokeWidth="1.75" />
          </g>
        </g>
      )}

      {/* 7. BUBBLES — baby-sky kawaii axolotl with coral-pink frills & glistening bubbles */}
      {id === 'bubbles' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(43, 24)}
          <path
            d="M52 67 C68 69 78 57 74 46 C70 41 64 45 62 51 C59 56 55 59 49 60 Z"
            fill="#90d4ee"
          />
          <path d="M54 64 Q66 61 71 50" fill="none" stroke="#e4f5fc" strokeWidth="2.1" />

          <g transform="rotate(4 42 46)">
            {/* Fluffy coral-strawberry gill fronds */}
            <path d="M21 30 C14 27 10 24 9 23 M19 36 C13 36 9 35 7 35 M21 42 C14 44 11 46 9 47" fill="none" stroke="#ef7e86" strokeWidth="4.4" />
            <path d="M62 29 C69 25 73 23 75 22 M64 35 C70 34 74 34 76 34 M62 41 C69 42 73 44 75 45" fill="none" stroke="#ef7e86" strokeWidth="4.4" />

            <path
              d="M26 61 C26 49 32 45 41 45 C51 45 57 50 57 61 C57 72 50 76 41 76 C32 76 26 72 26 61 Z"
              fill={blue}
            />
            <ellipse cx="41" cy="63" rx="10" ry="10.5" fill="#e6f5fc" stroke="none" />
            <path d="M26 54 C19 49 18 43 24 43" fill={blue} />
            <path d="M56 56 C62 59 61 64 55 63" fill={blue} />
            <ellipse cx="33" cy="76.5" rx="5.8" ry="3.4" fill={blue} transform="rotate(-10 33 76.5)" />
            <ellipse cx="50" cy="76.5" rx="5.8" ry="3.4" fill={blue} transform="rotate(10 50 76.5)" />

            {/* Squishy mochi axolotl head */}
            <path
              d="M19 36 C19 23 28 17 41.5 17 C55 17 64 23 64 36 C64 46 55 51 41.5 51 C28 51 19 46 19 36 Z"
              fill="#7dc6e6"
            />
            <path d="M33 21 Q41.5 19 50 21" fill="none" stroke={sheen} strokeWidth="2.1" />
            {renderKawaiiEyes(32, 37, 51, 37, 3.2, 0.35, true)}
            <path d="M36.5 41.5 Q41.5 45.2 46.5 41.2" fill="none" strokeWidth={fine} />
          </g>

          <circle cx="15" cy="22" r="4" fill="#e6f5fc" stroke={blue} strokeWidth={fine} />
          <circle cx="14" cy="20.8" r="1.15" fill="#ffffff" stroke="none" />
          <circle cx="11" cy="12" r="2.3" fill="#e6f5fc" stroke={blue} strokeWidth="1.2" />
        </g>
      )}

      {/* 8. EMBER — cozy peach-coral fire cub with bouncy flame tail */}
      {id === 'ember' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(41, 24)}
          <path d="M50 68 C62 69 71 60 69 48" fill="none" stroke={orange} strokeWidth="6.8" />
          <path d="M50 68 C62 69 71 60 69 48" fill="none" stroke={ink} strokeWidth={out} />
          <path
            d="M69 25 C73 32 79 37 76 45 C74 50 65 51 63 45 C61 39 66 34 69 25 Z"
            fill={red}
          />
          <path
            d="M69 33 C72 38 74 43 70 46.5 C66 46.5 65 41 69 33 Z"
            fill={yellow}
            stroke="none"
          />

          <g transform="rotate(-4 40 48)">
            <path
              d="M25 61 C25 49 31 45 40 45 C49 45 55 50 55 61 C55 71 49 76 40 76 C31 76 25 71 25 61 Z"
              fill={orange}
            />
            <ellipse cx="40" cy="63" rx="9.5" ry="10.5" fill="#fff4d6" stroke="none" />
            <path d="M25 54 C18 50 18 44 24 45" fill={orange} />
            <path d="M53 56 C59 59 58 64 52 63" fill={orange} />
            <ellipse cx="32" cy="76.5" rx="5.6" ry="3.4" fill={orange} transform="rotate(-8 32 76.5)" />
            <ellipse cx="48" cy="77" rx="5.6" ry="3.4" fill={orange} transform="rotate(8 48 77)" />

            <path d="M22 28 C18 18 20 11 25 11 C29 14 33 18 35 21 Z" fill={orange} />
            <path d="M58 28 C61 18 59 11 54 11 C50 14 46 18 44 21 Z" fill={orange} />

            <path
              d="M18 36 C18 22 28 16 40 16 C52 16 62 22 62 36 C62 46 52 51 40 51 C28 51 18 46 18 36 Z"
              fill={orange}
            />
            <path d="M37 19 C36 12 40 8 42 11 C43 14 45 16 43 20 Z" fill={yellow} strokeWidth={fine} />
            {renderKawaiiEyes(31, 36.5, 49, 36.5, 3.15, 0.35, true)}
            <path d="M36 41.5 Q40 45.5 44 41.5" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}

      {/* 9. OWL — round wisteria-plum kawaii owl perched on a leafy twig with a tiny red book */}
      {id === 'owl' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 77 Q44 71 76 76" fill="none" stroke="#9b7857" strokeWidth="5" />
          <path d="M12 77 Q44 71 76 76" fill="none" stroke={ink} strokeWidth="1.6" />
          <path d="M68 74 C73 67 80 66 81 72 C77 75 72 76 68 74 Z" fill={green} strokeWidth={fine} />

          <g transform="rotate(3 44 46)">
            <path
              d="M21 19 C26 18 30 21 34 22 Q44 20 54 22 C58 21 62 18 67 19 C67 27 65 34 66 50 C66 65 56 73 44 73 C32 73 22 65 22 50 C23 34 21 27 21 19 Z"
              fill={purple}
            />
            <path d="M22 44 C15 51 16 62 24 65 C26 57 25 50 22 44 Z" fill="#775782" />
            <path d="M65 44 C73 49 73 60 65 63 C63 56 63 50 65 44 Z" fill="#775782" />

            <ellipse cx="44" cy="59" rx="13.5" ry="12" fill={cream} stroke="none" />
            <path
              d="M36 56 Q38.5 58.6 41 56 M47 56 Q49.5 58.6 52 56 M41.5 62.5 Q44 65.1 46.5 62.5"
              fill="none"
              stroke={purple}
              strokeWidth="1.6"
              opacity="0.6"
            />

            <circle cx="34.5" cy="36.5" r="9.2" fill={cream} />
            <circle cx="53.5" cy="36.5" r="9.2" fill={cream} />
            {renderKawaiiEyes(34.5, 36.5, 53.5, 36.5, 3.3, 0.3, false)}
            <ellipse cx="26.5" cy="43.5" rx="3.4" ry="2" fill={blush} opacity={blushOpacity} stroke="none" />
            <ellipse cx="61.5" cy="43.5" rx="3.4" ry="2" fill={blush} opacity={blushOpacity} stroke="none" />
            <path d="M41 39.5 Q44 37.5 47 39.5 L44 45 Z" fill={yellow} />

            <g transform="translate(66 57) rotate(12)">
              <rect x="-5.5" y="-7.5" width="11" height="14" rx="2.2" fill={red} strokeWidth={fine} />
              <line x1="-2" y1="-7.5" x2="-2" y2="6.5" stroke={cream} strokeWidth="1.4" />
            </g>
          </g>
          <path d="M35 72 V77 M38 72 V77 M49 72 V77 M52 72 V77" stroke={orange} strokeWidth="2.8" />
        </g>
      )}

      {/* 10. BEAR — warm honey-milk-tea Rilakkuma-style kawaii bear holding golden honey dipper */}
      {id === 'bear' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(44, 26)}
          <g transform="rotate(-3 44 50)">
            <path
              d="M23 61 C23 49 32 45 44 45 C56 45 65 50 65 62 C65 73 56 77 44 77 C32 77 23 72 23 61 Z"
              fill="#c89668"
            />
            <ellipse cx="44" cy="64" rx="11.5" ry="11" fill="#f7e6cb" stroke="none" />
            <ellipse cx="31" cy="74" rx="7.2" ry="5.2" fill="#c89668" transform="rotate(-14 31 74)" />
            <ellipse cx="31" cy="74.5" rx="3.7" ry="2.5" fill="#f7e6cb" stroke="none" transform="rotate(-14 31 74.5)" />
            <ellipse cx="57" cy="74.5" rx="7.2" ry="5.2" fill="#c89668" transform="rotate(14 57 74.5)" />
            <ellipse cx="57" cy="75" rx="3.7" ry="2.5" fill="#f7e6cb" stroke="none" transform="rotate(14 57 75)" />

            <path d="M25 54 C18 56 18 63 25 63" fill="#c89668" />
            <path d="M62 54 C69 52 71 45 66 43" fill="#c89668" />
            <g transform="translate(70 40) rotate(26)">
              <line x1="0" y1="6" x2="0" y2="-8" stroke="#996b42" strokeWidth="2.5" />
              <ellipse cx="0" cy="-10" rx="4.4" ry="5.4" fill={yellow} strokeWidth={fine} />
              <path d="M-3.5 -10 H3.5 M-3 -7.5 H3" stroke={orange} strokeWidth="1.2" />
            </g>

            {/* Plush round ears */}
            <circle cx="24" cy="21" r="7.5" fill="#c89668" />
            <circle cx="24.5" cy="21.5" r="3.8" fill="#f7e6cb" stroke="none" />
            <circle cx="64" cy="21.5" r="7.5" fill="#c89668" />
            <circle cx="63.5" cy="22" r="3.8" fill="#f7e6cb" stroke="none" />

            {/* Big squishy mochi bear head */}
            <path
              d="M21 35 C21 21 31 15 44 15 C57 15 67 21 67 35 C67 45 57 51 44 51 C31 51 21 45 21 35 Z"
              fill="#c89668"
            />
            <path d="M36 19 Q44 17 52 19" fill="none" stroke={sheen} strokeWidth="2.1" />
            <ellipse cx="44" cy="40.5" rx="9.5" ry="7" fill="#f7e6cb" stroke="none" />
            {renderKawaiiEyes(34.5, 35.5, 53.5, 35.5, 3.1, 0.3, true)}
            <ellipse cx="44" cy="38.2" rx="3" ry="2.1" fill={ink} stroke="none" />
            <path d="M40.5 42 Q42.2 44.2 44 42 Q45.8 44.2 47.5 42" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}

      {/* 11. RABBIT — marshmallow-cream mochi bunny with one floppy ear & 3-leaf clover */}
      {id === 'rabbit' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(42, 22)}
          <path d="M56 66 C61 61 68 64 67 70 C66 75 59 76 55 72 Z" fill="#ffffff" />

          <g transform="rotate(4 42 50)">
            {/* Left ear tall & perky, right ear charmingly flopped */}
            <path d="M31 27 C26 16 27 5 33 5 C39 5 41 15 39 26 Z" fill={cream} />
            <path d="M33 23 C30.5 16 31 9 33.8 9 C36.5 9 37.5 15 36.2 23 Z" fill="#f7b9be" stroke="none" />
            <path d="M48 26 C53 15 64 12 68 19 C71 24 68 32 62 31 C58 30 57 24 53 24 Z" fill={cream} />
            <path d="M52 23 C57 17 63 17 64 22 C64.5 25 62 27 60 26 C57 25 55 22 52 23 Z" fill="#f7b9be" stroke="none" />

            <path
              d="M26 62 C26 50 32 46 42 46 C52 46 58 51 58 63 C58 73 51 77 41 77 C31 77 26 72 26 62 Z"
              fill={cream}
            />
            <ellipse cx="41" cy="64" rx="9" ry="9.5" fill="#ffffff" stroke="none" />
            <ellipse cx="32" cy="77" rx="6.8" ry="3.4" fill={cream} transform="rotate(-10 32 77)" />
            <ellipse cx="51" cy="77" rx="6.6" ry="3.4" fill={cream} transform="rotate(8 51 77)" />
            <path d="M27 56 C22 58 22 64 28 64" fill={cream} />
            <path d="M55 56 C60 59 59 64 53 63" fill={cream} />
            <path d="M24 59 L19 51" stroke={green} strokeWidth="1.9" />
            <circle cx="17.5" cy="49.5" r="2.7" fill={green} strokeWidth="1.25" />
            <circle cx="21.2" cy="48.5" r="2.5" fill={green} strokeWidth="1.25" />
            <circle cx="19.2" cy="46.2" r="2.2" fill={green} strokeWidth="1.25" />

            {/* Wide squishy marshmallow bunny head */}
            <path
              d="M21 38 C21 25 30 20 42 20 C54 20 63 25 63 38 C63 47 54 52 42 52 C30 52 21 47 21 38 Z"
              fill={cream}
            />
            {renderKawaiiEyes(33, 38.5, 51, 38.5, 3.1, 0.35, true)}
            <path d="M39.5 41.5 Q42 40.5 44.5 41.5 L42 44 Z" fill="#f0878d" stroke="none" />
            <path d="M38.5 45.2 Q40.2 47.2 42 45.2 Q43.8 47.2 45.5 45.2" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}

      {/* 12. RED PANDA — squishy cinnamon-berry kawaii red panda hugging striped tail */}
      {id === 'red_panda' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(44, 26)}
          <path
            d="M49 71 C68 73 80 61 77 45 C74 36 65 35 61 43 C58 50 59 58 49 63 Z"
            fill={red}
          />
          <path d="M64 41 C69 42 73 45 75 50" fill="none" stroke={yellow} strokeWidth="4" />
          <path d="M60 52 C66 53 70 57 72 62" fill="none" stroke={yellow} strokeWidth="4" />
          <path d="M55 63 C60 65 63 68 64 71" fill="none" stroke={yellow} strokeWidth="3.6" />
          <path
            d="M49 71 C68 73 80 61 77 45 C74 36 65 35 61 43 C58 50 59 58 49 63 Z"
            fill="none"
          />

          <path
            d="M25 62 C25 50 31 46 40 46 C49 46 55 51 55 62 C55 72 49 77 40 77 C30 77 25 72 25 62 Z"
            fill={red}
          />
          <ellipse cx="40" cy="64" rx="10" ry="10.5" fill="#4f372e" stroke="none" />
          <ellipse cx="31" cy="77" rx="5.8" ry="3.4" fill="#4f372e" transform="rotate(-8 31 77)" />
          <ellipse cx="48" cy="77.5" rx="5.8" ry="3.4" fill="#4f372e" transform="rotate(8 48 77.5)" />
          <path d="M26 56 C20 60 23 66 29 64" fill="#4f372e" />
          <path d="M52 57 C59 59 61 64 53 66" fill="#4f372e" />

          <g transform="rotate(-4 40 34)">
            <path d="M19 27 C16 17 22 12 30 18 Z" fill={cream} />
            <path d="M21 24 C20 19 23.5 17 27.5 20 Z" fill={red} stroke="none" />
            <path d="M60 27 C63 17 57 12 49 18 Z" fill={cream} />
            <path d="M58 24 C59 19 55.5 17 51.5 20 Z" fill={red} stroke="none" />

            <path
              d="M17 36 C17 22 27 16 40 16 C53 16 63 22 63 36 C63 46 53 51 40 51 C27 51 17 46 17 36 Z"
              fill={red}
            />
            <ellipse cx="26" cy="40.5" rx="7" ry="4.8" fill={cream} stroke="none" />
            <ellipse cx="54" cy="40.5" rx="7" ry="4.8" fill={cream} stroke="none" />
            <ellipse cx="40" cy="42" rx="7.5" ry="5.5" fill={cream} stroke="none" />
            <ellipse cx="32" cy="27.5" rx="2.7" ry="1.9" fill={cream} stroke="none" transform="rotate(-12 32 27.5)" />
            <ellipse cx="48" cy="27.5" rx="2.7" ry="1.9" fill={cream} stroke="none" transform="rotate(12 48 27.5)" />
            {renderKawaiiEyes(31.5, 35.5, 48.5, 35.5, 3.05, 0.3, false)}
            <ellipse cx="24" cy="41.5" rx="3.5" ry="2" fill={blush} opacity={blushOpacity} stroke="none" />
            <ellipse cx="56" cy="41.5" rx="3.5" ry="2" fill={blush} opacity={blushOpacity} stroke="none" />
            <ellipse cx="40" cy="39.5" rx="2.7" ry="1.9" fill={ink} stroke="none" />
            <path d="M36.5 42.8 Q40 45.5 43.5 42.8" fill="none" strokeWidth={fine} />
            <path d="M39 44.2 C39 47 42 47 42 44 Z" fill={blush} stroke="none" />
          </g>
        </g>
      )}

      {/* Legacy full-bodied fallbacks in matching kawaii craft */}
      {id === 'turtle' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(44, 26)}
          <ellipse cx="26" cy="69" rx="6.8" ry="4.6" fill="#7ac492" transform="rotate(-12 26 69)" />
          <ellipse cx="53" cy="70" rx="6.8" ry="4.6" fill="#7ac492" transform="rotate(10 53 70)" />
          <path d="M16 63 C15 37 28 27 42 27 C56 27 66 37 65 63 Z" fill={green} />
          <path d="M29 48 L42 37 L55 48 L50 62 L34 62 Z" fill={yellow} opacity="0.65" strokeWidth={fine} />
          <path d="M62 52 C66 42 75 41 78 49 C80 55 75 62 67 61 C63 60 61 56 62 52 Z" fill="#7ac492" />
          {renderKawaiiEyes(68, 49.5, 74.5, 49.5, 2.2, 0.25, true)}
          <path d="M68 55 Q72 57.5 75.5 54.5" fill="none" strokeWidth={fine} />
        </g>
      )}

      {id === 'whale' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 75 Q28 70 44 75 Q60 80 74 74" fill="none" stroke="#9ad0e8" strokeWidth="3.2" />
          <path d="M36 25 C36 15 30 12 25 15 M36 25 C36 15 42 12 47 15" fill="none" stroke={blue} strokeWidth="2.8" />
          <path
            d="M12 53 C12 33 26 25 45 26 C60 27 67 36 67 49 L78 40 L75 58 L65 57 C59 66 47 70 30 69 C17 69 12 62 12 53 Z"
            fill={blue}
          />
          <path d="M16 58 Q30 66 48 60" fill="none" stroke={cream} strokeWidth="2.6" />
          <circle cx="25" cy="46" r="3.2" fill={ink} stroke="none" />
          <circle cx="24" cy="44.8" r="1.3" fill="#ffffff" stroke="none" />
          <ellipse cx="30" cy="51" rx="3.5" ry="2" fill={blush} opacity={blushOpacity} stroke="none" />
        </g>
      )}

      {id === 'cat' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(43, 24)}
          <path d="M54 68 C68 69 76 55 69 43" fill="none" stroke={yellow} strokeWidth="6.5" />
          <path d="M54 68 C68 69 76 55 69 43" fill="none" stroke={ink} strokeWidth={out} />
          <g transform="rotate(-4 42 48)">
            <path d="M26 61 C26 49 33 45 42 45 C51 45 58 50 58 61 C58 71 51 76 42 76 C32 76 26 71 26 61 Z" fill={yellow} />
            <ellipse cx="42" cy="63" rx="9" ry="10" fill={cream} stroke="none" />
            <ellipse cx="34" cy="76" rx="5.2" ry="3.4" fill={cream} />
            <ellipse cx="50" cy="76" rx="5.2" ry="3.4" fill={cream} />
            <path d="M24 29 C21 19 24 12 29 13 L37 22 Z" fill={yellow} />
            <path d="M60 29 C63 19 60 12 55 13 L47 22 Z" fill={yellow} />
            <path d="M20 36 C20 23 29 17 42 17 C55 17 64 23 64 36 C64 46 55 51 42 51 C29 51 20 46 20 36 Z" fill={yellow} />
            {renderKawaiiEyes(33, 36.5, 51, 36.5, 3.1, 0.35, true)}
            <polygon points="40,40 44,40 42,42.3" fill={blush} stroke="none" />
            <path d="M38.5 43.8 Q40.2 46 42 43.8 Q43.8 46 45.5 43.8" fill="none" strokeWidth={fine} />
            <path d="M15 38 H23 M16 42 H23.5 M61 38 H69 M60.5 42 H68" strokeWidth={fine} />
          </g>
        </g>
      )}

      {id === 'sprout' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(44, 24)}
          <g transform="rotate(-4 44 50)">
            <path d="M44 37 C34 17 19 18 19 29 C25 36 35 38 44 37 Z" fill={green} />
            <path d="M44 37 C54 17 69 18 69 29 C63 36 53 38 44 37 Z" fill={green} />
            <path d="M26 42 H62 L58 72 C57 75 31 75 30 72 Z" fill={orange} />
            <rect x="22" y="36" width="44" height="9" rx="4.5" fill={yellow} />
            <ellipse cx="35" cy="76" rx="5.5" ry="3.2" fill={ink} />
            <ellipse cx="53" cy="76" rx="5.5" ry="3.2" fill={ink} />
            {renderKawaiiEyes(36.5, 57, 51.5, 57, 3.0, 0.3, true)}
            <path d="M40.5 62.5 Q44 65.8 47.5 62.5" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}

      {/* Optional cozy storybook jacket so siblings picking the same character (e.g. two dragons!) can tell theirs apart */}
      {jacketId && jacketId !== 'none' && (() => {
        const pal = JACKET_PALETTES[jacketId];
        if (!pal) return null;
        return (
          <g stroke={ink} strokeWidth={out * 0.9} strokeLinecap="round" strokeLinejoin="round">
            {/* Cozy sleeves hugging both sides */}
            <path d="M26 52 C19 54 17 62 21 67 C24 68 27 66 28 63 Z" fill={pal.body} />
            <path d="M58 52 C65 54 67 62 63 67 C60 68 57 66 56 63 Z" fill={pal.body} />
            {/* Main buttoned coat body with open V-collar below chin */}
            <path
              d="M27 51 L35 51 L42 57 L49 51 L57 51 C60 56 60 66 57 72 C53 74.5 47 75 42 75 C37 75 31 74.5 27 72 C24 66 24 56 27 51 Z"
              fill={pal.body}
            />
            {/* Optional horizontal cream stripes for the Striped jacket */}
            {pal.striped && (
              <g stroke="#fff8ec" strokeWidth="2.6" strokeLinecap="butt">
                <line x1="27" y1="60" x2="57" y2="60" />
                <line x1="27" y1="66.5" x2="57" y2="66.5" />
                <line x1="29" y1="72.5" x2="55" y2="72.5" />
              </g>
            )}
            {/* Re-stroke coat silhouette cleanly over stripes */}
            {pal.striped && (
              <path
                d="M27 51 L35 51 L42 57 L49 51 L57 51 C60 56 60 66 57 72 C53 74.5 47 75 42 75 C37 75 31 74.5 27 72 C24 66 24 56 27 51 Z"
                fill="none"
              />
            )}
            {/* Soft folded collar lapels */}
            <path d="M31 50.5 L42 57.5 L35.5 60 L29 54 Z" fill={pal.lapel} />
            <path d="M53 50.5 L42 57.5 L48.5 60 L55 54 Z" fill={pal.lapel} />
            {/* Center seam + 2 cute buttons */}
            <line x1="42" y1="57.5" x2="42" y2="74.5" strokeWidth={fine} />
            <circle cx="38.2" cy="63.5" r="2.1" fill={pal.accent} strokeWidth={1.1} />
            <circle cx="38.2" cy="69.5" r="2.1" fill={pal.accent} strokeWidth={1.1} />
            {/* Tiny pocket patch on right side */}
            <path d="M47 64 H53.5 V69.2 C53.5 70.5 52 71.2 50.25 71.2 C48.5 71.2 47 70.5 47 69.2 Z" fill={pal.trim} strokeWidth={1.2} />
          </g>
        );
      })()}
    </svg>
  );
}
