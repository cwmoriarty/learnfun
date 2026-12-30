import type { ThemeId } from '../types/models';

/**
 * Handcrafted, full-bodied storybook character avatars for learnfun players.
 * Designed on an 88×88 canvas with lively 3/4 asymmetric poses, playful head tilts,
 * organic Bézier silhouettes, thick-contour / fine-detail line hierarchy, warm
 * two-tone shading crescents, and signature storybook props.
 */
export function AvatarCharacter({
  id,
  theme = 'montessori',
  size = 56,
}: {
  id: string;
  theme?: ThemeId;
  size?: number;
}) {
  const kawaii = theme === 'kawaii70s';
  const bauhaus = theme === 'bauhaus';
  const ink = 'var(--ink)';
  const out = bauhaus ? 2.45 : 2.25; // bold storybook outer contour
  const fine = 1.45; // delicate inner detail stroke
  const cream = '#fdf8ee';
  const blush = '#e78277';
  const shade = 'rgba(38, 28, 20, 0.13)';
  const sheen = 'rgba(255, 253, 245, 0.55)';

  // Theme-harmonized warm pigments
  const red = 'var(--piece-red)';
  const blue = 'var(--piece-blue)';
  const yellow = 'var(--piece-yellow)';
  const green = 'var(--piece-green)';
  const purple = 'var(--piece-purple)';
  const orange = 'var(--piece-orange)';

  // Expressive slightly off-center storybook eyes with double catchlights & soft cheeks
  const renderEyes = (
    lx: number,
    ly: number,
    rx: number,
    ry: number,
    r = 2.6,
    lookX = 0.45,
    blushAlways = true
  ) => (
    <g stroke="none">
      <ellipse cx={lx} cy={ly} rx={r * 0.92} ry={r * 1.08} fill={ink} />
      <ellipse cx={rx} cy={ry} rx={r * 0.92} ry={r * 1.08} fill={ink} />
      <circle cx={lx - r * 0.22 + lookX} cy={ly - r * 0.35} r={r * 0.42} fill="#ffffff" />
      <circle cx={rx - r * 0.22 + lookX} cy={ry - r * 0.35} r={r * 0.42} fill="#ffffff" />
      <circle cx={lx + r * 0.35} cy={ly + r * 0.42} r={r * 0.19} fill="#ffffff" opacity="0.85" />
      <circle cx={rx + r * 0.35} cy={ry + r * 0.42} r={r * 0.19} fill="#ffffff" opacity="0.85" />
      {(blushAlways || kawaii) && (
        <>
          <ellipse
            cx={lx - 4.1}
            cy={ly + 4.0}
            rx={kawaii ? 3.5 : 2.9}
            ry={kawaii ? 2.0 : 1.6}
            fill={blush}
            opacity={kawaii ? 0.62 : 0.42}
          />
          <ellipse
            cx={rx + 4.1}
            cy={ry + 4.0}
            rx={kawaii ? 3.5 : 2.9}
            ry={kawaii ? 2.0 : 1.6}
            fill={blush}
            opacity={kawaii ? 0.62 : 0.42}
          />
        </>
      )}
    </g>
  );

  const ground = (cx = 43, rx = 24) => (
    <ellipse cx={cx} cy="79.5" rx={rx} ry="4.2" fill={ink} opacity="0.11" />
  );

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 88 88"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {/* 1. RACCOON — mischievous 3/4 stance, head tilted, hugging a golden acorn, sweeping ringed tail */}
      {id === 'raccoon' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(43, 25)}
          {/* Sweeping fluffy ringed tail curving high on the right */}
          <path
            d="M52 67 C68 68 80 56 77 41 C75 31 66 28 61 36 C58 41 60 51 50 56 Z"
            fill="#9b958b"
          />
          <path d="M64 34 C69 35 74 39 76 44" fill="none" stroke="#3c3732" strokeWidth="4.4" />
          <path d="M61 46 C66 47 71 51 73 56" fill="none" stroke="#3c3732" strokeWidth="4.4" />
          <path d="M56 57 C61 59 64 62 65 65" fill="none" stroke="#3c3732" strokeWidth="3.8" />
          <path
            d="M52 67 C68 68 80 56 77 41 C75 31 66 28 61 36 C58 41 60 51 50 56 Z"
            fill="none"
          />

          {/* Organic pear-shaped 3/4 body leaning slightly left */}
          <path
            d="M23 58 C23 44 30 39 39 39 C49 39 56 46 56 60 C56 71 49 76 38 76 C28 76 23 69 23 58 Z"
            fill="#9b958b"
          />
          <path
            d="M47 44 C53 50 54 67 44 74 C52 73 56 67 56 60 C56 51 52 46 47 44 Z"
            fill={shade}
            stroke="none"
          />
          {/* Cozy warm cream tummy */}
          <path
            d="M28 57 C28 49 33 46 39 46 C44 46 48 51 48 60 C48 68 43 72 37 72 C31 72 28 66 28 57 Z"
            fill="#e5dfd3"
            stroke="none"
          />
          {/* Stepping dark feet (asymmetric) */}
          <ellipse cx="29" cy="75.5" rx="6.5" ry="3.8" fill="#413c37" transform="rotate(-7 29 75.5)" />
          <ellipse cx="47" cy="76" rx="6.2" ry="3.6" fill="#413c37" transform="rotate(9 47 76)" />

          {/* Left paw holding a little shiny golden acorn! */}
          <path d="M25 53 C18 54 17 61 24 63 C28 64 31 61 31 58" fill="#413c37" />
          <g transform="translate(20 55) rotate(-18)">
            <path d="M-4.5 -1 C-4.5 5 -2 8 0 8.5 C2 8 4.5 5 4.5 -1 Z" fill={yellow} strokeWidth={fine} />
            <path d="M-5.5 -1 C-5.5 -5 -2.5 -6 0 -6 C2.5 -6 5.5 -5 5.5 -1 Z" fill={orange} strokeWidth={fine} />
            <path d="M0 -6 V-9" strokeWidth={fine} />
          </g>
          {/* Right paw tucked happily on belly */}
          <path d="M51 52 C55 57 52 63 45 62 C41 61 42 56 46 54" fill="#413c37" />

          {/* Playfully tilted head (+5°) */}
          <g transform="rotate(5 39 33)">
            {/* Organic rounded ears */}
            <path d="M22 26 C18 17 24 12 31 18 Z" fill="#7d776e" />
            <path d="M23.5 23 C21.5 18 25 15.5 29 19 Z" fill={cream} stroke="none" />
            <path d="M54 25 C58 16 51 11 45 18 Z" fill="#7d776e" />
            <path d="M52.5 22 C54.5 17 51 14.5 47 19 Z" fill={cream} stroke="none" />
            {/* Cheek-tufted raccoon head */}
            <path
              d="M20 34 C19 24 27 17 39 17 C51 17 59 24 58 34 C59 38 56 43 51 44 C46 46 32 46 27 44 C22 43 19 38 20 34 Z"
              fill="#9b958b"
            />
            {/* Forehead tuft & paper sheen */}
            <path d="M36 17 L39 13.5 L42 17.5" fill="#9b958b" strokeWidth={fine} />
            {/* Bandit mask (curved organically) */}
            <path
              d="M21 32 C22 26 30 25 35.5 29.5 L38.5 32 L41.5 29.5 C47 25 55 26 56 32 C56 38 49 40 43 37.5 L38.5 35.5 L34 37.5 C28 40 21 38 21 32 Z"
              fill="#3c3732"
              stroke="none"
            />
            {/* Fluffy cream muzzle */}
            <path
              d="M29 38 C29 34 34 32.5 38.5 32.5 C43 32.5 48 34 48 38 C48 42.5 43.5 45 38.5 45 C33.5 45 29 42.5 29 38 Z"
              fill={cream}
              stroke="none"
            />
            {/* Bright curious eyes inside mask */}
            <g stroke="none">
              <circle cx="30.5" cy="32.5" r="3.1" fill="#ffffff" />
              <circle cx="46.5" cy="32.5" r="3.1" fill="#ffffff" />
              <circle cx="31.2" cy="32.5" r="1.8" fill={ink} />
              <circle cx="47.2" cy="32.5" r="1.8" fill={ink} />
              <circle cx="30.5" cy="31.6" r="0.7" fill="#ffffff" />
              <circle cx="46.5" cy="31.6" r="0.7" fill="#ffffff" />
            </g>
            {/* Cheeky tilted smile & shiny dark nose */}
            <ellipse cx="38.5" cy="36.8" rx="3.1" ry="2.2" fill={ink} stroke="none" />
            <ellipse cx="37.7" cy="36.1" rx="1.0" ry="0.6" fill="#ffffff" opacity="0.55" stroke="none" />
            <path d="M35 40.5 Q39 43.2 42.8 39.8" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}

      {/* 2. PENGUIN — joyful mid-waddle tilt, waving flipper, fluttering knit scarf */}
      {id === 'penguin' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(44, 24)}
          {/* Asymmetric waddling webbed feet (left lifted mid-step!) */}
          <path d="M27 72 C22 72 20 76 26 77.5 C31 78.5 36 76.5 35 73 Z" fill={orange} transform="rotate(-14 28 75)" />
          <path d="M47 73 C44 77 49 79.5 55 78.5 C61 77.5 60 73 54 72.5 Z" fill={orange} transform="rotate(6 52 75)" />

          {/* Tilted waddling body (-5°) */}
          <g transform="rotate(-5 44 48)">
            {/* Left flipper waving happily up! */}
            <path d="M24 44 C13 38 10 29 17 27 C22 26 26 34 27 42 Z" fill="#324860" />
            {/* Right flipper out for waddle balance */}
            <path d="M62 47 C72 51 73 61 66 63 C61 64 59 57 60 51 Z" fill="#324860" />

            {/* Plump organic teardrop penguin torso */}
            <path
              d="M23 48 C22 24 30 13 44 13 C58 13 65 24 65 48 C65 65 57 75 44 75 C31 75 23 65 23 48 Z"
              fill="#324860"
            />
            {/* Soft dark slate shadow along right flank */}
            <path
              d="M55 21 C61 30 62 63 50 73 C59 71 65 62 65 48 C65 32 61 24 55 21 Z"
              fill={shade}
              stroke="none"
            />
            {/* Glossy top head sheen */}
            <path d="M35 18 Q44 15 53 19" fill="none" stroke={sheen} strokeWidth="2.4" />

            {/* Scalloped warm cream face & chubby tummy */}
            <path
              d="M43 27 C39 22 31 23 30 30 C29.5 35 32 38 29 46 C26 55 30 71 44 71 C58 71 61 55 58 46 C55 38 57 35 56 30 C55 23 47 22 43 27 Z"
              fill={cream}
              stroke="none"
            />
            {/* Subtle belly blush shadow */}
            <path
              d="M32 63 Q44 72 56 63 C54 69 49 71 44 71 C38 71 34 68 32 63 Z"
              fill="rgba(210, 195, 170, 0.35)"
              stroke="none"
            />

            {renderEyes(36.5, 31, 50.5, 31, 2.7, 0.4, true)}

            {/* Rounded cheerful golden beak with gentle smile notch */}
            <path
              d="M38.5 35.5 Q43.5 33.5 48.5 35.5 Q44 42.5 38.5 35.5 Z"
              fill={yellow}
            />
            <path d="M40.5 36.2 Q43.5 38 46.5 36.2" fill="none" strokeWidth={fine} />

            {/* Cozy knit scarf with fluttering notched tail */}
            <path
              d="M27 44 Q44 50 61 44 C61 48 59 51 55 51 Q44 54 32 51 C28 50 27 47 27 44 Z"
              fill={green}
            />
            <path
              d="M50 48 C54 53 56 60 54 65 L49 62 L46 65 C46 58 46 53 45 49 Z"
              fill={green}
            />
            <path d="M36 48.5 V51.5 M44 49.5 V52.5" fill="none" stroke={cream} strokeWidth="1.4" opacity="0.65" />
          </g>
        </g>
      )}

      {/* 3. FOX — graceful 3/4 seated curl, huge plush tail wrapping front paws, cozy sly grin */}
      {id === 'fox' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(45, 27)}
          {/* Lush oversized bushy tail curving behind & sweeping into foreground */}
          <path
            d="M49 71 C69 73 82 59 77 42 C74 33 65 32 62 41 C60 48 59 56 49 61 Z"
            fill={orange}
          />
          <path
            d="M77 42 C74 33 65 32 62 41 C66 44 72 45 77 44 Z"
            fill={cream}
            stroke="none"
          />
          <path
            d="M49 71 C69 73 82 59 77 42 C74 33 65 32 62 41 C60 48 59 56 49 61 Z"
            fill="none"
          />

          {/* Graceful seated 3/4 body */}
          <path
            d="M23 61 C23 45 30 40 40 40 C50 40 56 47 56 61 C56 72 50 76 39 76 C28 76 23 71 23 61 Z"
            fill={orange}
          />
          {/* Fluffy scalloped cream bib */}
          <path
            d="M31 45 Q39 42 47 45 C49 55 45 64 41 67 L39 64 L36 68 C31 63 29 55 31 45 Z"
            fill={cream}
            stroke="none"
          />
          {/* Dainty dark paws tucked asymmetrically */}
          <ellipse cx="32" cy="75" rx="5.4" ry="3.6" fill="#3a2c24" transform="rotate(-8 32 75)" />
          <ellipse cx="45" cy="75.5" rx="5.4" ry="3.6" fill="#3a2c24" transform="rotate(6 45 75.5)" />
          <path d="M27 56 C24 62 27 67 33 66" fill="#3a2c24" />

          {/* Playfully tilted fox head (-6°) */}
          <g transform="rotate(-6 39 32)">
            {/* Big expressive ears (left slightly more perked) */}
            <path d="M21 29 C19 19 22 10 26 9 C31 12 35 18 36 22 Z" fill={orange} />
            <path d="M24 25 C23.5 19 25 14 27 13.5 C30 16 32 20 33 22 Z" fill={cream} stroke="none" />
            <path d="M56 30 C60 21 59 12 54 11 C49 14 45 19 44 23 Z" fill={orange} />
            <path d="M53.5 26 C55.5 21 55 16 53 15.5 C50 17.5 48 21 47 23 Z" fill={cream} stroke="none" />

            {/* Tapered storybook fox face with cheek ruffs */}
            <path
              d="M19 32 C19 22 28 18 39 18 C50 18 59 22 59 32 C61 36 56 41 51 42 C46 45 43 47 39 47 C35 47 32 45 27 42 C22 41 17 36 19 32 Z"
              fill={orange}
            />
            {/* Organic cream cheek swoops */}
            <path d="M19.5 34 C24 33 30 35 39 46 C29 46 21 40 19.5 34 Z" fill={cream} stroke="none" />
            <path d="M58.5 34 C54 33 48 35 39 46 C49 46 57 40 58.5 34 Z" fill={cream} stroke="none" />
            <path d="M36 18 L39 15 L42 18.5" fill={orange} strokeWidth={fine} />

            {renderEyes(32, 31.5, 46, 31.5, 2.5, 0.55, true)}
            {/* Delicate whiskers */}
            <path d="M16 36 L22 36.5 M17 40 L23 39.5 M62 36 L56 36.5 M61 40 L55 39.5" fill="none" strokeWidth={fine} opacity="0.65" />
            <ellipse cx="39" cy="39" rx="3" ry="2.2" fill={ink} stroke="none" />
            <path d="M35.5 42.2 Q39 44.8 42.8 41.8" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}

      {/* 4. DRAGON — plucky 3/4 strutting baby dragon puffing a tiny star spark */}
      {id === 'dragon' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(41, 25)}
          {/* Curled dynamic dragon tail with flame-orange spade tip */}
          <path d="M50 67 C64 69 75 59 73 46 C72 41 68 40 66 43" fill="none" stroke={green} strokeWidth="7.5" />
          <path d="M50 67 C64 69 75 59 73 46" fill="none" stroke={ink} strokeWidth={out} />
          <path d="M71 37 C76 41 77 47 71 49 C66 47 67 41 71 37 Z" fill={orange} />

          {/* Asymmetric scalloped little wings */}
          <path d="M26 44 C12 33 8 44 14 52 C18 49 21 52 25 50 Z" fill={yellow} />
          <path d="M52 42 C66 31 71 41 65 50 C60 47 57 50 53 48 Z" fill={yellow} />

          {/* Plump 3/4 leaning torso */}
          <path
            d="M23 56 C23 41 30 37 40 37 C50 37 56 44 56 58 C56 70 49 75 39 75 C29 75 23 68 23 56 Z"
            fill={green}
          />
          <path
            d="M48 43 C54 50 53 67 44 73 C51 73 56 67 56 58 C56 49 52 44 48 43 Z"
            fill={shade}
            stroke="none"
          />
          {/* Ribbed cream dragon belly */}
          <path
            d="M29 56 C29 47 34 45 39 45 C45 45 49 50 49 59 C49 68 44 72 38 72 C32 72 29 66 29 56 Z"
            fill={cream}
            stroke="none"
          />
          <path d="M31 53 Q39 55 47 53 M30 60 Q39 62 48 60 M32 67 Q39 68.5 46 67" fill="none" stroke={yellow} strokeWidth="1.6" />

          {/* Strutting feet & expressive arms (one raised!) */}
          <ellipse cx="30" cy="75" rx="6.2" ry="3.8" fill={green} transform="rotate(-10 30 75)" />
          <ellipse cx="49" cy="75.5" rx="6" ry="3.6" fill={green} transform="rotate(8 49 75.5)" />
          <path d="M24 50 C17 48 16 42 22 41" fill={green} />
          <path d="M53 51 C59 54 58 60 52 59" fill={green} />

          {/* Tilted head (+4°) with curved horns & tiny golden puff spark */}
          <g transform="rotate(4 39 29)">
            {/* Curved cream horns */}
            <path d="M28 21 C24 14 25 9 29 10 C31 13 33 16 34 19 Z" fill={cream} />
            <path d="M49 21 C53 14 52 9 48 10 C46 13 44 16 43 19 Z" fill={cream} />
            {/* Dorsal spine crest */}
            <polygon points="39,14 42,19 36,19" fill={yellow} strokeWidth={fine} />
            {/* Dragon head */}
            <path
              d="M22 31 C22 21 29 17 39 17 C49 17 56 21 56 31 C56 39 48 44 39 44 C30 44 22 39 22 31 Z"
              fill={green}
            />
            <ellipse cx="39" cy="36.5" rx="10.5" ry="6" fill="#4f9470" stroke="none" />
            {renderEyes(32, 28, 45.5, 28, 2.7, 0.5, true)}
            <circle cx="35.5" cy="35" r="1.3" fill={ink} stroke="none" />
            <circle cx="42.5" cy="35" r="1.3" fill={ink} stroke="none" />
            <path d="M33.5 39 Q39 43 44.5 38.8" fill="none" strokeWidth={fine} />
          </g>
          {/* Cute warm star puff floating by snout */}
          <path
            d="M14 25 L15.5 28.5 L19 30 L15.5 31.5 L14 35 L12.5 31.5 L9 30 L12.5 28.5 Z"
            fill={yellow}
            stroke={orange}
            strokeWidth="1.2"
          />
        </g>
      )}

      {/* 5. SPARKY — mid-hop electric critter leaning playfully with crackling lightning tail */}
      {id === 'sparky' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(42, 21)}
          {/* Dynamic lightning bolt tail */}
          <path
            d="M50 61 L61 52 L56 46 L72 32 L78 39 L65 50 L70 55 L52 68 Z"
            fill={yellow}
          />
          <path d="M50 61 L58 55 L59 62 L52 68 Z" fill={orange} stroke="none" />
          <path d="M50 61 L61 52 L56 46 L72 32 L78 39 L65 50 L70 55 L52 68 Z" fill="none" />

          {/* Mid-bounce tilted body (-7°) */}
          <g transform="rotate(-7 40 48)">
            {/* Back foot kicking back, front foot poised */}
            <ellipse cx="30" cy="72" rx="6" ry="3.5" fill="#f2ca4e" transform="rotate(-18 30 72)" />
            <ellipse cx="48" cy="73" rx="6" ry="3.5" fill="#f2ca4e" transform="rotate(14 48 73)" />
            {/* Plump teardrop torso */}
            <path
              d="M24 56 C23 41 30 35 40 35 C50 35 56 42 56 56 C56 68 49 73 40 73 C31 73 24 68 24 56 Z"
              fill="#f2ca4e"
            />
            <ellipse cx="40" cy="59" rx="9" ry="10" fill="#fef3bf" stroke="none" />
            {/* Asymmetric waving paws */}
            <path d="M26 48 C19 45 19 39 25 40" fill="#f2ca4e" />
            <path d="M53 50 C59 53 58 59 52 58" fill="#f2ca4e" />

            {/* Expressive asymmetric ears — left tall, right bent playfully outward! */}
            <path d="M27 25 C21 16 17 8 20 7 C25 10 31 15 34 21 Z" fill="#f2ca4e" />
            <path d="M19 10 C18 7.5 19.5 7 20.5 7.5 C23.5 9.5 26 11.5 27.5 13.5 C24 14 21 13 19 10 Z" fill={ink} stroke="none" />
            <path d="M51 24 C59 17 67 16 68 19 C64 24 58 28 52 29 Z" fill="#f2ca4e" />
            <path d="M62 17.5 C65.5 16.8 67.5 17.5 68 19 C66 21.5 63.5 23.5 61 24.5 C61 21.5 61 19.5 62 17.5 Z" fill={ink} stroke="none" />

            {/* Round lively head */}
            <path
              d="M24 31 C24 21 31 16 40 16 C49 16 56 21 56 31 C56 39 49 44 40 44 C31 44 24 39 24 31 Z"
              fill="#f2ca4e"
            />
            {/* Rosy electric spark cheeks */}
            <circle cx="28" cy="35" r="3.8" fill={red} stroke="none" />
            <circle cx="52" cy="35" r="3.8" fill={red} stroke="none" />
            {renderEyes(34, 29.5, 46, 29.5, 2.7, 0.45, false)}
            <circle cx="40" cy="33" r="1.3" fill={ink} stroke="none" />
            <path d="M36 36.2 Q38 38.6 40 36.2 Q42 38.6 44 36.2" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}

      {/* 6. MOSSY — cozy 3/4 botanical critter with blooming tilted crown bud & leaf cape */}
      {id === 'mossy' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(44, 27)}
          {/* Asymmetric lush sprouting leaf crown + tilted sunlit bud */}
          <path d="M45 27 C37 13 22 12 20 21 C26 27 36 29 45 27 Z" fill={green} />
          <path d="M25 20 Q34 21 42 25" fill="none" stroke={cream} strokeWidth={fine} opacity="0.55" />
          <path d="M47 26 C57 15 69 17 70 25 C64 30 55 30 47 26 Z" fill={green} />
          <path d="M46 25 C45 18 47 13 51 11" fill="none" stroke={green} strokeWidth="3.2" />
          <path d="M46 14 C46 8 54 7 56 13 C57 18 52 21 48 19 C45 18 45 16 46 14 Z" fill={yellow} />
          <circle cx="51.5" cy="13.5" r="2.2" fill={red} stroke="none" />

          {/* Plump 3/4 sturdy plant critter body */}
          <path
            d="M21 56 C21 41 31 35 45 35 C59 35 68 43 67 56 C66 67 57 73 44 73 C30 73 21 67 21 56 Z"
            fill="#80c68c"
          />
          <path
            d="M57 42 C64 49 63 65 51 71 C60 70 66 64 67 56 C67 48 63 44 57 42 Z"
            fill={shade}
            stroke="none"
          />
          <ellipse cx="42" cy="60" rx="13" ry="9" fill="#def2d7" stroke="none" />
          {/* Organic leaf-freckle spots */}
          <ellipse cx="59" cy="52" rx="3.5" ry="2.6" fill={green} stroke="none" opacity="0.6" transform="rotate(-15 59 52)" />
          <circle cx="54" cy="45" r="2.1" fill={green} stroke="none" opacity="0.55" />

          {/* Four asymmetric stepping feet */}
          <path d="M24 64 C23 71 26 76 31 76 C35 76 36 71 34 65 Z" fill="#63ab70" />
          <path d="M51 64 C52 71 55 76 60 76 C64 76 65 71 62 65 Z" fill="#63ab70" />
          <ellipse cx="41" cy="73.5" rx="4.5" ry="3.2" fill="#80c68c" />

          {/* Tilted big friendly head (-4°) */}
          <g transform="rotate(-4 39 39)">
            <path
              d="M20 40 C20 29 29 24 40 24 C51 24 58 30 58 40 C58 49 50 54 39 54 C28 54 20 49 20 40 Z"
              fill="#80c68c"
            />
            {renderEyes(31.5, 38, 45.5, 38, 2.8, 0.55, true)}
            <path d="M33 44.5 Q39 49.5 45.5 44" fill="none" strokeWidth="1.9" />
          </g>
        </g>
      )}

      {/* 7. BUBBLES — playful water axolotl waving with swaying coral gills & floating bubbles */}
      {id === 'bubbles' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(43, 24)}
          {/* Translucent wavy fin tail */}
          <path
            d="M52 65 C68 67 78 55 74 44 C70 39 64 43 62 49 C59 54 55 57 49 58 Z"
            fill="#7cc7e4"
          />
          <path d="M54 62 Q66 59 71 48" fill="none" stroke="#d9eef8" strokeWidth="2.2" />

          {/* Gently tilted floating body (+5°) */}
          <g transform="rotate(5 42 46)">
            {/* Swaying feathery coral water-gills (organic curved fronds!) */}
            <path d="M24 27 C17 24 13 21 12 20 M22 32 C16 32 12 31 10 31 M24 37 C17 39 14 41 12 42" fill="none" stroke={red} strokeWidth="4" />
            <path d="M58 26 C65 22 69 20 71 19 M60 31 C66 30 70 30 72 30 M58 36 C65 37 69 39 71 40" fill="none" stroke={red} strokeWidth="4" />

            {/* Plump upright body */}
            <path
              d="M25 57 C25 43 32 39 41 39 C51 39 57 45 57 58 C57 69 50 75 41 75 C32 75 25 69 25 57 Z"
              fill={blue}
            />
            <ellipse cx="41" cy="60" rx="10" ry="11.5" fill="#dff2fb" stroke="none" />

            {/* Asymmetric waving left arm & cozy right arm */}
            <path d="M26 49 C18 44 17 37 23 37 C26 37 28 42 28 46" fill={blue} />
            <path d="M55 52 C62 55 61 61 55 60" fill={blue} />
            <ellipse cx="33" cy="75" rx="6" ry="3.6" fill={blue} transform="rotate(-10 33 75)" />
            <ellipse cx="50" cy="75" rx="6" ry="3.6" fill={blue} transform="rotate(10 50 75)" />

            {/* Expressive head */}
            <path
              d="M23 33 C23 22 31 17 41 17 C51 17 59 22 59 33 C59 41 51 46 41 46 C31 46 23 41 23 33 Z"
              fill="#62add4"
            />
            {/* Water drop forehead shimmer */}
            <path d="M41 21 C38.5 24.5 38.5 27 41 27 C43.5 27 43.5 24.5 41 21 Z" fill="#dff2fb" stroke="none" />
            {renderEyes(34, 33, 48, 33, 2.8, 0.45, true)}
            <path d="M35.5 39 Q41 43.5 46.5 38.5" fill="none" strokeWidth={fine} />
          </g>

          {/* Two glistening storybook water bubbles floating near waving paw */}
          <circle cx="15" cy="24" r="4" fill="#dff2fb" stroke={blue} strokeWidth={fine} />
          <circle cx="14" cy="22.8" r="1.1" fill="#ffffff" stroke="none" />
          <circle cx="11" cy="14" r="2.3" fill="#dff2fb" stroke={blue} strokeWidth="1.2" />
        </g>
      )}

      {/* 8. EMBER — cheeky fire cub leaning playfully with lively two-tone tail flame */}
      {id === 'ember' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(41, 25)}
          {/* Sweeping tail with dynamic curved flame */}
          <path d="M49 66 C62 67 71 58 69 45" fill="none" stroke={orange} strokeWidth="7" />
          <path d="M49 66 C62 67 71 58 69 45" fill="none" stroke={ink} strokeWidth={out} />
          <path
            d="M69 22 C73 29 79 34 76 42 C74 47 65 48 63 42 C61 36 66 31 69 22 Z"
            fill={red}
          />
          <path
            d="M69 30 C72 35 74 40 70 43.5 C66 43.5 65 38 69 30 Z"
            fill={yellow}
            stroke="none"
          />

          {/* Playfully tilted fire-cub stance (-5°) */}
          <g transform="rotate(-5 39 48)">
            <path
              d="M23 56 C23 42 30 37 39 37 C48 37 54 43 54 57 C54 69 48 74 39 74 C30 74 23 68 23 56 Z"
              fill={orange}
            />
            <ellipse cx="38" cy="59" rx="9.5" ry="11.5" fill="#fef0c7" stroke="none" />
            {/* One paw playfully raised, one resting */}
            <path d="M24 49 C16 45 16 39 22 40" fill={orange} />
            <path d="M51 51 C57 54 56 60 50 59" fill={orange} />
            <ellipse cx="30" cy="74" rx="5.8" ry="3.6" fill={orange} transform="rotate(-8 30 74)" />
            <ellipse cx="47" cy="74.5" rx="5.8" ry="3.6" fill={orange} transform="rotate(8 47 74.5)" />

            {/* Flame-tufted ears */}
            <path d="M24 27 C20 18 22 11 26 11 C30 14 33 18 35 21 Z" fill={orange} />
            <path d="M54 27 C57 18 55 11 51 11 C47 14 44 18 42 21 Z" fill={orange} />

            {/* Head */}
            <path
              d="M22 31 C22 21 29 17 39 17 C49 17 56 21 56 31 C56 39 48 44 39 44 C30 44 22 39 22 31 Z"
              fill={orange}
            />
            {/* Wild curved forehead flame tuft */}
            <path d="M36 20 C35 13 39 9 41 12 C42 15 44 17 42 21 Z" fill={yellow} strokeWidth={fine} />
            {renderEyes(32, 30.5, 45.5, 30.5, 2.7, 0.55, true)}
            {/* Playful little fang-grin */}
            <path d="M34 36.5 Q39 41 44 36.2" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}

      {/* 9. OWL — cozy perched owl leaning on a curved birch twig with a tiny red book */}
      {id === 'owl' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {/* Natural curved birch branch & little leaf */}
          <path d="M12 76 Q44 70 76 75" fill="none" stroke="#8a6544" strokeWidth="5.2" />
          <path d="M12 76 Q44 70 76 75" fill="none" stroke={ink} strokeWidth="1.6" />
          <path d="M68 73 C73 66 80 65 81 71 C77 74 72 75 68 73 Z" fill={green} strokeWidth={fine} />

          {/* Tilted cozy perched owl (+4°) */}
          <g transform="rotate(4 44 46)">
            {/* Plump feathered body with feathery ear tufts */}
            <path
              d="M23 18 C27 17 31 20 34 22 Q44 20 54 22 C57 20 61 17 65 18 C65 25 63 31 64 49 C64 64 55 72 44 72 C33 72 24 64 24 49 C25 31 23 25 23 18 Z"
              fill={purple}
            />
            <path
              d="M55 28 C61 36 62 60 51 69 C58 68 64 61 64 49 C64 38 60 32 55 28 Z"
              fill={shade}
              stroke="none"
            />
            {/* Left wing tucked, right wing holding a tiny crimson storybook! */}
            <path d="M24 42 C16 49 17 61 26 64 C28 56 27 48 24 42 Z" fill="#5e3e63" />
            <path d="M63 42 C72 47 72 58 63 62 C61 55 61 48 63 42 Z" fill="#5e3e63" />

            {/* Soft scalloped cream chest */}
            <path
              d="M31 55 C31 46 37 44 44 44 C51 44 57 46 57 55 C57 65 51 70 44 70 C37 70 31 65 31 55 Z"
              fill={cream}
              stroke="none"
            />
            <path
              d="M36 53 Q38.5 55.8 41 53 M47 53 Q49.5 55.8 52 53 M41.5 60 Q44 62.8 46.5 60"
              fill="none"
              stroke={purple}
              strokeWidth="1.6"
              opacity="0.7"
            />

            {/* Big storybook facial discs */}
            <circle cx="35.5" cy="34.5" r="8.5" fill={cream} />
            <circle cx="52.5" cy="34.5" r="8.5" fill={cream} />
            {renderEyes(35.5, 34.5, 52.5, 34.5, 3.0, 0.4, false)}
            {/* Warm golden beak */}
            <path d="M41 37.5 Q44 35.5 47 37.5 L44 44.5 Z" fill={yellow} />

            {/* Tiny red book tucked under right wing */}
            <g transform="translate(65 56) rotate(12)">
              <rect x="-6" y="-8" width="12" height="15" rx="2" fill={red} strokeWidth={fine} />
              <line x1="-2.5" y1="-8" x2="-2.5" y2="7" stroke={cream} strokeWidth="1.4" />
            </g>
          </g>

          {/* Gripping orange owl toes wrapped around twig */}
          <path d="M35 71 V76 M38 71 V76 M49 71 V76 M52 71 V76" stroke={orange} strokeWidth="2.8" />
        </g>
      )}

      {/* 10. BEAR — cozy seated bear cub leaning slightly with a golden honey dipper */}
      {id === 'bear' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(44, 27)}
          {/* Tilted cozy body (-4°) */}
          <g transform="rotate(-4 44 50)">
            {/* Plump pear bear torso */}
            <path
              d="M22 57 C22 42 31 38 44 38 C57 38 66 44 66 58 C66 71 57 76 44 76 C31 76 22 70 22 57 Z"
              fill="#ae7b4f"
            />
            <path
              d="M56 44 C63 51 62 68 51 74 C60 73 66 67 66 58 C66 50 61 46 56 44 Z"
              fill={shade}
              stroke="none"
            />
            <ellipse cx="44" cy="60" rx="12" ry="12" fill="#ebd2b0" stroke="none" />

            {/* Sitting paws with cream toe pads */}
            <ellipse cx="30" cy="72" rx="7.8" ry="5.8" fill="#ae7b4f" transform="rotate(-14 30 72)" />
            <ellipse cx="30" cy="72.5" rx="4.0" ry="2.8" fill="#ebd2b0" stroke="none" transform="rotate(-14 30 72.5)" />
            <ellipse cx="58" cy="72.5" rx="7.8" ry="5.8" fill="#ae7b4f" transform="rotate(14 58 72.5)" />
            <ellipse cx="58" cy="73" rx="4.0" ry="2.8" fill="#ebd2b0" stroke="none" transform="rotate(14 58 73)" />

            {/* Left arm resting, right arm holding a cute golden honey dipper! */}
            <path d="M24 49 C17 52 17 59 24 60" fill="#ae7b4f" />
            <path d="M62 49 C69 47 71 41 66 38" fill="#ae7b4f" />
            <g transform="translate(70 36) rotate(26)">
              <line x1="0" y1="6" x2="0" y2="-8" stroke="#8a5a32" strokeWidth="2.6" />
              <ellipse cx="0" cy="-10" rx="4.5" ry="5.5" fill={yellow} strokeWidth={fine} />
              <path d="M-3.5 -10 H3.5 M-3 -7.5 H3" stroke={orange} strokeWidth="1.2" />
            </g>

            {/* Round plush ears */}
            <circle cx="28" cy="19" r="7.2" fill="#ae7b4f" />
            <circle cx="28.5" cy="19.5" r="3.6" fill="#ebd2b0" stroke="none" />
            <circle cx="60" cy="19.5" r="7.2" fill="#ae7b4f" />
            <circle cx="59.5" cy="20" r="3.6" fill="#ebd2b0" stroke="none" />

            {/* Head with tiny top fur tuft */}
            <path
              d="M27 31 C27 20 35 15 44 15 C53 15 61 20 61 31 C61 40 53 46 44 46 C35 46 27 40 27 31 Z"
              fill="#ae7b4f"
            />
            <path d="M41 15 L44 11.5 L47 15.5" fill="#ae7b4f" strokeWidth={fine} />
            <ellipse cx="44" cy="36.5" rx="8.8" ry="6.4" fill="#ebd2b0" stroke="none" />
            {renderEyes(37, 29.5, 51, 29.5, 2.5, 0.35, true)}
            <ellipse cx="44" cy="34.2" rx="3.4" ry="2.4" fill={ink} stroke="none" />
            <path d="M40.5 38.5 Q44 41.5 48 38.2" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}

      {/* 11. RABBIT — bouncy bunny with ONE charming bent floppy ear & clover sprig */}
      {id === 'rabbit' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(42, 23)}
          {/* Fluffy scalloped cotton puff tail */}
          <path
            d="M56 64 C61 59 68 62 67 68 C66 74 59 75 55 71 Z"
            fill="#ffffff"
          />

          {/* Bouncy tilted stance (+5°) */}
          <g transform="rotate(5 42 50)">
            {/* Left ear tall & perky */}
            <path
              d="M32 27 C27 16 28 5 33 5 C39 5 41 15 39 26 Z"
              fill={cream}
            />
            <path d="M33.5 23 C31 16 31.5 9 34 9 C36.5 9 37.5 15 36.5 23 Z" fill="#f0b0ae" stroke="none" />
            {/* Right ear charmingly bent / flopped sideways! */}
            <path
              d="M47 26 C52 15 62 12 66 19 C69 24 66 32 61 31 C57 30 56 24 52 24 Z"
              fill={cream}
            />
            <path d="M51 23 C56 17 62 17 63 22 C63.5 25 61 27 59 26 C56 25 54 22 51 23 Z" fill="#f0b0ae" stroke="none" />

            {/* Organic pear bunny body */}
            <path
              d="M25 59 C25 45 32 41 42 41 C52 41 58 47 58 60 C58 71 51 76 41 76 C31 76 25 70 25 59 Z"
              fill={cream}
            />
            <ellipse cx="41" cy="62" rx="9.5" ry="10" fill="#ffffff" stroke="none" />

            {/* Little hopping hind feet */}
            <ellipse cx="31" cy="75.5" rx="7.2" ry="3.6" fill={cream} transform="rotate(-10 31 75.5)" />
            <ellipse cx="51" cy="75.5" rx="7" ry="3.6" fill={cream} transform="rotate(8 51 75.5)" />
            {/* Soft side paws holding a tiny green clover sprig */}
            <path d="M27 52 C22 54 22 60 28 60" fill={cream} />
            <path d="M55 52 C60 55 59 61 53 60" fill={cream} />
            <path d="M24 55 L19 47" stroke={green} strokeWidth="1.9" />
            <circle cx="17.5" cy="45.5" r="2.7" fill={green} strokeWidth="1.25" />
            <circle cx="21.2" cy="44.5" r="2.5" fill={green} strokeWidth="1.25" />
            <circle cx="19.2" cy="42.2" r="2.2" fill={green} strokeWidth="1.25" />

            {/* Sweet plump head */}
            <path
              d="M26 36 C26 26 33 22 42 22 C51 22 58 26 58 36 C58 44 51 49 42 49 C33 49 26 44 26 36 Z"
              fill={cream}
            />
            {renderEyes(35.5, 35, 48, 35, 2.5, 0.45, true)}
            <path d="M39.5 39 Q42 38 44.5 39 L42 42 Z" fill="#e57d7b" stroke="none" />
            <path d="M38.5 43.2 Q40.2 45 42 43.2 Q43.8 45 45.5 43.2" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}

      {/* 12. RED PANDA — adorable 3/4 tail-hugger with fluffy cheek ruffs & cheeky smile */}
      {id === 'red_panda' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(44, 27)}
          {/* Huge plush striped rust-and-amber tail swooping around front! */}
          <path
            d="M48 68 C67 70 80 58 76 42 C73 33 64 32 60 40 C57 47 58 55 48 60 Z"
            fill={red}
          />
          <path d="M64 38 C69 39 73 42 75 47" fill="none" stroke={yellow} strokeWidth="4" />
          <path d="M60 49 C66 50 70 54 72 59" fill="none" stroke={yellow} strokeWidth="4" />
          <path d="M55 60 C60 62 63 65 64 68" fill="none" stroke={yellow} strokeWidth="3.6" />
          <path
            d="M48 68 C67 70 80 58 76 42 C73 33 64 32 60 40 C57 47 58 55 48 60 Z"
            fill="none"
          />

          {/* Cozy leaning body */}
          <path
            d="M23 58 C23 44 30 39 40 39 C50 39 56 46 56 60 C56 71 49 76 39 76 C29 76 23 70 23 58 Z"
            fill={red}
          />
          <ellipse cx="39" cy="61" rx="11" ry="12" fill="#3a2821" stroke="none" />
          {/* Dark paws — one hugging the big tail! */}
          <ellipse cx="29" cy="75.5" rx="6.2" ry="3.6" fill="#3a2821" transform="rotate(-8 29 75.5)" />
          <ellipse cx="47" cy="76" rx="6" ry="3.6" fill="#3a2821" transform="rotate(8 47 76)" />
          <path d="M25 52 C19 56 22 63 29 61" fill="#3a2821" />
          <path d="M51 53 C59 55 61 61 53 63 C49 63 47 59 49 56" fill="#3a2821" />

          {/* Tilted expressive head (-5°) */}
          <g transform="rotate(-5 39 32)">
            {/* Cream-rimmed ears */}
            <path d="M22 25 C19 16 25 12 32 18 Z" fill={cream} />
            <path d="M24 22.5 C23 18 26 16 29.5 19 Z" fill={red} stroke="none" />
            <path d="M56 25 C59 16 53 12 46 18 Z" fill={cream} />
            <path d="M54 22.5 C55 18 52 16 48.5 19 Z" fill={red} stroke="none" />

            {/* Fluffy cheek-ruffed red panda head */}
            <path
              d="M20 33 C20 22 28 17 39 17 C50 17 58 22 58 33 C60 37 56 42 50 43 C45 45 33 45 28 43 C22 42 18 37 20 33 Z"
              fill={red}
            />
            {/* Cream cheeks, snout & trademark white eyebrow spots */}
            <ellipse cx="27" cy="36.5" rx="6.2" ry="4.4" fill={cream} stroke="none" />
            <ellipse cx="51" cy="36.5" rx="6.2" ry="4.4" fill={cream} stroke="none" />
            <ellipse cx="39" cy="38.2" rx="6.8" ry="5" fill={cream} stroke="none" />
            <ellipse cx="32.5" cy="25.5" rx="2.5" ry="1.8" fill={cream} stroke="none" transform="rotate(-12 32.5 25.5)" />
            <ellipse cx="45.5" cy="25.5" rx="2.5" ry="1.8" fill={cream} stroke="none" transform="rotate(12 45.5 25.5)" />
            {renderEyes(32.5, 31.8, 45.5, 31.8, 2.5, 0.4, false)}
            <ellipse cx="39" cy="36.5" rx="2.9" ry="2.1" fill={ink} stroke="none" />
            <path d="M35.5 39.8 Q39 42.5 42.5 39.8" fill="none" strokeWidth={fine} />
            {/* Cheeky pink tongue peek */}
            <path d="M38.5 41.2 C38.5 44 41.5 44 41.5 41 Z" fill={blush} stroke="none" />
          </g>
        </g>
      )}

      {/* Legacy full-bodied fallbacks upgraded to matching storybook craft */}
      {id === 'turtle' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(44, 28)}
          <ellipse cx="26" cy="68" rx="7" ry="4.8" fill="#5ea778" transform="rotate(-12 26 68)" />
          <ellipse cx="53" cy="69" rx="7" ry="4.8" fill="#5ea778" transform="rotate(10 53 69)" />
          <path d="M16 62 C15 36 28 26 42 26 C56 26 66 36 65 62 Z" fill={green} />
          <path d="M29 47 L42 36 L55 47 L50 61 L34 61 Z" fill={yellow} opacity="0.65" strokeWidth={fine} />
          <path d="M62 51 C66 41 75 40 78 48 C80 54 75 61 67 60 C63 59 61 55 62 51 Z" fill="#63ae7d" />
          {renderEyes(68, 48.5, 74.5, 48.5, 2.0, 0.3, true)}
          <path d="M68 54.5 Q72 57 75.5 54" fill="none" strokeWidth={fine} />
        </g>
      )}

      {id === 'whale' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 74 Q28 69 44 74 Q60 79 74 73" fill="none" stroke="#89c4df" strokeWidth="3.2" />
          <path d="M36 25 C36 15 30 12 25 15 M36 25 C36 15 42 12 47 15" fill="none" stroke={blue} strokeWidth="2.8" />
          <path
            d="M12 53 C12 33 26 25 45 26 C60 27 67 36 67 49 L78 40 L75 58 L65 57 C59 66 47 70 30 69 C17 69 12 62 12 53 Z"
            fill={blue}
          />
          <path d="M16 58 Q30 66 48 60" fill="none" stroke={cream} strokeWidth="2.6" />
          <circle cx="25" cy="45" r="3" fill="#ffffff" stroke="none" />
          <circle cx="25.5" cy="45" r="1.6" fill={ink} stroke="none" />
        </g>
      )}

      {id === 'cat' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {ground(43, 24)}
          <path d="M54 67 C68 68 76 54 69 42" fill="none" stroke={yellow} strokeWidth="6.5" />
          <path d="M54 67 C68 68 76 54 69 42" fill="none" stroke={ink} strokeWidth={out} />
          <g transform="rotate(-4 42 48)">
            <path d="M26 58 C26 44 33 39 42 39 C51 39 58 45 58 59 C58 70 51 75 42 75 C32 75 26 69 26 58 Z" fill={yellow} />
            <ellipse cx="42" cy="61" rx="9" ry="10.5" fill={cream} stroke="none" />
            <ellipse cx="34" cy="74.5" rx="5.2" ry="3.5" fill={cream} />
            <ellipse cx="50" cy="74.5" rx="5.2" ry="3.5" fill={cream} />
            <path d="M26 29 C23 19 26 12 30 13 L38 22 Z" fill={yellow} />
            <path d="M58 29 C61 19 58 12 54 13 L46 22 Z" fill={yellow} />
            <path d="M25 33 C25 23 33 18 42 18 C51 18 59 23 59 33 C59 41 51 46 42 46 C33 46 25 41 25 33 Z" fill={yellow} />
            {renderEyes(35.5, 32.5, 48.5, 32.5, 2.6, 0.4, true)}
            <polygon points="40,36 44,36 42,38.5" fill={red} stroke="none" />
            <path d="M18 35 H26 M19 39 H26.5 M58 35 H66 M57.5 39 H65" strokeWidth={fine} />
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
            <ellipse cx="35" cy="75.5" rx="5.5" ry="3.2" fill={ink} />
            <ellipse cx="53" cy="75.5" rx="5.5" ry="3.2" fill={ink} />
            {renderEyes(37.5, 56, 50.5, 56, 2.6, 0.4, true)}
            <path d="M40 62 Q44 65.5 48 62" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}
    </svg>
  );
}
