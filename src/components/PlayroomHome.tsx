import type { ChildProfile, FreePlayId, GameId } from '../types/models';
import { KID_DOMAIN_LABELS, ratingToDifficulty } from '../engine/adaptive';
import { FREE_PLAY_TOYS, GAMES } from '../games/registry';
import { GameIcon, UiIcon } from './Icons';
import { AvatarCharacter } from './AvatarArt';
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
  const pokoMood = marblesLeft === 1 ? 'happy' : 'guide';
  const pokoMessage =
    marblesLeft === 1
      ? '1 more marble to a new toy!'
      : `Ready for 6 fun puzzles, ${profile.name}?`;

  return (
    <div className="playroom-onepage">
      {/* Compact Hero Strip + Signature Marble Jar */}
      <section className="hero-flow" aria-label="Playroom overview">
        <div className="card-raised flow-cta-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <div
              className="tray"
              style={{
                padding: '6px',
                borderRadius: 'var(--radius-tile)',
                flexShrink: 0,
              }}
            >
              <AvatarCharacter
                id={profile.avatarId}
                jacketId={profile.jacketId}
                theme={profile.settings.theme}
                size={62}
              />
            </div>
            <div>
              <h1 style={{ fontSize: 'clamp(1.35rem, 2.2vw, 1.75rem)' }}>Hi, {profile.name}</h1>
              {!isKawaii && (
                <p style={{ color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
                  Play 6 puzzles picked just for you.
                </p>
              )}
            </div>
          </div>

          {isKawaii && (
            <KawaiiGuideBubble
              theme={profile.settings.theme}
              character="poko"
              mood={pokoMood}
              tone={marblesLeft === 1 ? 'good' : 'neutral'}
              align="start"
              compact
              message={pokoMessage}
            />
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary"
              style={{ minHeight: 50, paddingInline: 22, fontSize: '1rem' }}
              onClick={onStartFlowSet}
            >
              <UiIcon name="play" size={18} />
              <span>Play 6 games</span>
            </button>
            <button
              type="button"
              className="btn-soft"
              style={{ minHeight: 50, paddingInline: 18, fontSize: '0.96rem' }}
              onClick={() => onStartFreePlay('marbles')}
            >
              <span>Free play</span>
            </button>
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

      {/* Compact Free Play Strip */}
      <section aria-labelledby="freeplay-heading">
        <div className="section-heading">
          <h2 id="freeplay-heading">Free play</h2>
          <span className="section-meta">No scores. Just play.</span>
        </div>
        <div className="freeplay-grid">
          {FREE_PLAY_TOYS.map((toy) => (
            <button
              key={toy.id}
              type="button"
              className="freeplay-tile"
              onClick={() => onStartFreePlay(toy.id)}
            >
              <div className="game-tile-icon">
                <GameIcon iconKey={toy.iconKey} size={34} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <span className="game-tile-title">{toy.title}</span>
                <span className="game-tile-domain">{toy.subtitle}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* All 12 Puzzles in a 4×3 One-Page Grid */}
      <section aria-labelledby="games-heading">
        <div className="section-heading">
          <h2 id="games-heading">Puzzles</h2>
          <span className="section-meta">Tap any game to play.</span>
        </div>
        <div className="games-grid">
          {GAMES.map((game) => {
            const tier = ratingToDifficulty(profile.domainSkills[game.domain].rating);
            return (
              <button
                key={game.id}
                type="button"
                className="game-tile"
                onClick={() => onStartGame(game.id)}
              >
                <div className="game-tile-icon">
                  <GameIcon iconKey={game.iconKey} size={32} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <span className="game-tile-title">{game.title}</span>
                    <span className="game-tile-level tabular">L{tier}</span>
                  </div>
                  <span className="game-tile-domain">{KID_DOMAIN_LABELS[game.domain]}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
