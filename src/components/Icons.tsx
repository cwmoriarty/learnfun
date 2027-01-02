import type { ThemeId } from '../types/models';

/**
 * Handcrafted storybook/gouache-vector picture tiles for picture passwords,
 * Picture Sudoku, and Sun/Moon / Leaf/Lantern tasks.
 * Drawn on a 64×64 canvas with organic Bézier contours, playful tilts,
 * thick-outer / fine-inner ink hierarchy, and warm two-tone shading.
 */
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
  const out = bauhaus ? 2.35 : 2.1;
  const fine = 1.35;
  const ink = 'var(--ink)';
  const cream = '#fdf8ee';
  const blush = '#e78277';
  const shade = 'rgba(38, 28, 20, 0.14)';
  const sheen = 'rgba(255, 253, 245, 0.62)';

  const red = 'var(--piece-red)';
  const blue = 'var(--piece-blue)';
  const yellow = 'var(--piece-yellow)';
  const green = 'var(--piece-green)';
  const purple = 'var(--piece-purple)';
  const orange = 'var(--piece-orange)';

  const kawaiiFace = (cx: number, cy: number, scale = 1) =>
    kawaii ? (
      <g>
        <ellipse cx={cx - 5.2 * scale} cy={cy} rx={1.7 * scale} ry={2.05 * scale} fill={ink} stroke="none" />
        <ellipse cx={cx + 5.2 * scale} cy={cy} rx={1.7 * scale} ry={2.05 * scale} fill={ink} stroke="none" />
        <circle cx={cx - 5.6 * scale} cy={cy - 0.65 * scale} r={0.68 * scale} fill="#ffffff" stroke="none" />
        <circle cx={cx + 4.8 * scale} cy={cy - 0.65 * scale} r={0.68 * scale} fill="#ffffff" stroke="none" />
        <ellipse cx={cx - 8.2 * scale} cy={cy + 2.3 * scale} rx={2.2 * scale} ry={1.25 * scale} fill={blush} opacity="0.6" stroke="none" />
        <ellipse cx={cx + 8.2 * scale} cy={cy + 2.3 * scale} rx={2.2 * scale} ry={1.25 * scale} fill={blush} opacity="0.6" stroke="none" />
        <path
          d={`M ${cx - 2.3 * scale} ${cy + 2.3 * scale} Q ${cx} ${cy + 4.9 * scale} ${cx + 2.3 * scale} ${cy + 2.3 * scale}`}
          fill="none"
          stroke={ink}
          strokeWidth={1.45 * scale}
          strokeLinecap="round"
        />
      </g>
    ) : null;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {/* 1. ACORN — tilted plump oak nut with cross-hatched beret cap & peeking oak leaf */}
      {id === 'acorn' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="32" cy="57.5" rx="15" ry="2.6" fill={ink} opacity="0.1" stroke="none" />
          {/* Sprouting little oak leaf behind stem */}
          <path
            d="M36 15 C42 9 52 9 54 15 C51 20 44 22 37 19 Z"
            fill={green}
          />
          <path d="M37 17 Q44 15 50 14" fill="none" strokeWidth={fine} />
          <g transform="rotate(-9 32 34)">
            {/* Curved woody stem */}
            <path d="M31 15 C31 9 34 6 38 6" fill="none" strokeWidth="3.2" />
            {/* Plump tapering acorn nut */}
            <path
              d="M17 28 C16 42 22 52 31.5 55 C41 52 47 42 46 28 Z"
              fill={yellow}
            />
            {/* Warm bottom-right shading crescent & glossy cream highlight */}
            <path
              d="M41 29 C42 40 37 49 31.5 53.5 C39 50 45 41 44.5 29 Z"
              fill={shade}
              stroke="none"
            />
            <path
              d="M22.5 34 C22 40 24 46 27 49"
              fill="none"
              stroke={sheen}
              strokeWidth="2.4"
            />
            {/* Bumpy scalloped russet cap */}
            <path
              d="M13 28 C13 18 21 13.5 31.5 13.5 C42 13.5 50 18 50 28 C46 31 41 29.5 36.5 30.8 C32 32 27.5 30.5 23 30.8 C18.5 31 15 30 13 28 Z"
              fill={orange}
            />
            {/* Subtle woven cross-hatch texture on cap */}
            <g stroke={ink} strokeWidth={1.15} opacity="0.45" fill="none">
              <path d="M20 20 L25 28 M28 16.5 L34 28.5 M37 17 L43 27.5" />
              <path d="M24 18 L18.5 27 M34 16.5 L27 28.5 M43 19.5 L36.5 28.5" />
            </g>
            {/* Tiny acorn point */}
            <path d="M31.5 55 L31.5 57.5" strokeWidth="2.1" />
            {kawaiiFace(31.5, 40.5, 0.95)}
          </g>
        </g>
      )}

      {/* 2. LEAF — sweeping organic woodland leaf with curved veins & glistening dewdrop */}
      {id === 'leaf' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="32" cy="56.5" rx="16" ry="2.5" fill={ink} opacity="0.09" stroke="none" />
          {/* Graceful curving petiole stem */}
          <path d="M10 53 C14 48 18 44 21 40" fill="none" strokeWidth="2.6" />
          {/* Asymmetrical sweeping leaf silhouette */}
          <path
            d="M17 44 C11 31 19 16 33 11 C42 8 51 9 54 11 C53 23 48 36 37 44 C29 49 21 48 17 44 Z"
            fill={green}
          />
          {/* Rich shaded lower blade half */}
          <path
            d="M21 43 C32 34 44 23 53 12 C51 24 46 35 36 43 C30 47 24 47 21 43 Z"
            fill={shade}
            stroke="none"
          />
          {/* Curved central midrib & delicate branching veins */}
          <path d="M18 44 C27 35 39 24 50 14" fill="none" strokeWidth="1.8" />
          <path
            d="M26 36 C25 30 27 25 30 22 M34 29 C33 23 36 19 39 17 M29 35 C34 36 39 34 42 32 M37 27 C41 27 45 25 47 23"
            fill="none"
            strokeWidth={fine}
          />
          {/* Sunlit cream sheen & sparkling dewdrop */}
          <path d="M22 28 C25 22 31 17 37 15" fill="none" stroke={sheen} strokeWidth="2.1" />
          <path
            d="M44 28 C44 25.5 46.5 23 46.5 23 C46.5 23 49 25.5 49 28 A2.5 2.5 0 0 1 44 28 Z"
            fill="#dff3fb"
            strokeWidth="1.45"
          />
          <circle cx="45.8" cy="27.2" r="0.7" fill="#ffffff" stroke="none" />
        </g>
      )}

      {/* 3. TULIP — swaying stem, curling paired leaves, lush 3-layered overlapping petals */}
      {id === 'tulip' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="32" cy="57.5" rx="14" ry="2.4" fill={ink} opacity="0.1" stroke="none" />
          {/* Gentle S-curved stem */}
          <path d="M31 35 C31 44 33 50 32 56" fill="none" stroke={green} strokeWidth="4.6" />
          <path d="M31 35 C31 44 33 50 32 56" fill="none" stroke={ink} strokeWidth={out} />
          {/* Asymmetric wrapping leaves */}
          <path
            d="M32 54 C21 53 14 45 13 35 C20 35 28 41 32 51 Z"
            fill={green}
          />
          <path
            d="M32 54 C42 52 49 44 51 33 C44 34 36 41 32 51 Z"
            fill={green}
          />
          <path d="M32 51 C25 46 20 42 16.5 38" fill="none" strokeWidth={fine} opacity="0.75" />
          <path d="M32 51 C39 46 44 41 47.5 36.5" fill="none" strokeWidth={fine} opacity="0.75" />
          {/* Center tall inner petal */}
          <path
            d="M23 22 C24 12 28 8 32.5 8 C37 8 41 12 41 22 C41 30 37 35 32 35 C27 35 23 30 23 22 Z"
            fill={orange}
          />
          {/* Left cupped outer petal */}
          <path
            d="M17 17 C16 28 21 37 32 37 C29 29 27 20 17 17 Z"
            fill={red}
          />
          {/* Right overlapping outer petal */}
          <path
            d="M47 16 C48 28 43 37 32 37 C34 28 38 20 47 16 Z"
            fill={red}
          />
          {/* Soft petal sheen */}
          <path d="M21 22 C21.5 27 24 31 27 33" fill="none" stroke={sheen} strokeWidth="2.1" />
          <path d="M32 13 C33.5 15 34.5 18 34.5 21" fill="none" stroke={sheen} strokeWidth="1.7" />
        </g>
      )}

      {/* 4. MUSHROOM — storybook toadstool pair nestled on a soft mossy hill */}
      {id === 'mushroom' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {/* Mossy forest mound */}
          <path
            d="M9 54 C14 48 24 47 34 48 C45 48 52 50 56 54 C48 57 18 57 9 54 Z"
            fill={green}
          />
          {/* Baby mushroom tucked on left */}
          <path
            d="M18 51 C18 45 19.5 41 21 40 L24.5 40 C24.5 43 24.5 48 24 51 Z"
            fill={cream}
          />
          <path
            d="M12 42 C12 35 17 32 22 32.5 C26.5 33 29 36.5 28.5 41.5 C24 43 16 43 12 42 Z"
            fill={orange}
          />
          <circle cx="19" cy="36.5" r="1.8" fill={cream} stroke="none" />
          {/* Main plump leaning toadstool stalk */}
          <path
            d="M27 52 C27 42 29 35 30 30 L42 30 C43 36 45 44 45 52 C40 54 32 54 27 52 Z"
            fill={cream}
          />
          <path
            d="M39 31 C40 38 41.5 45 41.5 52 C43.5 51.5 44.5 51 44.8 50.5 C44.5 44 43 37 42 31 Z"
            fill={shade}
            stroke="none"
          />
          {/* Under-cap gills curve */}
          <ellipse cx="36" cy="31" rx="17" ry="4.5" fill="#eedcc0" />
          {/* Plump tilting crimson cap */}
          <path
            d="M16 30 C16 16 26 9.5 37.5 10.5 C48.5 11.5 55.5 19 54 31 C47 34.5 25 34.5 16 30 Z"
            fill={red}
          />
          {/* Shading rim & organic hand-painted cream spots */}
          <path
            d="M46 14 C52 18 54 24 53 30 C49 32 45 32.5 42 32.5 C47 28 49 20 46 14 Z"
            fill={shade}
            stroke="none"
          />
          <ellipse cx="28" cy="20" rx="4.2" ry="3.4" transform="rotate(-14 28 20)" fill={cream} stroke="none" />
          <ellipse cx="42.5" cy="18.5" rx="3.8" ry="3" transform="rotate(16 42.5 18.5)" fill={cream} stroke="none" />
          <ellipse cx="36.5" cy="26.5" rx="2.7" ry="2.1" fill={cream} stroke="none" />
          <ellipse cx="22.5" cy="26.5" rx="2.3" ry="1.8" transform="rotate(-18 22.5 26.5)" fill={cream} stroke="none" />
          {kawaiiFace(36, 42, 0.9)}
        </g>
      )}

      {/* 5. FOX — expressive tilted 3/4 woodland fox with fluffy cheek ruffs & peeking tail */}
      {id === 'fox' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="32" cy="56.5" rx="16" ry="2.6" fill={ink} opacity="0.1" stroke="none" />
          {/* Fluffy tail tip curving up on right */}
          <path
            d="M44 48 C53 45 58 37 55 29 C50 32 46 37 44 43"
            fill={orange}
          />
          <path d="M51.5 32 C54 31 55.5 30 55.2 29.3 C56.8 33 56.2 37.5 53.5 40.5 C52 38 51.5 35 51.5 32 Z" fill={cream} stroke="none" />
          <g transform="rotate(-5 31 33)">
            {/* Perked asymmetrical fox ears */}
            <path d="M16 25 C12 16 12 9 16 8 C22 10 26 15 27 21 Z" fill={orange} />
            <path d="M16 12 C18 14 21 17 22 20 L17.5 22 C16 18 15.5 14 16 12 Z" fill={cream} stroke="none" />
            <path d="M13.2 13 C13.5 10 14.8 8.3 16 8.3 C18 9 19.5 10.5 20.5 11.8 L16 14 Z" fill={ink} opacity="0.72" stroke="none" />

            <path d="M46 25 C50 16 50 9 46 8 C40 10 36 15 35 21 Z" fill={orange} />
            <path d="M46 12 C44 14 41 17 40 20 L44.5 22 C46 18 46.5 14 46 12 Z" fill={cream} stroke="none" />
            <path d="M48.8 13 C48.5 10 47.2 8.3 46 8.3 C44 9 42.5 10.5 41.5 11.8 L46 14 Z" fill={ink} opacity="0.72" stroke="none" />

            {/* Soft rounded triangular head with fluffy cheek tufts */}
            <path
              d="M14 31 C14 22 21 17 31 17 C41 17 48 22 48 31 C50 35 48 39 43 42 C39 46 35 50 31 50 C27 50 23 46 19 42 C14 39 12 35 14 31 Z"
              fill={orange}
            />
            {/* Cream cheek bibs sweeping into snout */}
            <path
              d="M14 34 C19 33 25 36 31 41 C37 36 43 33 48 34 C48 39 44 43 38 46 C35 49 33 50 31 50 C29 50 27 49 24 46 C18 43 14 39 14 34 Z"
              fill={cream}
              stroke="none"
            />
            {/* Re-stroke contour over cream bibs */}
            <path
              d="M14 31 C14 22 21 17 31 17 C41 17 48 22 48 31 C50 35 48 39 43 42 C39 46 35 50 31 50 C27 50 23 46 19 42 C14 39 12 35 14 31 Z"
              fill="none"
            />
            {/* Bright sparkling eyes & sweet nose */}
            <g stroke="none">
              <ellipse cx="23.5" cy="31.5" rx="2.3" ry="2.7" fill={ink} />
              <ellipse cx="38.5" cy="31.5" rx="2.3" ry="2.7" fill={ink} />
              <circle cx="23" cy="30.5" r="0.95" fill="#ffffff" />
              <circle cx="38" cy="30.5" r="0.95" fill="#ffffff" />
              <ellipse cx="19" cy="36.5" rx="2.6" ry="1.5" fill={blush} opacity="0.45" />
              <ellipse cx="43" cy="36.5" rx="2.6" ry="1.5" fill={blush} opacity="0.45" />
              <ellipse cx="31" cy="43.5" rx="3.4" ry="2.4" fill={ink} />
              <circle cx="30" cy="42.7" r="0.8" fill="#ffffff" opacity="0.6" />
            </g>
            <path d="M27.5 46.5 Q31 48.8 34.5 46.5" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}

      {/* 6. OWL — plump storybook owl perched on a leafy birch twig */}
      {id === 'owl' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {/* Curving twig perch with tiny sage leaf */}
          <path d="M10 53 Q32 49 54 53" fill="none" stroke="#8b6547" strokeWidth="3.4" />
          <path d="M10 53 Q32 49 54 53" fill="none" stroke={ink} strokeWidth="1.5" />
          <path d="M47 51 C50 45 55 44 57 47 C54 50 51 52 47 51 Z" fill={green} strokeWidth="1.6" />
          {/* Little tucked wings */}
          <path d="M18 33 C12 36 12 45 19 48" fill={purple} />
          <path d="M46 33 C52 36 52 45 45 48" fill={purple} />
          {/* Plump owl body with feathery ear tufts */}
          <path
            d="M19 14 L25 18 C29 17 35 17 39 18 L45 14 C47 21 48 31 47 41 C46 48 40 52 32 52 C24 52 18 48 17 41 C16 31 17 21 19 14 Z"
            fill={purple}
          />
          {/* Scalloped cream belly patch */}
          <ellipse cx="32" cy="42.5" rx="10.5" ry="7.8" fill={cream} stroke="none" />
          <g fill="none" stroke={ink} strokeWidth="1.25" opacity="0.5">
            <path d="M25 40 Q27.5 42.5 30 40 M34 40 Q36.5 42.5 39 40" />
            <path d="M29.5 44.5 Q32 47 34.5 44.5" />
          </g>
          {/* Expressive cream eye discs */}
          <circle cx="25" cy="28" r="6.8" fill={cream} />
          <circle cx="39" cy="28" r="6.8" fill={cream} />
          {/* Off-center curious pupils with double sparkle */}
          <g stroke="none">
            <circle cx="26" cy="28" r="3" fill={ink} />
            <circle cx="38" cy="28" r="3" fill={ink} />
            <circle cx="25" cy="26.8" r="1.15" fill="#ffffff" />
            <circle cx="37" cy="26.8" r="1.15" fill="#ffffff" />
            <circle cx="27.2" cy="29.3" r="0.55" fill="#ffffff" />
            <circle cx="39.2" cy="29.3" r="0.55" fill="#ffffff" />
          </g>
          {/* Crooked golden beak & perched toes */}
          <path d="M32 30.5 L28.8 35.8 Q32 37.8 35.2 35.8 Z" fill={yellow} />
          <path d="M26 51 V54 M29 51 V54 M35 51 V54 M38 51 V54" stroke={orange} strokeWidth="2.2" />
        </g>
      )}

      {/* 7. TURTLE — trotting storybook garden turtle with mosaic domed shell */}
      {id === 'turtle' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="32" cy="54" rx="22" ry="3" fill={ink} opacity="0.11" stroke="none" />
          {/* Tiny wagging tail */}
          <path d="M12 41 C8 40 7 37 10 36" fill={green} />
          {/* Paddling legs mid-stride */}
          <path d="M16 42 C14 48 16 52 21 52 C24 52 25 47 23 42 Z" fill={green} />
          <path d="M34 42 C35 48 39 52 43 51 C46 50 45 45 42 41 Z" fill={green} />
          {/* Outstretched curving neck & cheerful head */}
          <path
            d="M41 37 C46 34 48 28 52 27 C57 26 60 30 59 35 C58 39 53 41 48 40 C45 40 43 41 41 41 Z"
            fill={green}
          />
          <circle cx="53.5" cy="31.5" r="2.1" fill={ink} stroke="none" />
          <circle cx="52.8" cy="30.7" r="0.8" fill="#ffffff" stroke="none" />
          <ellipse cx="52" cy="35.5" rx="2.1" ry="1.2" fill={blush} opacity="0.45" stroke="none" />
          <path d="M53.5 36.8 Q56.5 37.5 58 35.8" fill="none" strokeWidth={fine} />
          {/* Domed mosaic shell */}
          <path
            d="M10 41 C10 24 19 16 30 16 C40 16 47 24 47 41 Z"
            fill={green}
          />
          {/* Warm ochre hexagonal scute tiles */}
          <path d="M22 25 L30 21 L38 25 L36 35 L24 35 Z" fill={yellow} strokeWidth={fine} />
          <path d="M14 35 L22 25 L24 35 L21 40 M38 25 L44 35 L36 35 L39 40" fill="none" strokeWidth={fine} opacity="0.8" />
          {/* Pale cream under-rim */}
          <path d="M9 41 C18 44 38 44 48 41 C48 44 45 45.5 29 45.5 C13 45.5 9 44 9 41 Z" fill={cream} />
          <path d="M17 24 C20 20 24 18.5 28 18.5" fill="none" stroke={sheen} strokeWidth="2.1" />
        </g>
      )}

      {/* 8. WHALE — joyful breaching whale arcing over gentle ripples with curved spout */}
      {id === 'whale' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {/* Playful twin curved water spout */}
          <path
            d="M27 21 C27 14 22 10 17 12 M27 21 C27 13 33 9 38 12"
            fill="none"
            stroke={blue}
            strokeWidth="2.4"
          />
          <circle cx="15.5" cy="14.5" r="1.6" fill={blue} stroke="none" />
          <circle cx="39.5" cy="15" r="1.6" fill={blue} stroke="none" />
          {/* Plump arcing whale body + upturned fluke tail */}
          <path
            d="M9 39 C9 25 19 20 31 20 C41 20 46 27 46 35 C49 32 52 27 57 26 C57 31 54 36 50 38 C54 40 57 42 58 45 C52 46 48 43 45 41 C40 46 32 48 22 48 C13 48 9 44 9 39 Z"
            fill={blue}
          />
          {/* Glossy back highlight */}
          <path d="M16 27 C21 23.5 29 22.5 36 24" fill="none" stroke={sheen} strokeWidth="2.3" />
          {/* Ribbed cream belly */}
          <path
            d="M11 41 C17 42 26 42 35 40 C31 46 24 47.5 18 47 C13 46.5 11 44 11 41 Z"
            fill={cream}
            stroke="none"
          />
          <path d="M17 42.5 V46.5 M23 42 V46.5 M29 41.5 V45.5" stroke={blue} strokeWidth="1.25" opacity="0.55" />
          {/* Re-stroke contour around belly */}
          <path
            d="M9 39 C9 44 13 48 22 48 C32 48 40 46 45 41"
            fill="none"
          />
          {/* Sweeping pectoral flipper */}
          <path d="M31 41 C32 47 37 50 40 47 C40 44 37 41 34 40" fill={blue} />
          {/* Bright eye, rosy cheek & smile */}
          <circle cx="19" cy="34.5" r="2.2" fill={ink} stroke="none" />
          <circle cx="18.3" cy="33.7" r="0.85" fill="#ffffff" stroke="none" />
          <ellipse cx="23.5" cy="37.5" rx="2.3" ry="1.3" fill={blush} opacity="0.45" stroke="none" />
          <path d="M11 40.5 Q17 42.5 24 39.5" fill="none" strokeWidth="1.6" />
          {/* Soft sea ripples underneath */}
          <path d="M8 54 Q16 51 24 54 Q32 57 40 54 Q48 51 56 54" fill="none" stroke={blue} strokeWidth="2.1" opacity="0.7" />
        </g>
      )}

      {/* 9. BOAT — billowing sailboat with fluttering pennant riding soft sea waves */}
      {id === 'boat' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {/* Slightly heeled wooden mast & fluttering top pennant */}
          <path d="M32 10 L30 41" strokeWidth="2.4" />
          <path d="M32 10 C37 9 41 11 44 10 C41 13 37 14 31.8 14 Z" fill={orange} strokeWidth="1.6" />
          {/* Wind-billowed curved mainsail */}
          <path
            d="M31 15 C21 21 15 30 13 38 C20 39.5 26 39 30.5 38 Z"
            fill={red}
          />
          <path d="M25 22 C21 26 18.5 31 17.5 35" fill="none" stroke={sheen} strokeWidth="2" />
          {/* Curved golden jib sail */}
          <path
            d="M33 18 C42 23 47 30 50 38 C43 39 38 38.5 32.5 38 Z"
            fill={yellow}
          />
          {/* Sweeping wooden hull with waterline stripe & brass porthole */}
          <path
            d="M9 41 C22 43 42 43 55 40 C53 47 48 52 42 52 L20 52 C14 52 10 47 9 41 Z"
            fill={blue}
          />
          <path d="M12 45.5 Q32 47.5 52 45" fill="none" stroke={cream} strokeWidth="2.1" opacity="0.85" />
          <circle cx="24" cy="48.5" r="2" fill={cream} strokeWidth="1.3" />
          <circle cx="33" cy="48.5" r="2" fill={cream} strokeWidth="1.3" />
          {/* Curled wavelets */}
          <path d="M7 55 Q15 51.5 23 55 Q31 58.5 39 55 Q47 51.5 56 55" fill="none" stroke={blue} strokeWidth="2.3" />
        </g>
      )}

      {/* 10. KITE — breezy tilted kite with bowed paper panels & fluttering ribbon bows */}
      {id === 'kite' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {/* Flowing curly tail string */}
          <path
            d="M36 41 C41 47 31 51 38 56 C43 59 49 57 52 53"
            fill="none"
            strokeWidth="1.8"
          />
          {/* Fluttering ribbon bows along tail */}
          <g transform="translate(37 47) rotate(-18)">
            <path d="M0 0 L-4.5 -2.6 L-4.5 2.6 Z M0 0 L4.5 -2.6 L4.5 2.6 Z" fill={blue} strokeWidth="1.3" />
          </g>
          <g transform="translate(45 57) rotate(24)">
            <path d="M0 0 L-4.2 -2.4 L-4.2 2.4 Z M0 0 L4.2 -2.4 L4.2 2.4 Z" fill={green} strokeWidth="1.3" />
          </g>
          {/* Soaring bowed kite tilted in breeze */}
          <g transform="rotate(-15 30 25)">
            <path
              d="M30 6 C36 13 42 18 46 23 C41 31 35 39 30 44 C25 39 19 31 14 23 C18 18 24 13 30 6 Z"
              fill={red}
            />
            {/* Warm yellow & orange quarter accents */}
            <path d="M30 6 C36 13 42 18 46 23 L30 23 Z" fill={yellow} stroke="none" />
            <path d="M14 23 L30 23 L30 44 C25 39 19 31 14 23 Z" fill={yellow} stroke="none" />
            {/* Re-stroke outer kite contour + slender bamboo cross spars */}
            <path
              d="M30 6 C36 13 42 18 46 23 C41 31 35 39 30 44 C25 39 19 31 14 23 C18 18 24 13 30 6 Z"
              fill="none"
            />
            <path d="M30 6.5 L30 43.5 M14.5 23 L45.5 23" fill="none" strokeWidth={fine} />
            <circle cx="30" cy="23" r="2.2" fill={cream} strokeWidth="1.3" />
            <path d="M25 14 L21 19" fill="none" stroke={sheen} strokeWidth="1.9" />
          </g>
        </g>
      )}

      {/* 11. TRAIN — chubby storybook steam engine puffing three cloudlets */}
      {id === 'train' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {/* Track shadow */}
          <path d="M8 55 H56" stroke={ink} strokeWidth="2.2" opacity="0.25" />
          {/* Three rising organic steam puffs */}
          <circle cx="43" cy="17" r="3.4" fill={cream} strokeWidth="1.5" />
          <path
            d="M35 12 C35 8.5 39 7 42 9 C45 7.5 49 9.5 48.5 13 C46 15 37 15 35 12 Z"
            fill={cream}
            strokeWidth="1.5"
          />
          <circle cx="28" cy="10" r="2.4" fill={cream} strokeWidth="1.4" />
          {/* Flared smokestack */}
          <path d="M40 28 L39 20 L47 20 L46 28 Z" fill={blue} />
          <rect x="37.5" y="18.5" width="11" height="3.2" rx="1.5" fill={yellow} />
          {/* Cozy driver cab */}
          <path
            d="M11 22 C11 19 13 18 16 18 L27 18 C29 18 30 19 30 22 L30 45 L11 45 Z"
            fill={yellow}
          />
          {/* Overhanging curved cab roof */}
          <path d="M9 19 C15 15 26 15 32 19 Z" fill={blue} />
          {/* Arched cab window */}
          <path d="M15 24 C15 21.5 25 21.5 25 24 L25 32 L15 32 Z" fill={cream} />
          {/* Plump red boiler barrel */}
          <path
            d="M28 27 L49 27 C52 27 54 30 54 36 C54 42 52 45 49 45 L28 45 Z"
            fill={red}
          />
          {/* Brass boiler band & headlamp */}
          <line x1="36" y1="27.5" x2="36" y2="44.5" stroke={yellow} strokeWidth="2.6" />
          <path d="M31 31 H48" stroke={sheen} strokeWidth="2" />
          {/* Cowcatcher */}
          <path d="M51 45 L58 51 L49 51 Z" fill={yellow} />
          {/* Big & small spoke-hubbed wheels + connecting rod */}
          <circle cx="20" cy="48" r="6.8" fill={blue} />
          <circle cx="20" cy="48" r="2.7" fill={yellow} strokeWidth="1.4" />
          <circle cx="42" cy="49" r="5.6" fill={blue} />
          <circle cx="42" cy="49" r="2.2" fill={yellow} strokeWidth="1.4" />
          <line x1="20" y1="48" x2="42" y2="49" stroke={cream} strokeWidth="2.2" />
          {kawaiiFace(41.5, 36.5, 0.78)}
        </g>
      )}

      {/* 12. LANTERN — warm ribbed festival paper lantern with swaying tassel */}
      {id === 'lantern' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {/* Curved top wire bail */}
          <path d="M24 14 C24 7 40 7 40 14" fill="none" strokeWidth="2.1" />
          {/* Swaying crimson silk tassel underneath */}
          <path d="M32 50 C32 53 33 56 34 59 M30 53 C29 56 28.5 58 29 59.5 M34 53 C35.5 55.5 36.5 57.5 37 59" fill="none" stroke={red} strokeWidth="2" />
          <circle cx="32" cy="51.5" r="2.3" fill={red} strokeWidth="1.5" />
          {/* Softly swelling paper globe */}
          <path
            d="M21 16 C12 21 11 38 21 46 L43 46 C53 38 52 21 43 16 Z"
            fill={yellow}
          />
          {/* Warm inner candlelight glow & delicate vermilion band */}
          <ellipse cx="32" cy="31" rx="11" ry="11" fill={cream} opacity="0.45" stroke="none" />
          <path d="M15 31 Q32 34 49 31" fill="none" stroke={orange} strokeWidth="2.2" opacity="0.65" />
          {/* Curved bamboo ribs */}
          <path d="M25 16.5 C20 24 20 38 25 45.5" fill="none" strokeWidth={fine} opacity="0.6" />
          <path d="M39 16.5 C44 24 44 38 39 45.5" fill="none" strokeWidth={fine} opacity="0.6" />
          {/* Wooden top & bottom collars */}
          <rect x="21" y="13" width="22" height="5" rx="2.2" fill={red} />
          <rect x="22.5" y="45" width="19" height="4.8" rx="2.2" fill={red} />
          {kawaiiFace(32, 31, 0.9)}
        </g>
      )}

      {/* 13. SUN — radiant warm storybook sun with alternating wavy & droplet rays */}
      {id === 'sun' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {/* Alternating organic rays around center */}
          <g fill={orange}>
            <path d="M32 5 C34 9 35 11 32 13 C29 11 30 9 32 5 Z" />
            <path d="M32 59 C34 55 35 53 32 51 C29 53 30 55 32 59 Z" />
            <path d="M5 32 C9 30 11 29 13 32 C11 35 9 34 5 32 Z" />
            <path d="M59 32 C55 30 53 29 51 32 C53 35 55 34 59 32 Z" />
          </g>
          <g stroke={orange} strokeWidth="2.6" fill="none">
            <path d="M13 13 C15.5 15 16.5 17 18.5 18.5" />
            <path d="M51 13 C48.5 15 47.5 17 45.5 18.5" />
            <path d="M13 51 C15.5 49 16.5 47 18.5 45.5" />
            <path d="M51 51 C48.5 49 47.5 47 45.5 45.5" />
          </g>
          {/* Plump hand-drawn sun disc */}
          <circle cx="32" cy="32" r="15.5" fill={yellow} />
          <path d="M23 24 C26 20.5 31 19.5 36 20.5" fill="none" stroke={sheen} strokeWidth="2.4" />
          <path
            d="M44 24 C47 30 45 39 39 44 C34 47 28 47 24 44 C33 45 42 38 44 24 Z"
            fill={shade}
            stroke="none"
          />
          {kawaiiFace(32, 32.5, 1)}
        </g>
      )}

      {/* 14. MOON — dreamy tilted storybook crescent cradling a dangling star */}
      {id === 'moon' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {/* Fine string & dangling little star */}
          <path d="M40 16 L41 25" fill="none" strokeWidth="1.35" opacity="0.7" />
          <path
            d="M41 24 L42.8 28.2 L47.2 29.8 L42.8 31.4 L41 35.6 L39.2 31.4 L34.8 29.8 L39.2 28.2 Z"
            fill={orange}
            strokeWidth="1.45"
          />
          {/* Companion twinkling dots */}
          <path
            d="M50 18 L51.1 20.8 L54 21.8 L51.1 22.8 L50 25.6 L48.9 22.8 L46 21.8 L48.9 20.8 Z"
            fill={blue}
            stroke="none"
          />
          <circle cx="49" cy="40" r="2.1" fill={blue} stroke="none" />
          {/* Tilted plump crescent moon */}
          <path
            d="M42 12 C27 10 14 21 14 35 C14 48 25 56 39 54 C45 53 49 50 52 46 C42 47 33 41 31 32 C29 23 34 16 42 12 Z"
            fill={yellow}
          />
          <path d="M21 25 C19 31 19 38 22 43" fill="none" stroke={sheen} strokeWidth="2.3" />
          {kawaii && (
            <g>
              <path d="M22.5 34 Q24.5 36.2 26.5 34" fill="none" stroke={ink} strokeWidth="1.65" />
              <ellipse cx="23.5" cy="38.2" rx="2.1" ry="1.2" fill={blush} opacity="0.58" stroke="none" />
            </g>
          )}
        </g>
      )}

      {/* 15. CLOUD — billowing scalloped storybook cumulus with soft sky-blue belly shade */}
      {id === 'cloud' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {/* Tiny floating trailing cloud puff */}
          <path
            d="M49 20 C49 17.5 52 16.5 54 18 C56 17.5 58 19.5 57.5 21.5 C56 23 50 23 49 20 Z"
            fill="#eef6fc"
            strokeWidth="1.5"
          />
          {/* Main billowing cumulus silhouette */}
          <path
            d="M15 47 L47 47 C53.5 47 57.5 42.5 57 36.5 C56.5 31 52 27.5 46.5 28 C45 20 38 15 30 16.5 C24 17.5 20 22 19 27.5 C12.5 27.5 8 32 8 38 C8 43.5 11 47 15 47 Z"
            fill="#f2f8fc"
          />
          {/* Soft cool underside crescent shadow */}
          <path
            d="M13 43 C20 45 42 45 53 41 C52 45 49 46.5 45 46.5 L16 46.5 C13 46.5 11.5 45 13 43 Z"
            fill={blue}
            opacity="0.22"
            stroke="none"
          />
          {/* Fluffy interior puff line */}
          <path d="M22 28 C25 25 29 25 32 27" fill="none" stroke={ink} strokeWidth={fine} opacity="0.35" />
          <path d="M26 21 C30 19 35 19.5 38 22" fill="none" stroke="#ffffff" strokeWidth="2.4" />
          {kawaiiFace(32, 36, 0.95)}
        </g>
      )}

      {/* 16. STAR — chubby soft-cornered tilted star with golden facets & twin sparkles */}
      {id === 'star' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          {/* Twin flanking sparkles */}
          <path
            d="M11 15 L12.3 18.2 L15.5 19.5 L12.3 20.8 L11 24 L9.7 20.8 L6.5 19.5 L9.7 18.2 Z"
            fill={orange}
            stroke="none"
          />
          <circle cx="53" cy="18" r="2.2" fill={blue} stroke="none" />
          <g transform="rotate(6 32 33)">
            {/* Plump curved-tip storybook star */}
            <path
              d="M32 9 C34.5 9 37 19 39.5 21 C42 23 53 23 54 25.5 C55 28 46 34.5 45 37.5 C44 40.5 47.5 51 45 52.5 C42.5 54 34.5 47 32 47 C29.5 47 21.5 54 19 52.5 C16.5 51 20 40.5 19 37.5 C18 34.5 9 28 10 25.5 C11 23 22 23 24.5 21 C27 19 29.5 9 32 9 Z"
              fill={yellow}
            />
            {/* Warm bottom-right facet shadow & cream glint */}
            <path
              d="M32 33 L44 38 L44.5 51 L32 45.5 Z"
              fill={shade}
              stroke="none"
            />
            <path d="M27 22 L31 14" fill="none" stroke={sheen} strokeWidth="2.3" />
            {kawaiiFace(32, 33, 0.92)}
          </g>
        </g>
      )}

      {/* Legacy fallbacks matching the same handcrafted storybook craft */}
      {id === 'bear' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          <g transform="rotate(-4 32 34)">
            <circle cx="17" cy="18" r="7" fill={orange} />
            <circle cx="17" cy="18" r="3.4" fill={cream} stroke="none" />
            <circle cx="47" cy="18" r="7" fill={orange} />
            <circle cx="47" cy="18" r="3.4" fill={cream} stroke="none" />
            <path
              d="M14 35 C14 23 22 17 32 17 C42 17 50 23 50 35 C50 46 42 52 32 52 C22 52 14 46 14 35 Z"
              fill={orange}
            />
            <ellipse cx="32" cy="40.5" rx="9" ry="7" fill={cream} stroke="none" />
            <ellipse cx="24.5" cy="31.5" rx="2.2" ry="2.6" fill={ink} stroke="none" />
            <ellipse cx="39.5" cy="31.5" rx="2.2" ry="2.6" fill={ink} stroke="none" />
            <circle cx="24" cy="30.5" r="0.9" fill="#ffffff" stroke="none" />
            <circle cx="39" cy="30.5" r="0.9" fill="#ffffff" stroke="none" />
            <ellipse cx="32" cy="37.5" rx="3.4" ry="2.3" fill={ink} stroke="none" />
            <path d="M28.5 41.5 Q32 44.5 35.5 41.5" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}
      {id === 'rabbit' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          <g transform="rotate(4 32 36)">
            <path d="M24 27 C20 17 20 8 25 8 C29 8 30 17 29 26 Z" fill={cream} />
            <path d="M25 12 C27 14 27 20 26.5 23 L24 23 C23 19 23.5 14 25 12 Z" fill={blush} opacity="0.5" stroke="none" />
            {/* One cute flopped ear */}
            <path d="M36 26 C38 16 44 10 49 13 C52 16 47 24 41 28 Z" fill={cream} />
            <path
              d="M17 38 C17 28 24 23 32 23 C40 23 47 28 47 38 C47 47 41 53 32 53 C23 53 17 47 17 38 Z"
              fill={cream}
            />
            <ellipse cx="26" cy="36.5" rx="2.1" ry="2.5" fill={ink} stroke="none" />
            <ellipse cx="38" cy="36.5" rx="2.1" ry="2.5" fill={ink} stroke="none" />
            <circle cx="25.5" cy="35.6" r="0.85" fill="#ffffff" stroke="none" />
            <circle cx="37.5" cy="35.6" r="0.85" fill="#ffffff" stroke="none" />
            <ellipse cx="21" cy="40.5" rx="2.4" ry="1.4" fill={blush} opacity="0.5" stroke="none" />
            <ellipse cx="43" cy="40.5" rx="2.4" ry="1.4" fill={blush} opacity="0.5" stroke="none" />
            <polygon points="30.2,40 33.8,40 32,42.3" fill={blush} stroke="none" />
            <path d="M29 44 Q32 46.5 35 44" fill="none" strokeWidth={fine} />
          </g>
        </g>
      )}
      {id === 'cat' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          <g transform="rotate(-5 32 34)">
            <path d="M17 26 L15 11 L28 19 Z" fill={yellow} />
            <path d="M47 26 L49 11 L36 19 Z" fill={yellow} />
            <path
              d="M15 35 C15 24 22 19 32 19 C42 19 49 24 49 35 C49 46 42 52 32 52 C22 52 15 46 15 35 Z"
              fill={yellow}
            />
            <ellipse cx="25" cy="34" rx="2.2" ry="2.6" fill={ink} stroke="none" />
            <ellipse cx="39" cy="34" rx="2.2" ry="2.6" fill={ink} stroke="none" />
            <circle cx="24.5" cy="33" r="0.9" fill="#ffffff" stroke="none" />
            <circle cx="38.5" cy="33" r="0.9" fill="#ffffff" stroke="none" />
            <path d="M28 40 Q30 42.5 32 40 Q34 42.5 36 40" fill="none" strokeWidth={fine} />
            <path d="M11 35 H18 M11 39 H18 M46 35 H53 M46 39 H53" strokeWidth={fine} />
          </g>
        </g>
      )}
      {id === 'sprout' && (
        <g stroke={ink} strokeWidth={out} strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 53 C22 49 42 49 48 53 Z" fill={orange} />
          <path d="M32 50 C31 40 32 32 33 25" fill="none" strokeWidth="2.6" />
          <path d="M32 32 C20 32 13 25 14 16 C23 15 31 22 32 32 Z" fill={green} />
          <path d="M32 35 C44 35 50 28 49 19 C40 18 33 25 32 35 Z" fill={green} />
          <path d="M19 21 Q25 24 30 30 M44 24 Q39 27 34 33" fill="none" strokeWidth={fine} />
        </g>
      )}
    </svg>
  );
}

