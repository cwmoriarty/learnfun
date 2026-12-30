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
      ? 'Just 1 more marble to find a new toy!'
      : profile.marbleCount === 0
        ? `Ready for 6 fun puzzles, ${profile.name}?`
        : `Let's play 6 puzzles picked just for you!`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      {/* Hero Flow Card + Signature Marble Jar */}
      <section className="hero-flow" aria-label="Playroom overview">
        <div className="card-raised flow-cta-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-5)' }}>
            <div
              className="tray"
              style={{
                padding: 'var(--space-2)',
                borderRadius: 'var(--radius-tile)',
                flexShrink: 0,
              }}
            >
              <AvatarCharacter id={profile.avatarId} theme={profile.settings.theme} size={88} />
            </div>
            <div>
              <h1>Hi, {profile.name}</h1>
              {!isKawaii && (
                <p style={{ color: 'var(--ink-secondary)', marginTop: 6, fontSize: '1.05rem' }}>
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

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary"
              style={{ minHeight: 60, paddingInline: 28, fontSize: '1.08rem' }}
              onClick={onStartFlowSet}
            >
              <UiIcon name="play" size={20} />
              <span>Play 6 games</span>
            </button>
            <button
              type="button"
              className="btn-soft"
              style={{ minHeight: 60, paddingInline: 24, fontSize: '1.04rem' }}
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

      {/* Open Free Play */}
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
                <GameIcon iconKey={toy.iconKey} size={38} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span className="game-tile-title">{toy.title}</span>
                <span className="game-tile-domain">{toy.subtitle}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 12 Games */}
      <section aria-labelledby="games-heading">
        <div className="section-heading">
          <h2 id="games-heading">Puzzles</h2>
          <span className="section-meta">Pick any game.</span>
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
                <div className="game-tile-top">
                  <div className="game-tile-icon">
                    <GameIcon iconKey={game.iconKey} size={34} />
                  </div>
                  <span className="game-tile-level tabular">Level {tier}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span className="game-tile-title">{game.title}</span>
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
