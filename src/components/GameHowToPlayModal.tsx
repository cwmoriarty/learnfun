import { useEffect } from 'react';
import type { GameId, ThemeId } from '../types/models';
import { GAME_BY_ID } from '../games/registry';
import { ModalDialog } from './ModalDialog';
import { UiIcon } from './Icons';
import { KawaiiGuideBubble } from './KawaiiGuide';
import { soundEngine } from '../engine/audio';

const HOW_TO_COPY: Record<GameId, { line: string; step: string }> = {
  matrices: {
    line: 'Look across each row and down each column to see the pattern.',
    step: 'Tap the piece that belongs in the box with the question mark.',
  },
  balance: {
    line: 'More blocks pull harder. Blocks farther from the middle also pull harder.',
    step: 'Pick if the left side dips, the right side dips, or it stays flat.',
  },
  tower: {
    line: 'Move one top bead at a time until your pegs match the picture.',
    step: 'Tap a peg to lift its top bead, then tap another peg to drop it.',
  },
  cardsort: {
    line: 'Match the big card to one of the four piles by color, shape, or count.',
    step: 'Watch closely — the matching rule can switch partway through.',
  },
  corsi: {
    line: 'Watch which blocks light up and remember their order.',
    step: 'When it says backwards, tap them from last to first.',
  },
  flanker: {
    line: 'Look only at the middle one and ignore the ones on the sides.',
    step: 'Tap Left or Right to match which way the middle one points.',
  },
  inhibition: {
    line: 'Slow down and check the rule at the top before you tap.',
    step: 'For Sun and Moon, tap the opposite. For Leaf and Lantern, tap Leaf and wait on Lantern.',
  },
  blocks: {
    line: 'Match every square in your tray to the pattern picture.',
    step: 'Tap a tile to turn it, or pick a tile style at the bottom to stamp it.',
  },
  sliding: {
    line: 'Move the other blocks out of the way so the red block reaches the right edge.',
    step: 'Drag a block, tap an open square in its lane, or use the slide buttons.',
  },
  mastermind: {
    line: 'Fill a row and tap Check to get clue dots.',
    step: 'Solid green dot: right shape in the right spot. Hollow ring: right shape in another spot.',
  },
  sudoku: {
    line: 'Put one of each picture in every row, every column, and every box.',
    step: 'Tap an empty box, then tap a picture at the bottom.',
  },
  trails: {
    line: 'Connect the markers in order from start to finish.',
    step: 'When you see circles and squares, switch back and forth: Circle 1, Square 1, Circle 2, Square 2.',
  },
  feelings: {
    line: 'Listen to the story and look at the character’s body clues.',
    step: 'Pick the helpful tool that supports their body and keeps them feeling safe.',
  },
  perspective: {
    line: 'Read what both friends see, feel, or prefer in their speech bubbles.',
    step: 'Step into their shoes to pick what matches their view or helps both friends.',
  },
};

