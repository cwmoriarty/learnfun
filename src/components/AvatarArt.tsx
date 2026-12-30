import type { ThemeId } from '../types/models';

/**
 * Full-bodied illustrated character avatars for learnfun players.
 * Designed on an 80×80 canvas with grounded shadows, expressive limbs/tails/wings,
 * sparkly catchlights, and subtle theme adaptation across Montessori, Bauhaus, and 70s Book.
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
  const sw = bauhaus ? 2.3 : 2.0;
  const ink = 'var(--ink)';
  const cream = '#fdf8ee';
  const cheek = '#e37c72';

  // Theme-friendly storybook colors with strong contrast
  const red = 'var(--piece-red)';
  const blue = 'var(--piece-blue)';
  const yellow = 'var(--piece-yellow)';
  const green = 'var(--piece-green)';
  const purple = 'var(--piece-purple)';
  const orange = 'var(--piece-orange)';

  const eyes = (lx: number, rx: number, y: number, r = 2.4) => (
    <g stroke="none">
      <circle cx={lx} cy={y} r={r} fill={ink} />
      <circle cx={rx} cy={y} r={r} fill={ink} />
      <circle cx={lx - r * 0.3} cy={y - r * 0.32} r={r * 0.38} fill="#ffffff" />
      <circle cx={rx - r * 0.3} cy={y - r * 0.32} r={r * 0.38} fill="#ffffff" />
      {kawaii && (
        <>
          <ellipse cx={lx - 3.6} cy={y + 3.4} rx="2.6" ry="1.5" fill={cheek} opacity="0.55" />
          <ellipse cx={rx + 3.6} cy={y + 3.4} rx="2.6" ry="1.5" fill={cheek} opacity="0.55" />
        </>
      )}
    </g>
  );

  const ground = <ellipse cx="40" cy="72.5" rx="22" ry="4" fill={ink} opacity="0.11" />;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {ground}

      {/* 1. RACCOON — bandit mask, chubby body, ringed bushy tail, little dark paws */}
      {id === 'raccoon' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          {/* Ringed bushy tail */}
          <path d="M51 59 C65 59 73 48 70 36 C68 29 61 28 57 34 C54 39 55 47 49 52 Z" fill="#9a958d" />
          <path d="M60 32 C64 33 68 36 70 40" fill="none" stroke="#3c3834" strokeWidth="3.5" />
          <path d="M57 42 C62 43 66 46 68 50" fill="none" stroke="#3c3834" strokeWidth="3.5" />
          <path d="M54 51 C58 53 61 55 62 57" fill="none" stroke="#3c3834" strokeWidth="3.2" />
          {/* Full seated body */}
          <ellipse cx="37" cy="54" rx="16" ry="16" fill="#9a958d" />
          <ellipse cx="37" cy="56" rx="10" ry="11" fill="#dad4ca" stroke="none" />
          {/* Feet & front paws */}
          <ellipse cx="28" cy="68" rx="5.5" ry="3.5" fill="#46413c" />
          <ellipse cx="46" cy="68" rx="5.5" ry="3.5" fill="#46413c" />
          <path d="M25 49 C22 54 25 60 31 59" fill="#46413c" />
          <path d="M49 49 C52 54 49 60 43 59" fill="#46413c" />
          {/* Ears */}
          <circle cx="24" cy="21" r="6" fill="#7c7770" />
          <circle cx="24" cy="21" r="3" fill={cream} stroke="none" />
          <circle cx="50" cy="21" r="6" fill="#7c7770" />
          <circle cx="50" cy="21" r="3" fill={cream} stroke="none" />
          {/* Head */}
          <ellipse cx="37" cy="32" rx="17" ry="13.5" fill="#9a958d" />
          {/* Iconic raccoon bandit mask */}
          <path
            d="M21 31 C22 26 29 25 34 29 L37 32 L40 29 C45 25 52 26 53 31 C53 36 47 38 41 36 L37 34 L33 36 C27 38 21 36 21 31 Z"
            fill="#3c3834"
            stroke="none"
          />
          {/* White snout */}
          <ellipse cx="37" cy="37.5" rx="7.5" ry="5.5" fill={cream} stroke="none" />
          {/* Bright eyes inside mask */}
          <g stroke="none">
            <circle cx="29.5" cy="31.5" r="2.6" fill="#ffffff" />
            <circle cx="44.5" cy="31.5" r="2.6" fill="#ffffff" />
            <circle cx="29.8" cy="31.5" r="1.5" fill={ink} />
            <circle cx="44.2" cy="31.5" r="1.5" fill={ink} />
          </g>
          <ellipse cx="37" cy="35.8" rx="2.8" ry="2" fill={ink} stroke="none" />
          <path d="M34.5 39.2 Q37 41.2 39.5 39.2" fill="none" strokeWidth="1.5" />
        </g>
      )}

      {/* 2. PENGUIN — full chubby standing body, flippers, white belly, orange beak & feet */}
      {id === 'penguin' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          {/* Webbed orange feet */}
          <ellipse cx="31" cy="69" rx="7" ry="3.6" fill={orange} />
          <ellipse cx="49" cy="69" rx="7" ry="3.6" fill={orange} />
          {/* Outstretched flippers */}
          <path d="M22 43 C11 46 10 56 17 59 C22 60 24 54 24 49 Z" fill="#354b63" />
          <path d="M58 43 C69 46 70 56 63 59 C58 60 56 54 56 49 Z" fill="#354b63" />
          {/* Main round standing body */}
          <path d="M21 44 C21 22 28 13 40 13 C52 13 59 22 59 44 C59 61 52 69 40 69 C28 69 21 61 21 44 Z" fill="#354b63" />
          {/* Scalloped white face + round belly */}
          <path
            d="M40 25 C36 21 29 22 28 29 C28 33 30 35 27 42 C24 50 27 65 40 65 C53 65 56 50 53 42 C50 35 52 33 52 29 C51 22 44 21 40 25 Z"
            fill={cream}
            stroke="none"
          />
          {eyes(33, 47, 29.5, 2.5)}
          {/* Cheerful golden beak */}
          <polygon points="35.5,33.5 44.5,33.5 40,39.5" fill={yellow} />
          {/* Little cozy scarf accent in Montessori green */}
          <path d="M27 41 Q40 46 53 41" fill="none" stroke={green} strokeWidth="4.2" />
          <path d="M46 43 L48 52" fill="none" stroke={green} strokeWidth="4" />
        </g>
      )}

      {/* 3. FOX — full seated body, lush curled white-tipped tail, cream chest, dainty paws */}
      {id === 'fox' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          {/* Curled fluffy tail behind right side */}
          <path d="M48 63 C65 65 74 52 69 39 C66 32 58 32 56 40 C55 46 54 53 46 55 Z" fill={orange} />
          <path d="M69 39 C66 32 59 32 57 38 C60 41 65 42 69 42 Z" fill={cream} stroke="none" />
          {/* Seated pear torso */}
          <path d="M24 54 C24 41 30 37 38 37 C46 37 52 41 52 54 C52 65 47 69 38 69 C29 69 24 65 24 54 Z" fill={orange} />
          {/* Cream furry chest */}
          <path d="M31 43 Q38 41 45 43 C46 53 43 62 38 64 C33 62 30 53 31 43 Z" fill={cream} stroke="none" />
          {/* Paws */}
          <ellipse cx="32" cy="67.5" rx="4.5" ry="3.4" fill="#3a2f28" />
          <ellipse cx="44" cy="67.5" rx="4.5" ry="3.4" fill="#3a2f28" />
          {/* Pointed ears */}
          <polygon points="22,26 24,10 34,20" fill={orange} />
          <polygon points="25,22 25.5,14 31,19.5" fill={cream} stroke="none" />
          <polygon points="54,26 52,10 42,20" fill={orange} />
          <polygon points="51,22 50.5,14 45,19.5" fill={cream} stroke="none" />
          {/* Fox head */}
          <path d="M20 29 C20 21 28 18 38 18 C48 18 56 21 56 29 C56 37 46 43 38 43 C30 43 20 37 20 29 Z" fill={orange} />
          {/* Cream cheek arcs */}
          <path d="M21 31 C24 31 29 33 38 42 C28 42 21 37 21 31 Z" fill={cream} stroke="none" />
          <path d="M55 31 C52 31 47 33 38 42 C48 42 55 37 55 31 Z" fill={cream} stroke="none" />
          {eyes(31.5, 44.5, 29.5, 2.3)}
          <ellipse cx="38" cy="36.2" rx="2.7" ry="2" fill={ink} stroke="none" />
          <path d="M35.5 39 Q38 41 40.5 39" fill="none" strokeWidth="1.4" />
        </g>
      )}

      {/* 4. DRAGON — friendly baby dragon with full upright body, wings, horns, belly plates & spade tail */}
      {id === 'dragon' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          {/* Curled tail with spade tip */}
          <path d="M49 62 C62 63 69 54 67 44" fill="none" stroke={green} strokeWidth="6.5" />
          <path d="M49 62 C62 63 69 54 67 44" fill="none" stroke={ink} strokeWidth="1.6" />
          <polygon points="67,36 73,45 67,48 61,45" fill={orange} />
          {/* Scalloped little wings behind shoulders */}
          <path d="M25 41 C12 33 9 44 14 51 C18 49 21 51 24 49 Z" fill={yellow} />
          <path d="M51 41 C64 33 67 44 62 51 C58 49 55 51 52 49 Z" fill={yellow} />
          {/* Round upright body */}
          <ellipse cx="38" cy="52" rx="15" ry="17" fill={green} />
          {/* Cream ribbed belly */}
          <ellipse cx="38" cy="54" rx="9" ry="12" fill={cream} stroke="none" />
          <path d="M31 49 H45 M30 55 H46 M32 61 H44" stroke={yellow} strokeWidth="1.5" />
          {/* Stubby dragon feet & little arms */}
          <ellipse cx="29" cy="68" rx="5.5" ry="3.6" fill={green} />
          <ellipse cx="47" cy="68" rx="5.5" ry="3.6" fill={green} />
          <path d="M24 47 C19 50 20 55 25 54" fill={green} />
          <path d="M52 47 C57 50 56 55 51 54" fill={green} />
          {/* Little cream horns */}
          <path d="M28 21 L24 12 L33 17 Z" fill={cream} />
          <path d="M48 21 L52 12 L43 17 Z" fill={cream} />
          {/* Head */}
          <ellipse cx="38" cy="29" rx="15" ry="12.5" fill={green} />
          {/* Cute snout */}
          <ellipse cx="38" cy="34.5" rx="9.5" ry="5.5" fill="#4b8c6b" stroke="none" />
          {eyes(31.5, 44.5, 27, 2.4)}
          <circle cx="35" cy="33.5" r="1.2" fill={ink} stroke="none" />
          <circle cx="41" cy="33.5" r="1.2" fill={ink} stroke="none" />
          <path d="M33 37.5 Q38 40.8 43 37.5" fill="none" strokeWidth="1.6" />
        </g>
      )}

      {/* 5. SPARKY — original Pokémon-style electric critter with lightning tail & rosy spark cheeks */}
      {id === 'sparky' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          {/* Lightning bolt tail */}
          <polygon points="48,57 57,50 53,44 65,33 71,39 60,48 64,53 50,63" fill={yellow} />
          <polygon points="48,57 54,52 55,58 50,63" fill={orange} stroke="none" />
          {/* Plump pear body */}
          <path d="M23 53 C23 39 29 34 38 34 C47 34 53 39 53 53 C53 64 47 69 38 69 C29 69 23 64 23 53 Z" fill="#f0c84b" />
          <ellipse cx="38" cy="56" rx="8.5" ry="9" fill="#fdf1b8" stroke="none" />
          {/* Little paws & feet */}
          <ellipse cx="30" cy="68.5" rx="5.5" ry="3.2" fill="#f0c84b" />
          <ellipse cx="46" cy="68.5" rx="5.5" ry="3.2" fill="#f0c84b" />
          <ellipse cx="29" cy="49" rx="4" ry="2.8" fill="#f0c84b" />
          <ellipse cx="47" cy="49" rx="4" ry="2.8" fill="#f0c84b" />
          {/* Tall pointed ears with dark tips */}
          <path d="M26 24 L17 9 L33 19 Z" fill="#f0c84b" />
          <polygon points="17,9 24.5,14 21.5,17" fill={ink} stroke="none" />
          <path d="M50 24 L59 9 L43 19 Z" fill="#f0c84b" />
          <polygon points="59,9 51.5,14 54.5,17" fill={ink} stroke="none" />
          {/* Round head */}
          <circle cx="38" cy="29" r="14" fill="#f0c84b" />
          {/* Electric rosy spark cheek circles */}
          <circle cx="27" cy="33.5" r="3.4" fill={red} stroke="none" />
          <circle cx="49" cy="33.5" r="3.4" fill={red} stroke="none" />
          {eyes(32.5, 43.5, 28, 2.5)}
          <circle cx="38" cy="31.5" r="1.2" fill={ink} stroke="none" />
          <path d="M34.5 34.5 Q36.2 36.5 38 34.6 Q39.8 36.5 41.5 34.5" fill="none" strokeWidth="1.5" />
        </g>
      )}

      {/* 6. MOSSY — original Pokémon-style grass/leaf sprout monster with botanical back crest */}
      {id === 'mossy' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          {/* Lush leafy crown & bud on head/back */}
          <path d="M40 24 C32 12 20 12 19 20 C24 25 33 26 40 24 Z" fill={green} />
          <path d="M40 24 C48 12 60 12 61 20 C56 25 47 26 40 24 Z" fill={green} />
          <circle cx="40" cy="16" r="5" fill={yellow} />
          {/* Sturdy 4-legged round plant critter body */}
          <ellipse cx="40" cy="51" rx="20" ry="15" fill="#7ec48a" />
          <ellipse cx="40" cy="55" rx="12" ry="8.5" fill="#d9efd2" stroke="none" />
          {/* Leaf spots on shoulders */}
          <circle cx="26" cy="46" r="3" fill={green} stroke="none" opacity="0.65" />
          <circle cx="54" cy="46" r="3" fill={green} stroke="none" opacity="0.65" />
          {/* Four cute stubby feet */}
          <rect x="23" y="60" width="8.5" height="9" rx="4" fill="#63ab70" />
          <rect x="48.5" y="60" width="8.5" height="9" rx="4" fill="#63ab70" />
          <rect x="33" y="62" width="6.5" height="7" rx="3" fill="#7ec48a" />
          <rect x="40.5" y="62" width="6.5" height="7" rx="3" fill="#7ec48a" />
          {/* Big cheerful head */}
          <ellipse cx="40" cy="35" rx="16.5" ry="13" fill="#7ec48a" />
          {eyes(33, 47, 34, 2.6)}
          <path d="M34 39.5 Q40 43.8 46 39.5" fill="none" strokeWidth="1.8" />
        </g>
      )}

      {/* 7. BUBBLES — original Pokémon-style water axolotl/fin monster with coral ear-gills */}
      {id === 'bubbles' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          {/* Wavy fin tail */}
          <path d="M51 58 C64 58 72 47 68 38 C63 36 60 41 58 45 C55 49 52 51 48 52 Z" fill="#66b5d8" />
          {/* Coral feathery water-gills on both sides of head */}
          <path d="M23 27 L12 22 M22 31 L11 31 M23 35 L13 39" stroke={red} strokeWidth="3.6" />
          <path d="M55 27 L66 22 M56 31 L67 31 M55 35 L65 39" stroke={red} strokeWidth="3.6" />
          {/* Plump upright blue body */}
          <ellipse cx="39" cy="52" rx="15" ry="16" fill={blue} />
          <ellipse cx="39" cy="55" rx="9.5" ry="11" fill="#d9eef8" stroke="none" />
          {/* Little raised wave arms & feet */}
          <path d="M24 46 C18 44 17 50 23 52" fill={blue} />
          <path d="M54 46 C60 44 61 50 55 52" fill={blue} />
          <ellipse cx="31" cy="68" rx="5.5" ry="3.4" fill={blue} />
          <ellipse cx="47" cy="68" rx="5.5" ry="3.4" fill={blue} />
          {/* Head */}
          <ellipse cx="39" cy="30" rx="16" ry="13" fill="#5da6ce" />
          {/* Cute water-drop forehead mark */}
          <path d="M39 20 C37 23 37 25 39 25 C41 25 41 23 39 20 Z" fill="#d9eef8" stroke="none" />
          {eyes(32.5, 45.5, 30.5, 2.6)}
          <path d="M34 36 Q39 40 44 36" fill="none" strokeWidth="1.7" />
        </g>
      )}

      {/* 8. EMBER — original Pokémon-style fire cub monster with glowing tail flame */}
      {id === 'ember' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          {/* Curled tail with layered flame tuft */}
          <path d="M49 60 C60 61 66 53 64 43" fill="none" stroke={orange} strokeWidth="6" />
          <path d="M49 60 C60 61 66 53 64 43" fill="none" stroke={ink} strokeWidth="1.6" />
          <path d="M64 25 C71 33 71 42 64 44 C57 42 57 33 64 25 Z" fill={red} />
          <path d="M64 31 C68 36 68 41 64 42.5 C60 41 60 36 64 31 Z" fill={yellow} stroke="none" />
          {/* Plump seated body */}
          <ellipse cx="37" cy="52" rx="14.5" ry="16" fill={orange} />
          <ellipse cx="37" cy="55" rx="9" ry="11" fill="#fdeec8" stroke="none" />
          {/* Arms & feet */}
          <path d="M24 46 C18 48 19 54 25 53" fill={orange} />
          <path d="M50 46 C56 48 55 54 49 53" fill={orange} />
          <ellipse cx="29" cy="68" rx="5.2" ry="3.4" fill={orange} />
          <ellipse cx="45" cy="68" rx="5.2" ry="3.4" fill={orange} />
          {/* Flame-tufted ears */}
          <polygon points="24,25 22,12 33,19" fill={orange} />
          <polygon points="50,25 52,12 41,19" fill={orange} />
          {/* Head */}
          <ellipse cx="37" cy="29" rx="15" ry="12.5" fill={orange} />
          {/* Forehead flame tuft */}
          <polygon points="37,13 40,21 34,21" fill={yellow} stroke="none" />
          {eyes(31, 43, 29, 2.5)}
          <path d="M33.5 34.8 Q37 38.2 40.5 34.8" fill="none" strokeWidth="1.7" />
        </g>
      )}

      {/* 9. OWL — plump perched owl with full body, folded wings, speckled belly & feet */}
      {id === 'owl' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          {/* Perched orange feet */}
          <path d="M33 67 L30 71 M33 67 L33 71.5 M33 67 L36 71" stroke={orange} strokeWidth="2.4" />
          <path d="M47 67 L44 71 M47 67 L47 71.5 M47 67 L50 71" stroke={orange} strokeWidth="2.4" />
          {/* Full plump owl body */}
          <path d="M22 20 L30 24 L50 24 L58 20 L59 49 C59 61 51 68 40 68 C29 68 21 61 21 49 Z" fill={purple} />
          {/* Folded side wings */}
          <path d="M21 41 C15 47 16 58 24 61 C25 54 25 46 21 41 Z" fill="#5e3e63" />
          <path d="M59 41 C65 47 64 58 56 61 C55 54 55 46 59 41 Z" fill="#5e3e63" />
          {/* Speckled cream belly */}
          <ellipse cx="40" cy="54" rx="12" ry="11.5" fill={cream} stroke="none" />
          <path d="M34 50 Q36 52 38 50 M42 50 Q44 52 46 50 M38 56 Q40 58 42 56" fill="none" stroke={purple} strokeWidth="1.6" />
          {/* Big bright owl eyes */}
          <circle cx="32.5" cy="34" r="7.5" fill={cream} />
          <circle cx="47.5" cy="34" r="7.5" fill={cream} />
          {eyes(32.5, 47.5, 34, 2.7)}
          {/* Beak */}
          <polygon points="40,36.5 36.5,43 43.5,43" fill={yellow} />
        </g>
      )}

      {/* 10. BEAR — cozy seated bear cub with round belly, paws & round ears */}
      {id === 'bear' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          {/* Seated round body */}
          <ellipse cx="40" cy="53" rx="17" ry="16" fill="#a8764b" />
          <ellipse cx="40" cy="55" rx="10" ry="10.5" fill="#e5caa7" stroke="none" />
          {/* Front paws */}
          <ellipse cx="24" cy="49" rx="5.5" ry="4" fill="#a8764b" />
          <ellipse cx="56" cy="49" rx="5.5" ry="4" fill="#a8764b" />
          {/* Hind sitting paws with soft pads */}
          <ellipse cx="29" cy="66" rx="6.5" ry="5" fill="#a8764b" />
          <ellipse cx="29" cy="66.5" rx="3.4" ry="2.4" fill="#e5caa7" stroke="none" />
          <ellipse cx="51" cy="66" rx="6.5" ry="5" fill="#a8764b" />
          <ellipse cx="51" cy="66.5" rx="3.4" ry="2.4" fill="#e5caa7" stroke="none" />
          {/* Round ears */}
          <circle cx="25" cy="19" r="6.5" fill="#a8764b" />
          <circle cx="25" cy="19" r="3.2" fill="#e5caa7" stroke="none" />
          <circle cx="55" cy="19" r="6.5" fill="#a8764b" />
          <circle cx="55" cy="19" r="3.2" fill="#e5caa7" stroke="none" />
          {/* Head */}
          <circle cx="40" cy="29.5" r="14.5" fill="#a8764b" />
          <ellipse cx="40" cy="34.5" rx="7.5" ry="5.5" fill="#e5caa7" stroke="none" />
          {eyes(33.5, 46.5, 28, 2.3)}
          <ellipse cx="40" cy="32.5" rx="3" ry="2.1" fill={ink} stroke="none" />
          <path d="M37 36.2 Q40 38.5 43 36.2" fill="none" strokeWidth="1.5" />
        </g>
      )}

      {/* 11. RABBIT — full seated bunny with tall ears, cotton puff tail & tucked paws */}
      {id === 'rabbit' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          {/* Fluffy cotton puff tail */}
          <circle cx="56" cy="60" r="6.5" fill="#ffffff" />
          {/* Long ears (one playfully tilted) */}
          <ellipse cx="32" cy="17" rx="5.2" ry="13" fill={cream} transform="rotate(-8 32 17)" />
          <ellipse cx="32" cy="18" rx="2.4" ry="8" fill="#efb2b0" stroke="none" transform="rotate(-8 32 18)" />
          <ellipse cx="48" cy="18" rx="5.2" ry="13" fill={cream} transform="rotate(14 48 18)" />
          <ellipse cx="48" cy="19" rx="2.4" ry="8" fill="#efb2b0" stroke="none" transform="rotate(14 48 19)" />
          {/* Seated bunny body */}
          <ellipse cx="39" cy="54" rx="15" ry="15" fill={cream} />
          <ellipse cx="39" cy="56" rx="8.5" ry="9.5" fill="#ffffff" stroke="none" />
          {/* Front paws & feet */}
          <ellipse cx="30" cy="68" rx="6" ry="3.4" fill={cream} />
          <ellipse cx="48" cy="68" rx="6" ry="3.4" fill={cream} />
          <ellipse cx="34" cy="52" rx="3.8" ry="4.8" fill={cream} />
          <ellipse cx="44" cy="52" rx="3.8" ry="4.8" fill={cream} />
          {/* Head */}
          <ellipse cx="39" cy="34" rx="14" ry="12" fill={cream} />
          {eyes(33.5, 44.5, 33, 2.3)}
          <polygon points="37,36.5 41,36.5 39,39" fill="#e07a78" stroke="none" />
          <path d="M36 40.5 Q37.5 42 39 40.5 Q40.5 42 42 40.5" fill="none" strokeWidth="1.4" />
        </g>
      )}

      {/* 12. RED PANDA — cinnamon coat, dark belly & paws, plush striped tail & cream cheek tufts */}
      {id === 'red_panda' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          {/* Plush striped rust tail */}
          <path d="M48 61 C65 62 74 50 70 37 C68 30 60 29 56 36 C53 42 54 49 46 53 Z" fill={red} />
          <path d="M59 34 C64 35 67 38 69 42" fill="none" stroke={yellow} strokeWidth="3.2" />
          <path d="M56 44 C61 45 65 48 67 52" fill="none" stroke={yellow} strokeWidth="3.2" />
          {/* Body */}
          <ellipse cx="37" cy="53" rx="15" ry="15.5" fill={red} />
          <ellipse cx="37" cy="56" rx="10" ry="11" fill="#3a2821" stroke="none" />
          {/* Dark paws & feet */}
          <ellipse cx="28" cy="68" rx="5.5" ry="3.4" fill="#3a2821" />
          <ellipse cx="46" cy="68" rx="5.5" ry="3.4" fill="#3a2821" />
          <path d="M24 48 C20 53 23 58 29 57" fill="#3a2821" />
          <path d="M50 48 C54 53 51 58 45 57" fill="#3a2821" />
          {/* White-trimmed ears */}
          <circle cx="24" cy="21" r="6" fill={cream} />
          <circle cx="24.5" cy="21.5" r="3.4" fill={red} stroke="none" />
          <circle cx="50" cy="21" r="6" fill={cream} />
          <circle cx="49.5" cy="21.5" r="3.4" fill={red} stroke="none" />
          {/* Head */}
          <ellipse cx="37" cy="31" rx="16" ry="13" fill={red} />
          {/* Cream cheek patches & eyebrow dots */}
          <ellipse cx="27" cy="35" rx="5.5" ry="4" fill={cream} stroke="none" />
          <ellipse cx="47" cy="35" rx="5.5" ry="4" fill={cream} stroke="none" />
          <ellipse cx="37" cy="36.5" rx="6" ry="4.5" fill={cream} stroke="none" />
          <circle cx="31.5" cy="25" r="2" fill={cream} stroke="none" />
          <circle cx="42.5" cy="25" r="2" fill={cream} stroke="none" />
          {eyes(31.5, 42.5, 30.5, 2.3)}
          <ellipse cx="37" cy="35" rx="2.6" ry="1.9" fill={ink} stroke="none" />
          <path d="M34.5 38.2 Q37 40 39.5 38.2" fill="none" strokeWidth="1.4" />
        </g>
      )}

      {/* Legacy full-bodied fallbacks so existing saved profiles stay upgraded */}
      {id === 'turtle' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="24" cy="63" rx="6" ry="4.5" fill={green} />
          <ellipse cx="52" cy="63" rx="6" ry="4.5" fill={green} />
          <path d="M16 57 C16 33 27 25 39 25 C51 25 60 34 60 57 Z" fill={green} />
          <polygon points="28,44 39,35 50,44 46,56 32,56" fill={yellow} opacity="0.65" />
          <circle cx="64" cy="46" r="9.5" fill="#5da678" />
          {eyes(62.5, 68, 44.5, 1.9)}
          <path d="M62 50 Q66 52.5 69 50" fill="none" strokeWidth="1.5" />
        </g>
      )}

      {id === 'whale' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path d="M34 22 C34 14 29 12 25 14 M34 22 C34 14 39 12 43 14" fill="none" stroke={blue} strokeWidth="2.4" />
          <path d="M12 49 C12 31 24 24 41 24 C55 24 62 33 62 45 L71 37 L69 53 L60 53 C55 61 45 64 29 64 C17 64 12 58 12 49 Z" fill={blue} />
          <path d="M16 54 Q28 60 44 55" fill="none" stroke={cream} strokeWidth="2.2" />
          <circle cx="24" cy="42" r="2.7" fill="#ffffff" stroke="none" />
          <circle cx="24" cy="42" r="1.4" fill={ink} stroke="none" />
        </g>
      )}

      {id === 'cat' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path d="M51 60 C64 60 70 48 64 38" fill="none" stroke={yellow} strokeWidth="5.5" />
          <path d="M51 60 C64 60 70 48 64 38" fill="none" stroke={ink} strokeWidth="1.6" />
          <ellipse cx="38" cy="53" rx="14.5" ry="15" fill={yellow} />
          <ellipse cx="38" cy="56" rx="8" ry="9" fill={cream} stroke="none" />
          <ellipse cx="32" cy="67.5" rx="4.5" ry="3.2" fill={cream} />
          <ellipse cx="44" cy="67.5" rx="4.5" ry="3.2" fill={cream} />
          <polygon points="24,27 25,13 34,21" fill={yellow} />
          <polygon points="52,27 51,13 42,21" fill={yellow} />
          <ellipse cx="38" cy="30.5" rx="14.5" ry="12" fill={yellow} />
          {eyes(32, 44, 30, 2.3)}
          <polygon points="36.5,33.5 39.5,33.5 38,35.5" fill={red} stroke="none" />
          <path d="M18 32 H26 M18 36 H26 M50 32 H58 M50 36 H58" strokeWidth="1.4" />
        </g>
      )}

      {id === 'sprout' && (
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path d="M40 34 C30 16 17 18 18 28 C23 34 32 35 40 34 Z" fill={green} />
          <path d="M40 34 C50 16 63 18 62 28 C57 34 48 35 40 34 Z" fill={green} />
          <rect x="24" y="38" width="32" height="29" rx="10" fill={orange} />
          <rect x="21" y="34" width="38" height="8" rx="4" fill={yellow} />
          <ellipse cx="32" cy="68.5" rx="5" ry="3" fill={ink} />
          <ellipse cx="48" cy="68.5" rx="5" ry="3" fill={ink} />
          {eyes(34, 46, 51, 2.4)}
          <path d="M36 56.5 Q40 59.5 44 56.5" fill="none" strokeWidth="1.6" />
        </g>
      )}
    </svg>
  );
}
