import { useEffect, useState } from 'react';
import type {
  ChildProfile,
  FamilySpace,
  FreePlayId,
  GameId,
  ThemeId,
  TrialRecord,
} from './types/models';
import { buildFlowWave, updateDomainSkill, type FlowWaveStep } from './engine/adaptive';
import {
  appendTrial,
  createChildProfile,
  hydrateFamilySpaceFromIdb,
  loadFamilySpaceSync,
  saveFamilySpace,
} from './engine/storage';
import { pickNextCapsuleThreshold, pickNextWonderItem, type WonderItem } from './engine/wonderShelf';
import { soundEngine } from './engine/audio';
import { FREE_PLAY_TOYS } from './games/registry';

import { BrandMark, UiIcon } from './components/Icons';
import { PictureLockScreen } from './components/PictureLockScreen';
import { OnboardingModal } from './components/OnboardingModal';
import { PlayroomHome } from './components/PlayroomHome';
import { GameSessionShell } from './components/GameSessionShell';
import { ParentDashboard } from './components/ParentDashboard';
import { ParentalGate } from './components/ParentalGate';
import { CapsuleRevealDialog } from './components/ProgressVessel';
import { WonderShelfView } from './components/WonderShelfView';
import { MarbleChimeBoard } from './components/freeplay/MarbleChimeBoard';
import { PatternAtelier } from './components/freeplay/PatternAtelier';
import { SoundLoom } from './components/freeplay/SoundLoom';

type AppView =
  | { kind: 'lock' }
  | { kind: 'playroom'; profileId: string }
  | {
      kind: 'session';
      profileId: string;
      sessionId: string;
      sessionStartMs: number;
      mode: { kind: 'flow'; steps: FlowWaveStep[] } | { kind: 'single'; gameId: GameId };
    }
  | { kind: 'freeplay'; profileId: string; toyId: FreePlayId }
  | { kind: 'shelf'; profileId: string }
  | { kind: 'parent'; profileId: string };