function HowToDiagram({ gameId }: { gameId: GameId }) {
  return (
    <svg
      width="100%"
      viewBox="0 0 280 112"
      role="img"
      aria-label={`Visual guide for ${GAME_BY_ID[gameId].title}`}
      style={{
        display: 'block',
        maxWidth: 380,
        height: 'auto',
        marginInline: 'auto',
        background: 'var(--surface-raised)',
        borderRadius: 'var(--radius-card)',
        border: 'var(--border-width) solid var(--border-strong)',
      }}
    >
      {gameId === 'matrices' && (
        <g>
          <rect x="28" y="16" width="36" height="36" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <circle cx="46" cy="34" r="10" fill="var(--piece-blue)" />
          <rect x="70" y="16" width="36" height="36" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <circle cx="88" cy="34" r="10" fill="var(--piece-red)" />
          <rect x="28" y="58" width="36" height="36" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <rect x="37" y="67" width="18" height="18" rx="2" fill="var(--piece-blue)" />
          <rect x="70" y="58" width="36" height="36" rx="6" fill="var(--accent-tint)" stroke="var(--accent)" strokeDasharray="4 3" strokeWidth="2" />
          <text x="88" y="81" textAnchor="middle" fontSize="18" fontWeight="600" fill="var(--accent)">?</text>
          <path d="M126 56 H170 M162 48 L172 56 L162 64" fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="192" y="34" width="44" height="44" rx="8" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2.5" />
          <rect x="204" y="46" width="20" height="20" rx="2" fill="var(--piece-red)" />
        </g>
      )}
      {gameId === 'balance' && (
        <g>
          <polygon points="140,66 126,96 154,96" fill="var(--surface-tray-edge)" stroke="var(--ink)" strokeWidth="1.8" />
          <g transform="rotate(-9 140 64)">
            <rect x="44" y="58" width="192" height="10" rx="4" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.8" />
            <rect x="64" y="38" width="24" height="16" rx="3" fill="var(--piece-blue)" stroke="var(--ink)" strokeWidth="1.5" />
            <rect x="64" y="20" width="24" height="16" rx="3" fill="var(--piece-blue)" stroke="var(--ink)" strokeWidth="1.5" />
            <rect x="192" y="38" width="24" height="16" rx="3" fill="var(--piece-orange)" stroke="var(--ink)" strokeWidth="1.5" />
          </g>
        </g>
      )}
      {gameId === 'tower' && (
        <g>
          {[62, 92, 122].map((x, i) => (
            <line key={x} x1={x} y1={88} x2={x} y2={38 + i * 14} stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />
          ))}
          <circle cx="62" cy="76" r="10" fill="var(--piece-red)" stroke="var(--ink)" strokeWidth="1.6" />
          <circle cx="62" cy="54" r="10" fill="var(--piece-blue)" stroke="var(--ink)" strokeWidth="1.6" />
          <path d="M70 42 Q105 16 146 42" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="4 3" />
          <polygon points="148,44 139,39 144,34" fill="var(--accent)" />
          {[168, 198, 228].map((x, i) => (
            <line key={x} x1={x} y1={88} x2={x} y2={38 + i * 14} stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />
          ))}
          <circle cx="168" cy="76" r="10" fill="var(--piece-red)" stroke="var(--ink)" strokeWidth="1.6" />
          <circle cx="198" cy="76" r="10" fill="var(--piece-blue)" stroke="var(--ink)" strokeWidth="1.6" />
        </g>
      )}
      {gameId === 'cardsort' && (
        <g>
          <rect x="34" y="18" width="44" height="52" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
          <circle cx="56" cy="44" r="12" fill="var(--piece-red)" />
          <rect x="92" y="18" width="44" height="52" rx="6" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2.2" />
          <polygon points="114,31 127,55 101,55" fill="var(--piece-green)" />
          <rect x="190" y="30" width="48" height="56" rx="6" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.8" />
          <circle cx="214" cy="58" r="12" fill="var(--piece-green)" />
          <path d="M186 58 Q160 58 142 46" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {gameId === 'corsi' && (
        <g>
          <rect x="38" y="28" width="38" height="38" rx="8" fill="var(--accent)" stroke="var(--ink)" strokeWidth="1.8" />
          <text x="57" y="53" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--on-accent)">1</text>
          <path d="M84 47 H110 M103 41 L111 47 L103 53" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="120" y="42" width="38" height="38" rx="8" fill="var(--accent)" stroke="var(--ink)" strokeWidth="1.8" />
          <text x="139" y="67" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--on-accent)">2</text>
          <path d="M166 61 H192 M185 55 L193 61 L185 67" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="202" y="24" width="38" height="38" rx="8" fill="var(--accent-tint)" stroke="var(--accent)" strokeWidth="2" />
          <text x="221" y="49" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--accent)">3</text>
        </g>
      )}
      {gameId === 'flanker' && (
        <g>
          {[42, 90, 140, 190, 238].map((cx, i) => (
            <g key={cx}>
              {i === 2 && (
                <rect x={cx - 22} y="24" width="44" height="64" rx="10" fill="var(--accent-tint)" stroke="var(--accent)" strokeDasharray="4 3" strokeWidth="2" />
              )}
              <path
                d={i === 2 ? `M${cx + 12} 56 H${cx - 12} M${cx - 4} 46 L${cx - 14} 56 L${cx - 4} 66` : `M${cx - 12} 56 H${cx + 12} M${cx + 4} 46 L${cx + 14} 56 L${cx + 4} 66`}
                fill="none"
                stroke={i === 2 ? 'var(--accent)' : 'var(--ink)'}
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ))}
        </g>
      )}
      {gameId === 'inhibition' && (
        <g>
          <circle cx="72" cy="56" r="22" fill="var(--piece-yellow)" stroke="var(--ink)" strokeWidth="2" />
          <path d="M110 56 H166 M118 48 L108 56 L118 64 M158 48 L168 56 L158 64" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M214 34 A22 22 0 1 0 214 78 A15 15 0 1 1 214 34 Z" fill="var(--piece-blue)" stroke="var(--ink)" strokeWidth="2" />
        </g>
      )}
      {gameId === 'blocks' && (
        <g>
          <rect x="44" y="24" width="32" height="32" fill="var(--piece-red)" stroke="var(--ink)" strokeWidth="1.6" />
          <rect x="76" y="24" width="32" height="32" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.6" />
          <polygon points="76,24 108,56 76,56" fill="var(--piece-red)" />
          <rect x="44" y="56" width="32" height="32" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.6" />
          <rect x="76" y="56" width="32" height="32" fill="var(--piece-red)" stroke="var(--ink)" strokeWidth="1.6" />
          <text x="140" y="64" textAnchor="middle" fontSize="22" fontWeight="600" fill="var(--accent)">=</text>
          <rect x="172" y="24" width="32" height="32" fill="var(--piece-red)" stroke="var(--ink)" strokeWidth="1.6" />
          <rect x="204" y="24" width="32" height="32" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.6" />
          <polygon points="204,24 236,56 204,56" fill="var(--piece-red)" />
          <rect x="172" y="56" width="32" height="32" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.6" />
          <rect x="204" y="56" width="32" height="32" fill="var(--piece-red)" stroke="var(--ink)" strokeWidth="1.6" />
        </g>
      )}
      {gameId === 'sliding' && (
        <g>
          <rect x="46" y="18" width="144" height="76" rx="8" fill="var(--surface-tray)" stroke="var(--ink)" strokeWidth="1.8" />
          <rect x="58" y="42" width="58" height="28" rx="6" fill="var(--piece-red)" stroke="var(--ink)" strokeWidth="1.6" />
          <rect x="132" y="24" width="26" height="46" rx="6" fill="var(--piece-blue)" stroke="var(--ink)" strokeWidth="1.6" />
          <path d="M198 56 H238 M228 46 L240 56 L228 66" fill="none" stroke="var(--piece-red)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {gameId === 'mastermind' && (
        <g>
          <circle cx="56" cy="56" r="14" fill="var(--piece-red)" stroke="var(--ink)" strokeWidth="1.8" />
          <rect x="84" y="42" width="28" height="28" rx="5" fill="var(--piece-blue)" stroke="var(--ink)" strokeWidth="1.8" />
          <polygon points="140,40 156,70 124,70" fill="var(--piece-yellow)" stroke="var(--ink)" strokeWidth="1.8" />
          <circle cx="196" cy="56" r="9" fill="var(--accent)" />
          <circle cx="224" cy="56" r="8" fill="none" stroke="var(--ink)" strokeWidth="3" />
        </g>
      )}
      {gameId === 'sudoku' && (
        <g>
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={48 + i * 46} y="34" width="46" height="44" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.8" />
          ))}
          <circle cx="71" cy="56" r="11" fill="var(--piece-yellow)" />
          <rect x="106" y="45" width="22" height="22" rx="4" fill="var(--piece-green)" />
          <polygon points="163,44 175,67 151,67" fill="var(--piece-blue)" />
          <text x="209" y="63" textAnchor="middle" fontSize="20" fontWeight="700" fill="var(--accent)">?</text>
        </g>
      )}
      {gameId === 'trails' && (
        <g>
          <path d="M56 56 L112 56 L168 56 L224 56" stroke="var(--accent)" strokeWidth="3" strokeDasharray="4 4" />
          <circle cx="56" cy="56" r="18" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2" />
          <text x="56" y="62" textAnchor="middle" fontSize="15" fontWeight="600" fill="var(--ink)">1</text>
          <rect x="94" y="38" width="36" height="36" rx="6" fill="var(--surface-tray)" stroke="var(--piece-blue)" strokeWidth="2" />
          <text x="112" y="62" textAnchor="middle" fontSize="15" fontWeight="600" fill="var(--ink)">1</text>
          <circle cx="168" cy="56" r="18" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2" />
          <text x="168" y="62" textAnchor="middle" fontSize="15" fontWeight="600" fill="var(--ink)">2</text>
          <rect x="206" y="38" width="36" height="36" rx="6" fill="var(--surface-tray)" stroke="var(--piece-blue)" strokeWidth="2" />
          <text x="224" y="62" textAnchor="middle" fontSize="15" fontWeight="600" fill="var(--ink)">2</text>
        </g>
      )}
      {gameId === 'feelings' && (
        <g>
          {/* Body-clue wave + gentle calm heart */}
          <circle cx="70" cy="56" r="24" fill="var(--accent-tint)" stroke="var(--accent)" strokeWidth="2" />
          <path d="M70 67 C70 67 57 59 57 51 C57 46 61 43 65 45 C67.5 46 69.2 48 70 49.5 C70.8 48 72.5 46 75 45 C79 43 83 46 83 51 C83 59 70 67 70 67 Z" fill="var(--piece-red)" stroke="var(--ink)" strokeWidth="1.6" />
          <path d="M104 56 H148 M140 48 L150 56 L140 64" fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          {/* Helpful tool card with breath wave */}
          <rect x="162" y="26" width="84" height="60" rx="12" fill="var(--good-tint)" stroke="var(--good)" strokeWidth="2.2" />
          <path d="M176 48 Q192 38 208 48 Q220 55 232 46" fill="none" stroke="var(--accent)" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M178 64 Q194 56 210 64 Q222 70 232 62" fill="none" stroke="var(--piece-blue)" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
      {gameId === 'perspective' && (
        <g>
          {/* Friend A viewing left side (circle) */}
          <circle cx="52" cy="56" r="18" fill="var(--piece-yellow)" stroke="var(--ink)" strokeWidth="1.8" />
          <circle cx="46" cy="53" r="2.2" fill="var(--ink)" />
          <circle cx="58" cy="53" r="2.2" fill="var(--ink)" />
          <path d="M47 61 Q52 65 57 61" fill="none" stroke="var(--ink)" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="78" y="28" width="42" height="24" rx="8" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.8" />
          <circle cx="99" cy="40" r="6" fill="var(--piece-red)" />
          {/* Two-sided divider card */}
          <line x1="140" y1="22" x2="140" y2="90" stroke="var(--ink)" strokeWidth="3.5" strokeLinecap="round" />
          {/* Friend B viewing right side (star/square) */}
          <rect x="160" y="28" width="42" height="24" rx="8" fill="var(--surface)" stroke="var(--piece-blue)" strokeWidth="1.8" />
          <rect x="175" y="34" width="12" height="12" rx="2" fill="var(--piece-blue)" />
          <circle cx="228" cy="56" r="18" fill="var(--accent-tint)" stroke="var(--ink)" strokeWidth="1.8" />
          <circle cx="222" cy="53" r="2.2" fill="var(--ink)" />
          <circle cx="234" cy="53" r="2.2" fill="var(--ink)" />
          <path d="M223 61 Q228 65 233 61" fill="none" stroke="var(--ink)" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

export function GameHowToPlayModal({
  open,
  gameId,
  theme = 'montessori',
  onClose,
}: {
  open: boolean;
  gameId: GameId;
  theme?: ThemeId;
  onClose: () => void;
}) {
  const meta = GAME_BY_ID[gameId];
  const copy = HOW_TO_COPY[gameId];
  const isKawaii = theme === 'kawaii70s';

  useEffect(() => {
    if (open) {
      soundEngine.speak(`${meta.title}. ${copy.line} ${copy.step}`);
    }
  }, [open, meta.title, copy.line, copy.step]);

  return (
    <ModalDialog
      open={open}
      title={`How to play ${meta.title}`}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            className="btn-soft"
            onClick={() => soundEngine.speakNow(`${copy.line} ${copy.step}`)}
          >
            <UiIcon name="sound_on" />
            <span>Read aloud</span>
          </button>
          <button type="button" className="btn-primary" onClick={onClose} data-autofocus="">
            Got it
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', textAlign: 'center' }}>
        <HowToDiagram gameId={gameId} />
        {isKawaii ? (
          <KawaiiGuideBubble
            theme={theme}
            character="poko"
            mood="idea"
            align="start"
            compact
            message={copy.line}
            subtext={copy.step}
          />
        ) : (
          <>
            <p style={{ color: 'var(--ink)', fontSize: '1rem' }}>{copy.line}</p>
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>{copy.step}</p>
          </>
        )}
      </div>
    </ModalDialog>
  );
}