/**
 * Handcrafted multi-tone wooden & risograph toy emblems for Playroom cards.
 * Drawn on a 40×40 canvas using theme piece pigments and crisp ink contours
 * so every puzzle and free-play station feels like a real physical toy.
 */
export function GameIcon({ iconKey, size = 24 }: { iconKey: string; size?: number }) {
  const ink = 'var(--ink)';
  const cream = '#fdf8ee';
  const red = 'var(--piece-red)';
  const blue = 'var(--piece-blue)';
  const yellow = 'var(--piece-yellow)';
  const green = 'var(--piece-green)';
  const purple = 'var(--piece-purple)';
  const orange = 'var(--piece-orange)';
  const out = 1.85;
  const fine = 1.3;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      stroke={ink}
      strokeWidth={out}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {/* 1. Pattern Squares — 2×2 wooden inlay board with painted motifs + mystery slot */}
      {iconKey === 'matrices' && (
        <g transform="rotate(-3 20 20)">
          <rect x="4" y="4" width="14.5" height="14.5" rx="3.4" fill={cream} />
          <circle cx="11.25" cy="11.25" r="3.9" fill={red} strokeWidth={fine} />

          <rect x="21.5" y="4" width="14.5" height="14.5" rx="3.4" fill={cream} />
          <path d="M28.75 7.2 L32.6 11.25 L28.75 15.3 L24.9 11.25 Z" fill={blue} strokeWidth={fine} />

          <rect x="4" y="21.5" width="14.5" height="14.5" rx="3.4" fill={cream} />
          <path d="M11.25 24.6 L15.2 32.2 L7.3 32.2 Z" fill={green} strokeWidth={fine} />

          <rect
            x="21.5"
            y="21.5"
            width="14.5"
            height="14.5"
            rx="3.4"
            fill={yellow}
            fillOpacity="0.35"
            strokeDasharray="3 2.4"
          />
          <path
            d="M28.75 24.8 L29.8 27.6 L32.6 28.75 L29.8 29.8 L28.75 32.6 L27.7 29.8 L24.9 28.75 L27.7 27.6 Z"
            fill={orange}
            stroke="none"
          />
        </g>
      )}

      {/* 2. Balance Scales — wooden fulcrum, gently tilted beam & colorful geometric weights */}
      {iconKey === 'balance' && (
        <g>
          {/* Wooden base & tapered fulcrum */}
          <path d="M11 34.5 H29" strokeWidth="2.4" />
          <path d="M20 15.5 L13.5 34.5 H26.5 Z" fill={yellow} />
          {/* Tilted wooden beam */}
          <g transform="rotate(-7 20 16)">
            <rect x="5" y="14" width="30" height="3.6" rx="1.8" fill={orange} />
            {/* Left weight block */}
            <rect x="7" y="6.5" width="7.2" height="7.5" rx="2" fill={red} />
            {/* Right sphere & small weight */}
            <circle cx="29.5" cy="10.2" r="3.9" fill={blue} />
            <circle cx="28.3" cy="9" r="1.1" fill={cream} stroke="none" />
          </g>
          <circle cx="20" cy="16" r="2.3" fill={cream} />
        </g>
      )}

      {/* 3. Ring Towers — warm wooden peg board with colorful stacking beads & transfer arc */}
      {iconKey === 'tower' && (
        <g>
          {/* Dashed movement arc */}
          <path d="M11.5 11 C15 5 24 5 27.5 12" stroke={orange} strokeWidth="1.5" strokeDasharray="2.4 2.2" />
          {/* Peg dowels */}
          <path d="M11 11 V31 M20 16 V31 M29 20 V31" strokeWidth="2.1" />
          {/* Wooden base tray */}
          <rect x="4" y="30.5" width="32" height="5" rx="2.4" fill={orange} />
          {/* Stacked glossy beads */}
          <circle cx="11" cy="26.5" r="3.8" fill={red} />
          <circle cx="11" cy="18.8" r="3.8" fill={yellow} />
          <circle cx="20" cy="26.5" r="3.8" fill={blue} />
          <circle cx="29" cy="26.5" r="3.8" fill={green} />
          {/* Tiny specular glints */}
          <circle cx="9.8" cy="17.6" r="1" fill={cream} stroke="none" />
          <circle cx="18.8" cy="25.3" r="1" fill={cream} stroke="none" />
          <circle cx="27.8" cy="25.3" r="1" fill={cream} stroke="none" />
        </g>
      )}

      {/* 4. Rule Sorter — fanned trio of illustrated wooden/paper sorting cards */}
      {iconKey === 'cardsort' && (
        <g>
          <g transform="rotate(11 24 21)">
            <rect x="16" y="8" width="17" height="24" rx="3.4" fill={green} />
          </g>
          <g transform="rotate(2 20 20)">
            <rect x="12" y="7" width="17" height="24" rx="3.4" fill={yellow} />
          </g>
          <g transform="rotate(-8 16 21)">
            <rect x="7" y="8" width="18" height="25" rx="3.4" fill={cream} />
            <path
              d="M16 14.5 L17.8 18.2 L21.8 18.8 L18.9 21.5 L19.6 25.5 L16 23.6 L12.4 25.5 L13.1 21.5 L10.2 18.8 L14.2 18.2 Z"
              fill={red}
              strokeWidth={fine}
            />
          </g>
        </g>
      )}

      {/* 5. Stepping Stones — winding garden path with glowing memory stones */}
      {iconKey === 'corsi' && (
        <g>
          {/* Dotted garden path connecting stones */}
          <path d="M11 29 C13 21 18 19 21 19 C24 19 28 15 29 11" stroke={green} strokeWidth="1.6" strokeDasharray="2.4 2.4" />
          <rect x="5" y="7" width="9" height="8" rx="3.2" fill={cream} />
          <rect x="24.5" y="5.5" width="10" height="9" rx="3.5" fill={yellow} />
          <path d="M29.5 7.7 L30.3 9.4 L32 10 L30.3 10.6 L29.5 12.3 L28.7 10.6 L27 10 L28.7 9.4 Z" fill={orange} stroke="none" />
          <rect x="15.5" y="15.5" width="9.5" height="8.5" rx="3.2" fill={blue} />
          <rect x="6" y="25" width="9.5" height="8.5" rx="3.2" fill={red} />
          <rect x="25" y="25.5" width="9.5" height="8.5" rx="3.2" fill={cream} />
        </g>
      )}

      {/* 6. School of Fish — cheerful center coral fish swimming opposite two blue flankers */}
      {iconKey === 'flanker' && (
        <g>
          {/* Top-left blue flanker pointing left */}
          <path d="M7 11 C10 7.5 15 7.5 17 11 C15 14.5 10 14.5 7 11 Z" fill={blue} strokeWidth="1.5" />
          <path d="M17 11 L20.5 8.5 L20.5 13.5 Z" fill={blue} strokeWidth="1.5" />
          {/* Bottom-right blue flanker pointing left */}
          <path d="M20 30 C23 26.5 28 26.5 30 30 C28 33.5 23 33.5 20 30 Z" fill={blue} strokeWidth="1.5" />
          <path d="M30 30 L33.5 27.5 L33.5 32.5 Z" fill={blue} strokeWidth="1.5" />
          {/* Bold hero coral fish in center pointing right */}
          <path d="M11 20.5 L6 16.5 L6 24.5 Z" fill={orange} />
          <path d="M11 20.5 C14 14.5 24 14.5 31.5 20.5 C24 26.5 14 26.5 11 20.5 Z" fill={red} />
          <circle cx="25" cy="19.5" r="1.4" fill={cream} stroke="none" />
          <circle cx="25.3" cy="19.5" r="0.7" fill={ink} stroke="none" />
          <circle cx="34.5" cy="16.5" r="1.3" fill={blue} stroke="none" />
        </g>
      )}

      {/* 7. Sun & Moon — warm golden sun & cobalt crescent tokens paired playfully */}
      {iconKey === 'inhibition' && (
        <g>
          {/* Upper-left sunny medallion */}
          <g stroke={orange} strokeWidth="1.7">
            <path d="M13.5 4.5 V6.8 M13.5 20.2 V22.5 M4.5 13.5 H6.8 M20.2 13.5 H22.5 M7.3 7.3 L9 9 M18 18 L19.7 19.7 M19.7 7.3 L18 9 M9 18 L7.3 19.7" />
          </g>
          <circle cx="13.5" cy="13.5" r="5.8" fill={yellow} />
          {/* Lower-right crescent moon */}
          <path
            d="M31.5 18.5 C24.5 18.5 20.5 24.5 21.5 30.5 C22.5 35.5 28 37.5 33.5 35 C29 34 27 30 28 25.5 C28.6 22.4 29.8 20.2 31.5 18.5 Z"
            fill={blue}
          />
          <circle cx="33.5" cy="24" r="1.5" fill={yellow} stroke="none" />
        </g>
      )}

      {/* 8. Block Builder — inlaid 2×2 Kohs wooden blocks with diagonal crimson & cream splits */}
      {iconKey === 'blocks' && (
        <g transform="rotate(-3 20 20)">
          <rect x="6" y="6" width="28" height="28" rx="4" fill={cream} />
          {/* Diagonal crimson facets */}
          <path d="M6 10 Q6 6 10 6 L20 6 L6 20 Z" fill={red} stroke="none" />
          <path d="M20 20 L34 20 L34 30 Q34 34 30 34 Z" fill={red} stroke="none" />
          <path d="M20 6 L30 6 Q34 6 34 10 L34 20 Z" fill={orange} opacity="0.65" stroke="none" />
          <path d="M6 20 L20 20 L20 34 L10 34 Q6 34 6 30 Z" fill={yellow} opacity="0.55" stroke="none" />
          {/* Crisp carved wooden grid & diagonal cuts */}
          <rect x="6" y="6" width="28" height="28" rx="4" fill="none" />
          <path d="M20 6 V34 M6 20 H34" />
          <path d="M20 6 L6 20 M20 20 L34 34" strokeWidth={fine} />
        </g>
      )}

      {/* 9. Slide Escape — wooden puzzle frame with red shuttle sliding toward right gate */}
      {iconKey === 'sliding' && (
        <g>
          {/* Recessed wooden frame with open exit notch on right */}
          <path
            d="M34 14 V9 A3 3 0 0 0 31 6 H9 A3 3 0 0 0 6 9 V31 A3 3 0 0 0 9 34 H31 A3 3 0 0 0 34 31 V26"
            fill={cream}
          />
          {/* Hero red sliding shuttle */}
          <rect x="9.5" y="16.5" width="14.5" height="7" rx="2.2" fill={red} />
          <path d="M18 18.4 L20.5 20 L18 21.6" stroke={cream} strokeWidth="1.6" />
          {/* Vertical & horizontal wooden blocker pieces */}
          <rect x="26.5" y="9" width="5" height="14" rx="2" fill={blue} />
          <rect x="10" y="26.5" width="13.5" height="4.8" rx="1.8" fill={yellow} />
          <rect x="10" y="9.2" width="11" height="4.5" rx="1.8" fill={green} />
        </g>
      )}

      {/* 10. Secret Code — wooden Mastermind peg bar with colorful glass pegs & key pins */}
      {iconKey === 'mastermind' && (
        <g>
          <rect x="4" y="7" width="32" height="12" rx="4" fill={cream} />
          <circle cx="10.5" cy="13" r="3.2" fill={red} />
          <circle cx="18.5" cy="13" r="3.2" fill={yellow} />
          <circle cx="26.5" cy="13" r="3.2" fill={blue} />
          <circle cx="32.5" cy="11.2" r="1.2" fill={ink} stroke="none" />
          <circle cx="32.5" cy="14.8" r="1.2" fill={green} stroke="none" />

          <rect x="4" y="21.5" width="32" height="12" rx="4" fill={cream} />
          <circle cx="10.5" cy="27.5" r="3.2" fill={green} />
          <circle cx="18.5" cy="27.5" r="3.2" fill={purple} />
          <circle cx="26.5" cy="27.5" r="3.2" fill={orange} />
          <circle cx="32.5" cy="25.7" r="1.2" fill={ink} stroke="none" />
          <circle cx="32.5" cy="29.3" r="1.2" fill={ink} stroke="none" />
        </g>
      )}

      {/* 11. Picture Sudoku — warm 3×3 wooden board filled with tiny painted symbols */}
      {iconKey === 'sudoku' && (
        <g>
          <rect x="5" y="5" width="30" height="30" rx="4" fill={cream} />
          <rect x="25" y="25" width="10" height="10" rx="2" fill={yellow} fillOpacity="0.4" stroke="none" />
          <path d="M15 5 V35 M25 5 V35 M5 15 H35 M5 25 H35" strokeWidth={fine} />
          <rect x="5" y="5" width="30" height="30" rx="4" fill="none" />
          {/* Colorful miniature tokens */}
          <circle cx="10" cy="10" r="2.7" fill={red} strokeWidth="1.2" />
          <path d="M20 7.5 L22.5 12.2 L17.5 12.2 Z" fill={blue} strokeWidth="1.2" />
          <circle cx="30" cy="20" r="2.7" fill={green} strokeWidth="1.2" />
          <rect x="7.7" y="17.7" width="4.6" height="4.6" rx="1.2" fill={yellow} strokeWidth="1.2" />
          <circle cx="20" cy="30" r="2.7" fill={purple} strokeWidth="1.2" />
        </g>
      )}

      {/* 12. Trail Blazer — winding dotted path between alternating colored circles & squares */}
      {iconKey === 'trails' && (
        <g>
          <path
            d="M12 11 C20 11 26 9 28 13 C30 18 14 21 12 26 C11 30 22 30 28 29"
            stroke={orange}
            strokeWidth="1.8"
            strokeDasharray="2.8 2.4"
          />
          <circle cx="10.5" cy="10.5" r="4.8" fill={red} />
          <rect x="24" y="6.5" width="9" height="9" rx="2.2" fill={yellow} />
          <rect x="6.5" y="24" width="9" height="9" rx="2.2" fill={blue} />
          <circle cx="29" cy="29" r="4.8" fill={green} />
          <circle cx="10.5" cy="10.5" r="1.4" fill={cream} stroke="none" />
          <circle cx="29" cy="29" r="1.4" fill={cream} stroke="none" />
        </g>
      )}

      {/* 13. Marble Run (Free Play) — wooden ramp channels + rolling colorful glass marbles */}
      {iconKey === 'marbles' && (
        <g>
          {/* Wooden ramps */}
          <path d="M5 17 L24 21" stroke={orange} strokeWidth="3.8" />
          <path d="M5 17 L24 21" stroke={ink} strokeWidth="1.5" />
          <path d="M35 28 L15 33" stroke={green} strokeWidth="3.8" />
          <path d="M35 28 L15 33" stroke={ink} strokeWidth="1.5" />
          {/* Rolling glass marbles */}
          <circle cx="12.5" cy="11.5" r="4.6" fill={red} />
          <circle cx="11" cy="10" r="1.3" fill={cream} stroke="none" />
          <circle cx="28" cy="24.5" r="4.4" fill={blue} />
          <circle cx="26.6" cy="23.1" r="1.2" fill={cream} stroke="none" />
          <circle cx="10.5" cy="30" r="3.4" fill={yellow} />
        </g>
      )}

      {/* 14. Shape Studio (Free Play) — joyful balancing wooden Montessori/Bauhaus sculpture */}
      {iconKey === 'atelier' && (
        <g>
          {/* Grounded arch base */}
          <path d="M7 33 C7 22 25 22 25 33 Z" fill={blue} />
          {/* Leaning coral triangle */}
          <path d="M21 33 L35 33 L29 14 Z" fill={red} />
          {/* Floating sunlit sphere & sage bar */}
          <circle cx="14.5" cy="14" r="5.2" fill={yellow} />
          <circle cx="12.8" cy="12.4" r="1.4" fill={cream} stroke="none" />
          <rect x="20" y="7" width="12" height="4.8" rx="2.2" transform="rotate(-12 26 9.5)" fill={green} />
        </g>
      )}

      {/* 15. Sound Loom (Free Play) — wooden chime frame with sliding colorful beads & sound ripples */}
      {iconKey === 'loom' && (
        <g>
          {/* Side wooden frame rails */}
          <rect x="4.5" y="7" width="3.8" height="26" rx="1.8" fill={orange} />
          <rect x="31.7" y="7" width="3.8" height="26" rx="1.8" fill={orange} />
          {/* Three taut chime strings */}
          <path d="M8.3 13 H31.7 M8.3 20 H31.7 M8.3 27 H31.7" strokeWidth="1.5" />
          {/* Sliding colorful tone beads */}
          <circle cx="15" cy="13" r="3.5" fill={red} />
          <circle cx="24.5" cy="20" r="3.5" fill={yellow} />
          <circle cx="17.5" cy="27" r="3.5" fill={blue} />
          <circle cx="25.5" cy="27" r="3.2" fill={green} />
          {/* Gentle sound wave arcs */}
          <path d="M13 6.5 Q15 4.5 17 6.5 M22.5 13.5 Q24.5 11.5 26.5 13.5" stroke={orange} strokeWidth="1.35" />
        </g>
      )}

      {/* 16. Drawing Pad (Free Play) — chunky wooden crayon drawing a warm rainbow squiggle */}
      {iconKey === 'draw' && (
        <g>
          <path d="M6 31 C11 25 16 34 22 28 C27 23 31 28 34 25" stroke={blue} strokeWidth="3.2" />
          <path d="M7 26 C12 21 17 29 23 23" stroke={yellow} strokeWidth="2.4" />
          <g transform="translate(22 16) rotate(-38)">
            <rect x="-11" y="-4" width="18" height="8" rx="2" fill={red} />
            <rect x="-6" y="-4" width="5" height="8" fill={cream} strokeWidth="1.2" />
            <polygon points="7,-4 14,0 7,4" fill={orange} />
          </g>
        </g>
      )}

      {/* 17. Picture Puzzle (Free Play) — 4 colorful interlocking puzzle tiles */}
      {iconKey === 'jigsaw' && (
        <g>
          <rect x="5" y="5" width="14" height="14" rx="3" fill={red} />
          <rect x="21" y="5" width="14" height="14" rx="3" fill={yellow} />
          <rect x="5" y="21" width="14" height="14" rx="3" fill={blue} />
          <rect x="21" y="21" width="14" height="14" rx="3" fill={green} />
          <circle cx="19" cy="12" r="2.8" fill={red} />
          <circle cx="12" cy="21" r="2.8" fill={blue} />
          <circle cx="28" cy="19" r="2.8" fill={yellow} />
        </g>
      )}

      {/* 18. Body & Storm (SEL / Interoception) — cozy heart + sun & cloud weather badge */}
      {iconKey === 'feelings' && (
        <g>
          <circle cx="27" cy="12" r="5.2" fill={yellow} />
          <path
            d="M20 33 C20 33 7 25.5 7 16.8 C7 12.2 10.6 9.2 14.5 9.2 C17.1 9.2 19 10.6 20 12.5 C21 10.6 22.9 9.2 25.5 9.2 C29.4 9.2 33 12.2 33 16.8 C33 25.5 20 33 20 33 Z"
            fill={red}
          />
          <path d="M13 18 Q16.5 21 20 18 Q23.5 21 27 18" stroke={cream} strokeWidth="2.1" />
        </g>
      )}

      {/* 19. Two Shoes (Perspective Taking / Double Empathy) — two friendly speech clouds bridging */}
      {iconKey === 'perspective' && (
        <g>
          <rect x="4.5" y="7" width="17" height="13.5" rx="6.5" fill={blue} />
          <polygon points="9,20 7,25 14,20" fill={blue} />
          <rect x="18.5" y="16" width="17" height="13.5" rx="6.5" fill={yellow} />
          <polygon points="31,29 33,34 26,29" fill={yellow} />
          <circle cx="11" cy="13.5" r="1.4" fill={cream} stroke="none" />
          <circle cx="15.5" cy="13.5" r="1.4" fill={cream} stroke="none" />
          <circle cx="25" cy="22.5" r="1.4" fill={ink} stroke="none" />
          <circle cx="29.5" cy="22.5" r="1.4" fill={ink} stroke="none" />
        </g>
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
      strokeWidth="1.8"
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

/**
 * Handcrafted wooden peg-board logo mark for learnfun.
 */
export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <g stroke="var(--ink)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        {/* Gently angled wooden peg rods with glossy top spheres */}
        <path d="M10.2 26 L9.4 13" strokeWidth="3.8" stroke="var(--accent)" />
        <path d="M18 26 L18 8.5" strokeWidth="3.8" stroke="var(--piece-orange)" />
        <path d="M25.8 26 L26.6 15.5" strokeWidth="3.8" stroke="var(--piece-blue)" />

        <circle cx="9.4" cy="11.6" r="3.4" fill="var(--accent)" />
        <circle cx="18" cy="7.5" r="3.6" fill="var(--piece-orange)" />
        <circle cx="26.6" cy="14.4" r="3.3" fill="var(--piece-blue)" />

        {/* Subtle sunlit highlights on wooden beads */}
        <circle cx="8.4" cy="10.5" r="0.95" fill="#fdf8ee" stroke="none" />
        <circle cx="16.9" cy="6.4" r="1.05" fill="#fdf8ee" stroke="none" />
        <circle cx="25.6" cy="13.3" r="0.9" fill="#fdf8ee" stroke="none" />

        {/* Warm wooden base */}
        <rect x="4" y="24.5" width="28" height="6.5" rx="3" fill="var(--surface-tray-edge)" />
        <path d="M7 27 H29" stroke="#fdf8ee" strokeWidth="1.2" opacity="0.45" />
      </g>
    </svg>
  );
}

/**
 * Handcrafted miniature collectible wooden toys for the Wonder Shelf.
 */
export function WonderMiniatureArt({ id, size = 56 }: { id: string; size?: number }) {
  const ink = 'var(--ink)';
  const cream = '#fdf8ee';
  const shade = 'rgba(38, 28, 20, 0.13)';
  const sheen = 'rgba(255, 253, 245, 0.58)';

  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <ellipse cx="28" cy="49.5" rx="14" ry="2.4" fill={ink} opacity="0.11" />
      <g stroke={ink} strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
        {id === 'top' && (
          <g transform="rotate(9 28 30)">
            <path d="M28 8 V17" strokeWidth="3.2" stroke="var(--piece-orange)" />
            <path d="M28 8 V17" strokeWidth="1.7" />
            <path d="M13 24 C17 34 24 44 28 48 C32 44 39 34 43 24 Z" fill="var(--piece-red)" />
            <path d="M19 32 Q28 35 37 32" fill="none" stroke={cream} strokeWidth="2.1" />
            <ellipse cx="28" cy="23.5" rx="16.5" ry="6.5" fill="var(--piece-yellow)" />
            <path d="M17 21.5 Q24 19 32 20.5" fill="none" stroke={sheen} strokeWidth="2" />
          </g>
        )}
        {id === 'crane' && (
          <g transform="rotate(-5 28 28)">
            <path d="M28 21 L7 23 L24 31 Z" fill={cream} />
            <path d="M28 21 L49 18 L32 31 Z" fill="var(--piece-blue)" />
            <path d="M22 30 L34 30 L28 45 Z" fill="var(--piece-yellow)" />
            <path d="M23 28 L16 12 L11 16 L17 17" fill="var(--piece-red)" />
            <path d="M33 29 L43 13 L45 19" fill="var(--piece-blue)" />
          </g>
        )}
        {id === 'pendulum' && (
          <>
            <rect x="9" y="8" width="38" height="4.5" rx="2.2" fill="var(--surface-tray-edge)" />
            <path d="M28 12.5 L36 37" strokeWidth="1.8" />
            <path d="M18 39 Q28 44 34 41" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="2.5 2.5" />
            <circle cx="37" cy="39" r="7.5" fill="var(--piece-yellow)" />
            <path d="M33 35.5 C34.5 33.8 37 33.5 39 34.5" fill="none" stroke={sheen} strokeWidth="2" />
          </>
        )}
        {id === 'abacus' && (
          <g transform="rotate(-2 28 28)">
            <rect x="7" y="10" width="42" height="36" rx="5" fill="var(--surface-tray)" />
            <rect x="11" y="14" width="34" height="28" rx="2.5" fill={cream} strokeWidth="1.3" />
            <line x1="11" y1="22" x2="45" y2="22" strokeWidth="1.6" />
            <line x1="11" y1="34" x2="45" y2="34" strokeWidth="1.6" />
            <circle cx="18" cy="22" r="4.1" fill="var(--piece-red)" />
            <circle cx="27" cy="22" r="4.1" fill="var(--piece-orange)" />
            <circle cx="38" cy="34" r="4.1" fill="var(--accent)" />
            <circle cx="29" cy="34" r="4.1" fill="var(--piece-blue)" />
          </g>
        )}
        {id === 'windmill' && (
          <>
            <path d="M28 25 L26 48" strokeWidth="3" stroke="var(--piece-orange)" />
            <path d="M28 25 L26 48" strokeWidth="1.6" />
            <g transform="rotate(8 28 24)">
              <path d="M28 24 C20 22 14 17 15 11 C21 11 27 16 28 24 Z" fill="var(--piece-red)" />
              <path d="M28 24 C30 16 35 10 41 11 C41 17 36 23 28 24 Z" fill="var(--piece-yellow)" />
              <path d="M28 24 C36 26 42 31 41 37 C35 37 29 32 28 24 Z" fill="var(--piece-blue)" />
              <path d="M28 24 C26 32 21 38 15 37 C15 31 20 25 28 24 Z" fill="var(--accent)" />
              <circle cx="28" cy="24" r="3.4" fill={cream} />
            </g>
          </>
        )}
        {id === 'prism' && (
          <>
            <path d="M5 29 L21 29" stroke="var(--piece-yellow)" strokeWidth="2.8" />
            <path d="M35 26 L51 20" stroke="var(--piece-red)" strokeWidth="2.2" />
            <path d="M36 30 L52 30" stroke="var(--accent)" strokeWidth="2.2" />
            <path d="M37 34 L51 40" stroke="var(--piece-blue)" strokeWidth="2.2" />
            <path d="M28 9 L46 44 L10 44 Z" fill="#eaf5fc" />
            <path d="M28 15 L20 38" fill="none" stroke="#ffffff" strokeWidth="2.2" />
          </>
        )}
        {id === 'mobile' && (
          <>
            <path d="M28 6 V16" />
            <path d="M11 18 Q28 13 45 17" fill="none" strokeWidth="2.2" />
            <path d="M13 17.5 V26 M43 17 V29 M28 15.5 V35" strokeWidth="1.4" />
            <circle cx="13" cy="30.5" r="5.2" fill="var(--piece-red)" />
            <path d="M43 29 L49 41 L37 41 Z" fill="var(--piece-blue)" />
            <rect x="23" y="35" width="10" height="10" rx="2.6" transform="rotate(-7 28 40)" fill="var(--piece-yellow)" />
          </>
        )}
        {id === 'kalimba' && (
          <g transform="rotate(-3 28 28)">
            <rect x="11" y="14" width="34" height="33" rx="11" fill="var(--surface-tray)" />
            <circle cx="28" cy="35.5" r="5.2" fill={ink} opacity="0.2" stroke="none" />
            <rect x="17" y="10" width="3.6" height="15" rx="1.6" fill="var(--piece-blue)" />
            <rect x="23" y="8" width="3.6" height="19" rx="1.6" fill="var(--accent)" />
            <rect x="29.4" y="8" width="3.6" height="19" rx="1.6" fill="var(--piece-yellow)" />
            <rect x="35.4" y="10" width="3.6" height="15" rx="1.6" fill="var(--piece-red)" />
            <line x1="13" y1="19" x2="43" y2="19" strokeWidth="2.4" />
          </g>
        )}
        {id === 'train_stamp' && (
          <g transform="rotate(-4 28 28)">
            <rect x="11" y="30" width="34" height="14" rx="4" fill="var(--piece-red)" />
            <rect x="11" y="38.5" width="34" height="5.5" rx="1.5" fill={shade} stroke="none" />
            <path d="M22 30 C22 23 23 19 28 19 C33 19 34 23 34 30 Z" fill="var(--surface-tray)" />
            <circle cx="28" cy="14" r="6.5" fill="var(--piece-orange)" />
            <path d="M25 11.5 Q28 9.5 31 11.5" fill="none" stroke={sheen} strokeWidth="1.8" />
          </g>
        )}
        {id === 'rings' && (
          <>
            <path d="M28 9 V44" strokeWidth="3.5" />
            <rect x="9" y="38" width="38" height="8" rx="4" fill="var(--piece-red)" />
            <rect x="13" y="30" width="30" height="8" rx="4" fill="var(--piece-orange)" />
            <rect x="17" y="22" width="22" height="8" rx="4" fill="var(--piece-yellow)" />
            <rect x="21" y="14" width="14" height="8" rx="4" fill="var(--accent)" />
            <circle cx="28" cy="10" r="3.4" fill="var(--piece-blue)" />
          </>
        )}
        {id === 'boat_fold' && (
          <g transform="rotate(-5 28 29)">
            <path d="M28 11 L17 31 L39 31 Z" fill={cream} />
            <path d="M7 29 L49 29 L40 43 L16 43 Z" fill="var(--piece-blue)" />
            <path d="M16 43 L28 31 L40 43 Z" fill="var(--surface-subtle)" />
            <path d="M12 47 Q28 44 44 47" fill="none" stroke="var(--piece-blue)" strokeWidth="1.8" opacity="0.6" />
          </g>
        )}
        {id === 'compass' && (
          <>
            <rect x="24" y="7" width="8" height="4.5" rx="2" fill="var(--piece-yellow)" />
            <circle cx="28" cy="30" r="17.5" fill="var(--surface-tray)" />
            <circle cx="28" cy="30" r="13.2" fill={cream} />
            <g transform="rotate(24 28 30)">
              <polygon points="28,17.5 32,30 28,28 24,30" fill="var(--piece-red)" />
              <polygon points="28,42.5 32,30 28,32 24,30" fill="var(--piece-blue)" />
            </g>
            <circle cx="28" cy="30" r="2.3" fill={ink} />
          </>
        )}
        {id === 'owl_doll' && (
          <g transform="rotate(-4 28 30)">
            <path d="M16 14 L22 18 L34 18 L40 14 C42 22 43 32 41 39 C39 45 34 47 28 47 C22 47 17 45 15 39 C13 32 14 22 16 14 Z" fill="var(--piece-purple)" />
            <ellipse cx="28" cy="39" rx="9" ry="6" fill={cream} stroke="none" />
            <circle cx="22" cy="27" r="5.2" fill={cream} />
            <circle cx="34" cy="27" r="5.2" fill={cream} />
            <circle cx="22.8" cy="27" r="2.1" fill={ink} stroke="none" />
            <circle cx="33.2" cy="27" r="2.1" fill={ink} stroke="none" />
            <circle cx="22" cy="26.2" r="0.8" fill="#ffffff" stroke="none" />
            <circle cx="32.4" cy="26.2" r="0.8" fill="#ffffff" stroke="none" />
            <polygon points="28,29 25,35 31,35" fill="var(--piece-yellow)" />
          </g>
        )}
        {id === 'tangram_cat' && (
          <g transform="rotate(4 28 30)">
            <polygon points="15,14 23,22 15,27" fill="var(--piece-orange)" />
            <polygon points="41,14 33,22 41,27" fill="var(--piece-yellow)" />
            <polygon points="15,27 41,27 28,37" fill="var(--piece-red)" />
            <polygon points="28,37 15,47 41,47" fill="var(--accent)" />
            <circle cx="23" cy="29.5" r="1.6" fill={ink} stroke="none" />
            <circle cx="33" cy="29.5" r="1.6" fill={ink} stroke="none" />
            <circle cx="22.5" cy="29" r="0.6" fill="#ffffff" stroke="none" />
            <circle cx="32.5" cy="29" r="0.6" fill="#ffffff" stroke="none" />
          </g>
        )}
        {id === 'bell' && (
          <g transform="rotate(-10 28 28)">
            <path d="M24 12 C24 7.5 32 7.5 32 12" fill="none" />
            <path d="M15 37 C15 23 20 13 28 13 C36 13 41 23 41 37 L45 41 H11 Z" fill="var(--piece-yellow)" />
            <path d="M21 20 C19 25 18.5 30 18.5 34" fill="none" stroke={sheen} strokeWidth="2.1" />
            <circle cx="28" cy="43.5" r="4.2" fill="var(--piece-orange)" />
          </g>
        )}
        {id === 'kite_spool' && (
          <g transform="rotate(-6 28 28)">
            <rect x="13" y="12" width="30" height="6.5" rx="3" fill="var(--surface-tray-edge)" />
            <rect x="13" y="37.5" width="30" height="6.5" rx="3" fill="var(--surface-tray-edge)" />
            <rect x="17" y="18.5" width="22" height="19" fill="var(--accent-tint)" />
            <path d="M17 22.5 H39 M17 28 H39 M17 33.5 H39" stroke="var(--accent)" strokeWidth="2.4" />
            <path d="M39 28 C46 28 49 36 43 46" fill="none" stroke="var(--piece-orange)" strokeWidth="2" />
            <circle cx="43" cy="46" r="2.6" fill="var(--piece-red)" stroke="none" />
          </g>
        )}
        {id === 'sundial' && (
          <>
            <ellipse cx="28" cy="35" rx="18.5" ry="11" fill="var(--surface-tray)" />
            <ellipse cx="28" cy="33" rx="15" ry="8" fill={cream} />
            <polygon points="28,13 28,33 40,30.5" fill="var(--piece-yellow)" />
            <line x1="28" y1="13" x2="28" y2="33" strokeWidth="2.2" />
          </>
        )}
        {id === 'tuning_fork' && (
          <g transform="rotate(8 28 28)">
            <path d="M28 32 V48" strokeWidth="3.5" />
            <path d="M19 10 V24 C19 30 23 32 28 32 C33 32 37 30 37 24 V10" fill="none" strokeWidth="3.5" />
            <path d="M11.5 14 C9.5 17.5 9.5 21.5 11.5 25 M44.5 14 C46.5 17.5 46.5 21.5 44.5 25" fill="none" stroke="var(--accent)" strokeWidth="2" />
          </g>
        )}
        {/* 12 Adventure World Curios */}
        {id === 'daisy_press' && (
          <g transform="rotate(-4 28 29)">
            <rect x="9" y="12" width="38" height="34" rx="5" fill="var(--surface-tray)" />
            <circle cx="14" cy="17" r="2.2" fill="var(--piece-yellow)" />
            <circle cx="42" cy="17" r="2.2" fill="var(--piece-yellow)" />
            <circle cx="14" cy="41" r="2.2" fill="var(--piece-yellow)" />
            <circle cx="42" cy="41" r="2.2" fill="var(--piece-yellow)" />
            <circle cx="28" cy="23" r="4.2" fill={cream} />
            <circle cx="28" cy="35" r="4.2" fill={cream} />
            <circle cx="22" cy="29" r="4.2" fill={cream} />
            <circle cx="34" cy="29" r="4.2" fill={cream} />
            <circle cx="28" cy="29" r="4" fill="var(--piece-yellow)" />
          </g>
        )}
        {id === 'honey_jar' && (
          <>
            <path d="M22 10 Q28 5 34 10" fill="none" strokeWidth="2" />
            <rect x="20" y="10" width="16" height="4.5" rx="2" fill="var(--surface-tray-edge)" />
            <rect x="14" y="14.5" width="28" height="31" rx="9" fill="#fdf6d8" />
            <circle cx="28" cy="30" r="7.5" fill="var(--piece-yellow)" stroke="none" opacity="0.6" />
            <circle cx="28" cy="30" r="3.6" fill="#fffdf2" stroke="none" />
            <circle cx="21" cy="22" r="1.4" fill="var(--piece-orange)" stroke="none" />
            <circle cx="35" cy="37" r="1.4" fill="var(--piece-orange)" stroke="none" />
          </>
        )}
        {id === 'conch_shell' && (
          <g transform="rotate(-10 28 29)">
            <path d="M12 37 C12 22 22 12 35 14 C44 16 46 25 40 32 C34 39 22 43 12 37 Z" fill="#f7d3c6" />
            <path d="M24 22 C28 19 35 20 36 25 C37 29 32 33 27 32 C23 31 23 26 27 25" fill="none" strokeWidth="1.7" />
            <path d="M18 35 C21 28 28 21 37 16" fill="none" stroke={sheen} strokeWidth="2" />
          </g>
        )}
        {id === 'spyglass' && (
          <g transform="rotate(-24 28 28)">
            <rect x="8" y="23" width="14" height="10" rx="2.4" fill="var(--piece-yellow)" />
            <rect x="21" y="21.5" width="14" height="13" rx="2.4" fill="var(--piece-orange)" />
            <rect x="34" y="20" width="14" height="16" rx="2.8" fill="var(--piece-yellow)" />
            <ellipse cx="47.5" cy="28" rx="2.5" ry="7.2" fill="#cfe9f8" />
          </g>
        )}
        {id === 'ice_crystal' && (
          <>
            <polygon points="28,7 36,24 28,47 20,24" fill="#b7dff9" />
            <polygon points="15,19 22,28 18,45 10,33" fill="#8cc4ee" />
            <polygon points="41,19 46,33 38,45 34,28" fill="#8cc4ee" />
            <path d="M28 12 L25 25" stroke="#ffffff" strokeWidth="2" />
          </>
        )}
        {id === 'snow_globe' && (
          <>
            <circle cx="28" cy="25" r="16.5" fill="#e5f3fc" />
            <polygon points="18,35 25,21 31,35" fill="#7eb4e0" />
            <polygon points="26,35 33,18 39,35" fill="#a8d1f2" />
            <circle cx="21" cy="17" r="1.5" fill="#ffffff" stroke="none" />
            <circle cx="35" cy="15" r="1.4" fill="#ffffff" stroke="none" />
            <circle cx="28" cy="13" r="1.3" fill="#ffffff" stroke="none" />
            <rect x="14" y="38" width="28" height="9" rx="3.5" fill="var(--surface-tray-edge)" />
          </>
        )}
        {id === 'star_wheel' && (
          <>
            <circle cx="28" cy="28" r="18.5" fill="#3a4c6e" />
            <circle cx="28" cy="28" r="14" fill="none" stroke="#f5d26b" strokeWidth="1.2" strokeDasharray="2 3" />
            <path d="M20 22 L28 18 L36 24 L31 35 L21 32 Z" fill="none" stroke="#9ec5f0" strokeWidth="1.4" />
            <circle cx="20" cy="22" r="2.2" fill="#f5d26b" stroke="none" />
            <circle cx="28" cy="18" r="2.5" fill="#f5d26b" stroke="none" />
            <circle cx="36" cy="24" r="2.2" fill="#f5d26b" stroke="none" />
            <circle cx="31" cy="35" r="2" fill="#f5d26b" stroke="none" />
            <circle cx="21" cy="32" r="2" fill="#f5d26b" stroke="none" />
          </>
        )}
        {id === 'brass_orrery' && (
          <>
            <path d="M18 47 H38 M28 38 V47" strokeWidth="2.4" />
            <ellipse cx="28" cy="24" rx="18" ry="8.5" fill="none" stroke="var(--piece-orange)" strokeWidth="1.7" />
            <circle cx="28" cy="24" r="6.5" fill="var(--piece-yellow)" />
            <circle cx="12" cy="22" r="3.4" fill="var(--piece-blue)" />
            <circle cx="44" cy="26" r="2.8" fill="var(--piece-red)" />
            <circle cx="35" cy="16" r="2.2" fill="var(--accent)" />
          </>
        )}
        {id === 'pearl_clam' && (
          <>
            <path d="M10 35 C10 19 20 12 28 12 C36 12 46 19 46 35 Q28 31 10 35 Z" fill="#f4a896" />
            <path d="M12 36 Q28 48 44 36 Q28 32 12 36 Z" fill="#f7c4b6" />
            <circle cx="28" cy="31" r="6" fill="#fffdf8" />
            <circle cx="26" cy="29" r="1.7" fill="#d9eef7" stroke="none" />
          </>
        )}
        {id === 'sea_glass' && (
          <>
            <path d="M11 35 C9 25 17 17 26 20 C33 22 33 34 25 40 C19 44 13 42 11 35 Z" fill="#74c69d" />
            <path d="M27 29 C26 19 34 13 42 16 C48 19 48 31 41 37 C35 41 28 37 27 29 Z" fill="#7eb8dc" />
            <path d="M16 26 Q20 23 24 25 M33 22 Q37 19 41 21" fill="none" stroke="#ffffff" strokeWidth="2" />
          </>
        )}
        {id === 'aurora_prism' && (
          <>
            <polygon points="28,7 44,23 38,46 18,46 12,23" fill="#2f5666" />
            <path d="M16 24 Q28 16 40 24" fill="none" stroke="#74c69d" strokeWidth="3.2" />
            <path d="M18 32 Q28 24 38 32" fill="none" stroke="#99b9f0" strokeWidth="2.8" />
            <circle cx="28" cy="14" r="1.8" fill="#f6d167" stroke="none" />
          </>
        )}
        {id === 'moon_lantern' && (
          <>
            <path d="M28 7 V13" strokeWidth="2.2" />
            <circle cx="28" cy="27" r="14.5" fill="#2f4a5c" />
            <path d="M31 18 C24 19 20 25 22 31 C24 36 31 38 36 34 C30 34 27 29 28 24 C28.5 21.5 29.6 19.6 31 18 Z" fill="#f6d167" />
            <circle cx="35" cy="22" r="1.6" fill="#fffdf2" stroke="none" />
            <path d="M28 41.5 V47" stroke="var(--piece-orange)" strokeWidth="2.2" />
          </>
        )}
      </g>
    </svg>
  );
}
