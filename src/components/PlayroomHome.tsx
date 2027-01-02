import { useMemo, useState } from 'react';
import type { ChildProfile, FreePlayId, GameId, WorldId } from '../types/models';
import { buildFlowWave } from '../engine/adaptive';
import {
  ADVENTURE_WORLDS,
  getNextLockedWorld,
  resolveActiveWorld,
} from '../engine/worlds';
import { FREE_PLAY_TOYS, GAMES } from '../games/registry';
import { GameIcon, UiIcon } from './Icons';
import { WorldBackdrop, WorldEmblem } from './WorldArt';
import { CalmCornerModal } from './CalmCornerModal';
import { WorldPassportModal } from './WorldPassportModal';
import { KawaiiGuideBubble } from './KawaiiGuide';
import { ProgressVessel } from './ProgressVessel';
import { soundEngine } from '../engine/audio';

interface PlayroomHomeProps {
  profile: ChildProfile;
  onStartFlowSet: () => void;
  onStartGame: (gameId: GameId) => void;
  onStartFreePlay: (toyId: FreePlayId) => void;
  onOpenWonderShelf: () => void;
  onSelectWorld: (worldId: WorldId) => void;
  onStampQuest: (questId: string) => void;
}

export function PlayroomHome({
  profile,
  onStartFlowSet,
  onStartGame,
  onStartFreePlay,
  onOpenWonderShelf,
  onSelectWorld,
  onStampQuest,
}: PlayroomHomeProps) {
  const [calmOpen, setCalmOpen] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const isKawaii = profile.settings.theme === 'kawaii70s';
  const marblesLeft = Math.max(0, profile.nextCapsuleThreshold - profile.marblesTowardCapsule);
  const activeWorld = resolveActiveWorld(profile.activeWorldId, profile.totalDeliberateSolves);
  const nextWorld = getNextLockedWorld(profile.totalDeliberateSolves);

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
      {/* Compact Adaptive Flow Launcher + 6-World Expedition Bar + Marble Jar */}
      <section className="hero-flow" aria-label="Playroom overview">
        <div
          className="card-raised flow-cta-card flow-cta-card--world"
          style={{ gap: 'var(--space-2)', borderColor: activeWorld.border }}
        >
          <WorldBackdrop id={activeWorld.id} className="flow-cta-backdrop" intensity="soft" />
          <div className="flow-cta-foreground" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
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
                  <GameIcon iconKey={g.iconKey} size={24} />
                </span>
              ))}
            </div>

            <button
              type="button"
              className="btn-soft"
              style={{ minHeight: 42, paddingInline: 14, borderRadius: 999, fontSize: '0.88rem' }}
              onClick={() => {
                soundEngine.playBreathPause();
                setCalmOpen(true);
              }}
            >
              <span>Calm breath</span>
            </button>

            <button
              type="button"
              className="btn-soft"
              style={{ minHeight: 42, paddingInline: 13, borderRadius: 999, fontSize: '0.88rem', borderColor: activeWorld.border }}
              onClick={() => {
                soundEngine.playTap();
                setPassportOpen(true);
              }}
            >
              <WorldEmblem id={activeWorld.id} size={18} />
              <span>Quests</span>
            </button>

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
                    : `Exploring ${activeWorld.name}!`
                }
              />
            )}
          </div>

          {/* 6 Themed Adventure Worlds Strip (Months 1–12+ Depth) */}
          <div className="worlds-strip flow-cta-foreground" role="group" aria-label="Adventure worlds">
            {ADVENTURE_WORLDS.map((w) => {
              const unlocked = profile.totalDeliberateSolves >= w.unlockSolves;
              const isActive = activeWorld.id === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  disabled={!unlocked}
                  aria-pressed={isActive}
                  className={`world-chip ${isActive ? 'active' : ''} ${unlocked ? '' : 'locked'}`}
                  style={
                    isActive
                      ? { background: w.tint, borderColor: w.accent, color: w.accent }
                      : unlocked
                        ? { background: w.tint, borderColor: w.border }
                        : undefined
                  }
                  title={
                    unlocked
                      ? `${w.name}: ${w.tagline} (tap active world for Co-Play Quests)`
                      : `${w.name} unlocks at ${w.unlockSolves} thoughtful solves`
                  }
                  onClick={() => {
                    soundEngine.setWorld(w.id);
                    soundEngine.playStep(ADVENTURE_WORLDS.indexOf(w));
                    if (isActive) {
                      setPassportOpen(true);
                    } else {
                      onSelectWorld(w.id);
                    }
                  }}
                >
                  <WorldEmblem id={w.id} size={20} />
                  <span>{w.shortName}</span>
                  {!unlocked && <UiIcon name="lock" size={12} />}
                </button>
              );
            })}
            {nextWorld && (
              <span className="worlds-next-note tabular">
                {profile.totalDeliberateSolves}/{nextWorld.unlockSolves} → {nextWorld.shortName}
              </span>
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
              <GameIcon iconKey={toy.iconKey} size={40} />
              <span className="pokpok-tile-label">{toy.title}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Pok Pok-style Icon-First Puzzle & SEL Exploration Board (7×2 Full-Viewport) */}
      <section className="playroom-puzzles-section" aria-label="Puzzles and social skills">
        <div className="pokpok-puzzle-grid pokpok-puzzle-grid--14">
          {GAMES.map((game) => {
            const isSuggested = featuredIds.has(game.id);
            const isSel = game.domain === 'social_emotional';
            return (
              <button
                key={game.id}
                type="button"
                className={`pokpok-puzzle-tile ${isSuggested ? 'featured' : ''} ${isSel ? 'sel-tile' : ''}`}
                onClick={() => onStartGame(game.id)}
                aria-label={game.title}
                title={game.title}
              >
                {isSuggested && <span className="pokpok-sparkle-dot" aria-hidden="true" />}
                <div className="pokpok-icon-medallion">
                  <GameIcon iconKey={game.iconKey} size={50} />
                </div>
                <span className="pokpok-tile-label">{game.title}</span>
              </button>
            );
          })}
        </div>
      </section>

      <CalmCornerModal open={calmOpen} onClose={() => setCalmOpen(false)} />
      <WorldPassportModal
        open={passportOpen}
        world={activeWorld}
        completedQuestIds={profile.completedQuestIds ?? []}
        totalSolves={profile.totalDeliberateSolves}
        onStampQuest={onStampQuest}
        onClose={() => setPassportOpen(false)}
      />
    </div>
  );
}