export function App() {
  const [family, setFamily] = useState<FamilySpace>(() => loadFamilySpaceSync());
  const [view, setView] = useState<AppView>({ kind: 'lock' });
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [recoveryGateOpen, setRecoveryGateOpen] = useState(false);
  const [revealedWonder, setRevealedWonder] = useState<WonderItem | null>(null);
  const [sunsetWarming, setSunsetWarming] = useState(false);

  // Hydrate offline IndexedDB snapshot if newer
  useEffect(() => {
    void hydrateFamilySpaceFromIdb().then((stored) => {
      if (stored && stored.updatedAt > family.updatedAt) {
        setFamily(stored);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persistFamily = (updater: (prev: FamilySpace) => FamilySpace) => {
    setFamily((prev) => {
      const next = updater(prev);
      saveFamilySpace(next);
      return next;
    });
  };

  const activeProfile: ChildProfile | null =
    view.kind !== 'lock'
      ? family.profiles.find((p) => p.id === view.profileId) ?? null
      : null;

  const activeTheme: ThemeId = activeProfile?.settings.theme ?? family.defaultTheme;
  const reducedMotion = activeProfile?.settings.reducedMotion ?? false;
  const soundEnabled = activeProfile?.settings.soundEnabled ?? true;
  const voiceNarration = activeProfile?.settings.voiceNarration ?? false;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
    document.documentElement.setAttribute('data-reduced-motion', String(reducedMotion));
    document.documentElement.setAttribute('data-sunset', sunsetWarming ? 'warming' : 'normal');
    soundEngine.configure({ enabled: soundEnabled, voiceEnabled: voiceNarration, theme: activeTheme });
  }, [activeTheme, reducedMotion, sunsetWarming, soundEnabled, voiceNarration]);

  // Dynamic document title for accessibility (WCAG 2.4.2)
  useEffect(() => {
    const titles: Record<AppView['kind'], string> = {
      lock: 'Sign in | learnfun',
      playroom: `${activeProfile?.name ?? 'Play'} | learnfun`,
      session: 'Puzzle | learnfun',
      freeplay: 'Free play | learnfun',
      shelf: 'Toy shelf | learnfun',
      parent: 'Parent Mode | learnfun',
    };
    document.title = titles[view.kind];
  }, [view.kind, activeProfile?.name]);

  // Monitor gentle Digital Sunset warming state during active puzzle sessions
  useEffect(() => {
    if (view.kind !== 'session' || !activeProfile || activeProfile.settings.sunsetMinutes <= 0) {
      setSunsetWarming(false);
      return;
    }
    const check = () => {
      const elapsedMin = (Date.now() - view.sessionStartMs) / 60000;
      setSunsetWarming(elapsedMin >= Math.max(1, activeProfile.settings.sunsetMinutes - 2));
    };
    check();
    const id = window.setInterval(check, 20000);
    return () => window.clearInterval(id);
  }, [view, activeProfile]);

  const handleThemeSwitch = (theme: ThemeId) => {
    soundEngine.playTap();
    if (activeProfile) {
      persistFamily((prev) => ({
        ...prev,
        defaultTheme: theme,
        profiles: prev.profiles.map((p) =>
          p.id === activeProfile.id
            ? { ...p, settings: { ...p.settings, theme }, updatedAt: Date.now() }
            : p
        ),
      }));
    } else {
      persistFamily((prev) => ({ ...prev, defaultTheme: theme }));
    }
  };

  const handleCreateChild = (data: {
    name: string;
    avatarId: string;
    age: number;
    pictureSequence: string[];
  }) => {
    const profile = createChildProfile({
      ...data,
      familySalt: family.id,
      theme: activeTheme,
    });
    persistFamily((prev) => ({
      ...prev,
      profiles: [...prev.profiles, profile],
    }));
    setOnboardingOpen(false);
    if (view.kind === 'lock') {
      setView({ kind: 'playroom', profileId: profile.id });
    }
  };

  const handleRecordTrial = (
    trial: TrialRecord,
    earnedMarble: boolean,
    earnedHardSolve: boolean
  ) => {
    let unlocked: WonderItem | null = null;

    persistFamily((prev) => {
      const withTrial = appendTrial(prev, trial);
      const nextProfiles = withTrial.profiles.map((p) => {
        if (p.id !== trial.profileId) return p;
        const nextSkill = updateDomainSkill(
          p.domainSkills[trial.domain],
          trial.difficulty,
          trial.correct,
          trial.guessClass,
          trial.hintsUsed
        );

        let marbleCount = p.marbleCount;
        let marblesTowardCapsule = p.marblesTowardCapsule;
        let nextCapsuleThreshold = p.nextCapsuleThreshold;
        let wonderShelfIds = p.wonderShelfIds;
        let totalDeliberateSolves = p.totalDeliberateSolves;

        if (earnedMarble) {
          marbleCount += 1;
          marblesTowardCapsule += 1;
          totalDeliberateSolves += 1;

          if (marblesTowardCapsule >= nextCapsuleThreshold) {
            const candidate = pickNextWonderItem(wonderShelfIds, marbleCount + Date.now());
            if (candidate) {
              unlocked = candidate;
              wonderShelfIds = [...wonderShelfIds, candidate.id];
            }
            marblesTowardCapsule = 0;
            nextCapsuleThreshold = pickNextCapsuleThreshold(
              marbleCount + totalDeliberateSolves,
              earnedHardSolve
            );
          }
        }

        return {
          ...p,
          domainSkills: {
            ...p.domainSkills,
            [trial.domain]: nextSkill,
          },
          marbleCount,
          marblesTowardCapsule,
          nextCapsuleThreshold,
          wonderShelfIds,
          totalDeliberateSolves,
          updatedAt: Date.now(),
        };
      });

      return { ...withTrial, profiles: nextProfiles };
    });

    if (unlocked) {
      soundEngine.playCapsuleReveal();
      setRevealedWonder(unlocked);
    }
  };

  const startFlowSession = (profile: ChildProfile) => {
    soundEngine.playTap();
    const steps = buildFlowWave(profile, Math.floor(Date.now() / 1000) + profile.totalDeliberateSolves);
    setView({
      kind: 'session',
      profileId: profile.id,
      sessionId: `sess_${Date.now().toString(36)}`,
      sessionStartMs: Date.now(),
      mode: { kind: 'flow', steps },
    });
  };

  const startSingleGame = (profile: ChildProfile, gameId: GameId) => {
    soundEngine.playTap();
    setView({
      kind: 'session',
      profileId: profile.id,
      sessionId: `sess_${Date.now().toString(36)}`,
      sessionStartMs: Date.now(),
      mode: { kind: 'single', gameId },
    });
  };

  const canSwitchThemeInTopbar =
    view.kind === 'lock' ||
    view.kind === 'parent' ||
    (activeProfile?.settings.allowChildThemeSwitch ?? true);

  return (
    <div className="app-shell">
      <a href="#main-content" className="visually-hidden">
        Skip to content
      </a>

      <header className="topbar no-print">
        <div className="topbar-brand">
          <BrandMark />
          <span>learnfun</span>
        </div>

        <div className="topbar-actions">
          {canSwitchThemeInTopbar && (
            <div className="segmented" role="group" aria-label="Visual theme">
              {(
                [
                  ['montessori', 'Montessori'],
                  ['bauhaus', 'Bauhaus'],
                  ['kawaii70s', '70s Book'],
                ] as [ThemeId, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={activeTheme === id}
                  onClick={() => handleThemeSwitch(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {activeProfile && (
            <button
              type="button"
              className="btn-quiet"
              aria-label={soundEnabled ? 'Mute sounds' : 'Unmute sounds'}
              onClick={() =>
                persistFamily((prev) => ({
                  ...prev,
                  profiles: prev.profiles.map((p) =>
                    p.id === activeProfile.id
                      ? {
                          ...p,
                          settings: { ...p.settings, soundEnabled: !p.settings.soundEnabled },
                        }
                      : p
                  ),
                }))
              }
            >
              <UiIcon name={soundEnabled ? 'sound_on' : 'sound_off'} />
            </button>
          )}

          {view.kind !== 'lock' && (
            <button
              type="button"
              className="btn-quiet"
              onClick={() => {
                soundEngine.playTap();
                setView({ kind: 'lock' });
              }}
            >
              <UiIcon name="lock" />
              <span>{view.kind === 'parent' ? 'Exit Parent' : 'Sign out'}</span>
            </button>
          )}
        </div>
      </header>

      <main id="main-content" className="main-container" tabIndex={-1}>
        {view.kind === 'lock' && (
          <PictureLockScreen
            profiles={family.profiles}
            familySalt={family.id}
            theme={activeTheme}
            shuffleGrid={family.profiles.some((p) => p.settings.shufflePasswordGrid)}
            onLoginChild={(p) => setView({ kind: 'playroom', profileId: p.id })}
            onLoginParent={(p) => setView({ kind: 'parent', profileId: p.id })}
            onOpenOnboarding={() => setOnboardingOpen(true)}
            onRequestParentRecovery={() => setRecoveryGateOpen(true)}
          />
        )}

        {view.kind === 'playroom' && activeProfile && (
          <PlayroomHome
            profile={activeProfile}
            onStartFlowSet={() => startFlowSession(activeProfile)}
            onStartGame={(gameId) => startSingleGame(activeProfile, gameId)}
            onStartFreePlay={(toyId) => {
              soundEngine.playTap();
              setView({ kind: 'freeplay', profileId: activeProfile.id, toyId });
            }}
            onOpenWonderShelf={() => {
              soundEngine.playTap();
              setView({ kind: 'shelf', profileId: activeProfile.id });
            }}
          />
        )}

        {view.kind === 'session' && activeProfile && (
          <GameSessionShell
            profile={activeProfile}
            sessionId={view.sessionId}
            sessionStartMs={view.sessionStartMs}
            mode={view.mode}
            onRecordTrial={handleRecordTrial}
            onExit={() => setView({ kind: 'playroom', profileId: activeProfile.id })}
            onOpenFreePlay={() =>
              setView({ kind: 'freeplay', profileId: activeProfile.id, toyId: 'marbles' })
            }
          />
        )}

        {view.kind === 'freeplay' && activeProfile && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
            <div className="stage-header">
              <button
                type="button"
                className="btn-quiet"
                onClick={() => setView({ kind: 'playroom', profileId: activeProfile.id })}
              >
                <UiIcon name="back" />
                <span>Playroom</span>
              </button>
              <div className="segmented" role="group" aria-label="Free play toys">
                {FREE_PLAY_TOYS.map((toy) => (
                  <button
                    key={toy.id}
                    type="button"
                    aria-pressed={view.toyId === toy.id}
                    onClick={() => {
                      soundEngine.playTap();
                      setView({ kind: 'freeplay', profileId: activeProfile.id, toyId: toy.id });
                    }}
                  >
                    {toy.title}
                  </button>
                ))}
              </div>
            </div>

            {view.toyId === 'marbles' && <MarbleChimeBoard theme={activeTheme} />}
            {view.toyId === 'atelier' && <PatternAtelier />}
            {view.toyId === 'loom' && <SoundLoom />}
          </div>
        )}

        {view.kind === 'shelf' && activeProfile && (
          <WonderShelfView
            ownedIds={activeProfile.wonderShelfIds}
            onBack={() => setView({ kind: 'playroom', profileId: activeProfile.id })}
          />
        )}

        {view.kind === 'parent' && activeProfile && (
          <ParentDashboard
            family={family}
            initialProfileId={activeProfile.id}
            onUpdateProfile={(pid, updater) =>
              persistFamily((prev) => ({
                ...prev,
                profiles: prev.profiles.map((p) => (p.id === pid ? updater(p) : p)),
              }))
            }
            onDeleteProfile={(pid) => {
              persistFamily((prev) => ({
                ...prev,
                profiles: prev.profiles.filter((p) => p.id !== pid),
                trials: prev.trials.filter((t) => t.profileId !== pid),
              }));
              setView({ kind: 'lock' });
            }}
            onAddProfile={() => setOnboardingOpen(true)}
            onExit={() => setView({ kind: 'lock' })}
          />
        )}
      </main>

      <OnboardingModal
        open={onboardingOpen}
        theme={activeTheme}
        existingProfiles={family.profiles}
        familySalt={family.id}
        onCreate={handleCreateChild}
        onClose={() => setOnboardingOpen(false)}
      />

      <ParentalGate
        open={recoveryGateOpen}
        purpose="Confirm grown-up access to open Parent Mode and view picture keys."
        onCancel={() => setRecoveryGateOpen(false)}
        onPass={() => {
          setRecoveryGateOpen(false);
          if (family.profiles[0]) {
            setView({ kind: 'parent', profileId: family.profiles[0].id });
          } else {
            setOnboardingOpen(true);
          }
        }}
      />

      <CapsuleRevealDialog
        item={revealedWonder}
        inActiveSession={view.kind === 'session'}
        onClose={() => setRevealedWonder(null)}
        onVisitShelf={() => {
          setRevealedWonder(null);
          if (activeProfile) {
            setView({ kind: 'shelf', profileId: activeProfile.id });
          }
        }}
      />
    </div>
  );
}
