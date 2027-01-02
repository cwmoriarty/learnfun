import { useMemo } from 'react';
import type { ChildProfile, FreePlayId, GameId } from '../types/models';
import { buildFlowWave } from '../engine/adaptive';
import { FREE_PLAY_TOYS, GAMES } from '../games/registry';
import { GameIcon, UiIcon } from './Icons';
import { KawaiiGuideBubble } from './KawaiiGuide';
import { ProgressVessel } from './ProgressVessel';

interface PlayroomHomeProps {
  profile: ChildProfile;
  onStartFlowSet: () => void;
  onStartGame: (gameId: GameId) => void;
  onStartFreePlay: (toyId: FreePlayId) => void;
  onOpenWonderShelf: () => void;
}

export function PlayroomHome({
  profile,
  onStartFlowSet,
  onStartGame,
  onStartFreePlay,
  onOpenWonderShelf,
}: PlayroomHomeProps) {
  const isKawaii = profile.settings.theme === 'kawaii70s';
  const marblesLeft = Math.max(0, profile.nextCapsuleThreshold - profile.marblesTowardCapsule);

  // Dynamically pick the child's next adaptive flow wave so we can preview & softly highlight "just right" picks
  const nextWave = useMemo(
    () => buildFlowWave(profile, profile.totalDeliberateSolves + profile.age * 7),
    [profile]
  );
  const featuredIds = useMemo(
    () => new Set(nextWave.slice(0, 2).map((s) => s.gameId)),
    [nextWave]
  );
  const previewIcons = useMemo(
    () =>
      Array.from(new Set(nextWave.map((s) => s.gameId)))
        .slice(0, 3)
        .map((id) => GAMES.find((g) => g.id === id))
        .filter((g): g is (typeof GAMES)[number] => Boolean(g)),
    [nextWave]
  );

  return (
    <div className="playroom-onepage">
      {/* Compact Adaptive Flow Launcher + Marble Jar */}
      <section className="hero-flow" aria-label="Playroom overview">
        <div className="card-raised flow-cta-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary flow-play-hero-btn"
              onClick={onStartFlowSet}
            >
              <UiIcon name="play" size={22} />
              <span>Play 6</span>
            </button>

            <div className="flow-preview-strip" aria-hidden="true">
              {previewIcons.map((g) => (
                <span key={g.id} className="flow-preview-chip" title={g.title}>
                  <GameIcon iconKey={g.iconKey} size={26} />
                </span>
              ))}
            </div>

            {isKawaii && (
              <KawaiiGuideBubble
                theme={profile.settings.theme}
                character="poko"
                mood={marblesLeft === 1 ? 'happy' : 'guide'}
                tone={marblesLeft === 1 ? 'good' : 'neutral'}
                align="start"
                compact
                message={
                  marblesLeft === 1
                    ? '1 more marble to a new toy!'
                    : `Pick any toy or tap Play 6, ${profile.name}!`
                }
              />
            )}
          </div>
        </div>

        <ProgressVessel
          marbleCount={profile.marbleCount}
          towardCapsule={profile.marblesTowardCapsule}
          threshold={profile.nextCapsuleThreshold}
          shelfCount={profile.wonderShelfIds.length}
          onOpenShelf={onOpenWonderShelf}
        />
      </section>

      {/* Pok Pok-style Free Play Wooden Shelf */}
      <section aria-label="Free play toys">
        <div className="freeplay-grid pokpok-freeplay-shelf">
          {FREE_PLAY_TOYS.map((toy) => (
            <button
              key={toy.id}
              type="button"
              className="pokpok-freeplay-tile"
              onClick={() => onStartFreePlay(toy.id)}
              title={toy.title}
            >
              <GameIcon iconKey={toy.iconKey} size={44} />
              <span className="pokpok-tile-label">{toy.title}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Pok Pok-style Icon-First Puzzle Exploration Board (6×2 Full-Viewport) */}
      <section className="playroom-puzzles-section" aria-label="Puzzles">
        <div className="pokpok-puzzle-grid">
          {GAMES.map((game) => {
            const isSuggested = featuredIds.has(game.id);
            return (
              <button
                key={game.id}
                type="button"
                className={`pokpok-puzzle-tile ${isSuggested ? 'featured' : ''}`}
                onClick={() => onStartGame(game.id)}
                aria-label={game.title}
                title={game.title}
              >
                {isSuggested && <span className="pokpok-sparkle-dot" aria-hidden="true" />}
                <div className="pokpok-icon-medallion">
                  <GameIcon iconKey={game.iconKey} size={54} />
                </div>
                <span className="pokpok-tile-label">{game.title}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
