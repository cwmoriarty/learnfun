import { useEffect, useRef, useState } from 'react';
import type {
  AvatarJacketId,
  ChildProfile,
  FamilySpace,
  FreePlayId,
  GameId,
  ThemeId,
  TrialRecord,
  WorldId,
} from './types/models';
import { buildFlowWave, updateDomainSkill, type FlowWaveStep } from './engine/adaptive';
import {
  appendTrial,
  createChildProfile,
  hashParentPin,
  hydrateFamilySpaceFromIdb,
  loadFamilySpaceSync,
  saveFamilySpace,
} from './engine/storage';
import {
  cloudSyncManager,
  pushTrialDelta,
  registerPasscodeInCloud,
  updateCloudFamilyPin,
  type SyncStatusState,
} from './engine/cloudSync';
import { mergeFamilySpaces } from './engine/merge';
import { pickNextCapsuleThreshold, pickNextWonderItem, type WonderItem } from './engine/wonderShelf';
import { ADVENTURE_WORLDS, resolveActiveWorld, type AdventureWorld } from './engine/worlds';
import { soundEngine } from './engine/audio';
import { FREE_PLAY_TOYS } from './games/registry';

import { BrandMark, GameIcon, UiIcon } from './components/Icons';
import { AvatarCharacter } from './components/AvatarArt';
import { KawaiiGuideBubble } from './components/KawaiiGuide';
import { PictureLockScreen } from './components/PictureLockScreen';
import { OnboardingModal } from './components/OnboardingModal';
import { PlayroomHome } from './components/PlayroomHome';
import { GameSessionShell } from './components/GameSessionShell';
import { ParentDashboard } from './components/ParentDashboard';
import { ParentPinModal } from './components/ParentPinModal';
import { GrownUpAuthModal } from './components/GrownUpAuthModal';
import { CapsuleRevealDialog } from './components/ProgressVessel';
import { WorldUnlockDialog } from './components/WorldPassportModal';
import { WonderShelfView } from './components/WonderShelfView';
import { MarbleChimeBoard } from './components/freeplay/MarbleChimeBoard';
import { PatternAtelier } from './components/freeplay/PatternAtelier';
import { SoundLoom } from './components/freeplay/SoundLoom';
import { DrawingPad } from './components/freeplay/DrawingPad';
import { PicturePuzzle } from './components/freeplay/PicturePuzzle';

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
  | { kind: 'parent'; profileId?: string };

const LOCAL_SIGNED_IN_KEY = 'learnfun.localSignedInIds.v1';

interface KidAmbientTheme {
  bg: string;
  bar: string;
  ring: string;
  pill: string;
}

const KID_AMBIENT_THEMES: Record<string, KidAmbientTheme> = {
  red: { bg: '#faf0ee', bar: '#f5dbd6', ring: '#df5d52', pill: '#fff6f4' },
  blue: { bg: '#edf5fb', bar: '#d6e8f6', ring: '#5a98c8', pill: '#f5faff' },
  yellow: { bg: '#fdf7e6', bar: '#f8e8b8', ring: '#e0ab26', pill: '#fffdf2' },
  green: { bg: '#edf6f0', bar: '#d4eadc', ring: '#3d8b63', pill: '#f4fbf6' },
  purple: { bg: '#f4effa', bar: '#e4d8f4', ring: '#8b6ab0', pill: '#faf7ff' },
  pink: { bg: '#fdf0f4', bar: '#f8d8e2', ring: '#e37e93', pill: '#fff7fa' },
  stripe: { bg: '#edf3f9', bar: '#d5e4f2', ring: '#4977a8', pill: '#f5f9fd' },
};

const FALLBACK_AMBIENT_KEYS = ['green', 'blue', 'yellow', 'red', 'purple', 'pink'] as const;

function getKidAmbientTheme(profile: ChildProfile | null): KidAmbientTheme | null {
  if (!profile) return null;
  if (profile.jacketId && profile.jacketId !== 'none' && KID_AMBIENT_THEMES[profile.jacketId]) {
    return KID_AMBIENT_THEMES[profile.jacketId];
  }
  let hash = 0;
  for (let i = 0; i < profile.id.length; i++) {
    hash = (hash * 31 + profile.id.charCodeAt(i)) >>> 0;
  }
  const key = FALLBACK_AMBIENT_KEYS[hash % FALLBACK_AMBIENT_KEYS.length];
  return KID_AMBIENT_THEMES[key];
}

function loadLocalSignedInIds(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_SIGNED_IN_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function App() {
  const [family, setFamily] = useState<FamilySpace>(() => loadFamilySpaceSync());
  const familyRef = useRef<FamilySpace>(family);
  familyRef.current = family;
  const userMutatedRef = useRef(false);

  const [view, setView] = useState<AppView>({ kind: 'lock' });
  const [localSignedInIds, setLocalSignedInIds] = useState<string[]>(() => loadLocalSignedInIds());
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [grownUpAuthMode, setGrownUpAuthMode] = useState<'signin' | 'claim' | null>(null);
  const [pendingPinProfile, setPendingPinProfile] = useState<ChildProfile | null>(null);
  const [revealedWonder, setRevealedWonder] = useState<WonderItem | null>(null);
  const [newlyUnlockedWorld, setNewlyUnlockedWorld] = useState<AdventureWorld | null>(null);
  const [sunsetWarming, setSunsetWarming] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatusState>(() => cloudSyncManager.getStatus());

  // Subscribe to cloud sync status and incoming merged snapshots (skipCloud avoids echo loops).
  // Always merge against familyRef.current so an in-flight sync response never overwrites a
  // local puzzle solve recorded while the network request was in flight.
  useEffect(() => {
    const offStatus = cloudSyncManager.onStatus(setSyncStatus);
    const offMerged = cloudSyncManager.onMerged((incoming) => {
      const reconciled: FamilySpace = {
        ...mergeFamilySpaces(familyRef.current, incoming),
        syncCode: incoming.syncCode ?? familyRef.current.syncCode,
        familyPasscode: incoming.familyPasscode ?? familyRef.current.familyPasscode,
        claimedAt: incoming.claimedAt ?? familyRef.current.claimedAt,
        syncRevision: Math.max(incoming.syncRevision ?? 0, familyRef.current.syncRevision ?? 0) || undefined,
        lastSyncedAt: incoming.lastSyncedAt ?? familyRef.current.lastSyncedAt,
      };
      familyRef.current = reconciled;
      setFamily(reconciled);
      saveFamilySpace(reconciled, { skipCloud: true });
    });
    return () => {
      offStatus();
      offMerged();
    };
  }, []);

  // Hydrate newer IndexedDB or native backup snapshot, then run background cloud sync if linked
  useEffect(() => {
    let active = true;
    void hydrateFamilySpaceFromIdb().then((stored) => {
      if (!active) return;
      let latest = familyRef.current;
      if (!userMutatedRef.current && stored && stored.updatedAt > familyRef.current.updatedAt) {
        familyRef.current = stored;
        setFamily(stored);
        latest = stored;
      }
      if (latest.syncCode) {
        void cloudSyncManager.syncNow(latest);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Auto-sync when device reconnects or returns to foreground
  useEffect(() => {
    const triggerBackgroundSync = () => {
      if (familyRef.current.syncCode) {
        void cloudSyncManager.syncNow(familyRef.current);
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') triggerBackgroundSync();
    };
    window.addEventListener('online', triggerBackgroundSync);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('online', triggerBackgroundSync);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Pure commit helper — zero side effects inside React state updaters (StrictMode & React 19 safe)
  const commitFamily = (
    updater: (prev: FamilySpace) => FamilySpace,
    options?: { skipCloud?: boolean; immediateCloud?: boolean }
  ): FamilySpace => {
    userMutatedRef.current = true;
    const next: FamilySpace = {
      ...updater(familyRef.current),
      updatedAt: Date.now(),
    };
    familyRef.current = next;
    setFamily(next);
    saveFamilySpace(next, options);
    return next;
  };

  const activeProfile: ChildProfile | null =
    view.kind !== 'lock'
      ? (view.profileId ? family.profiles.find((p) => p.id === view.profileId) : family.profiles[0]) ??
        null
      : null;

  const isFamilyClaimed = Boolean(family.claimedAt || family.familyPasscode);

  // Recover gracefully if an active child profile disappears (e.g. after restore/delete)
  useEffect(() => {
    if (view.kind !== 'lock' && view.kind !== 'parent' && !activeProfile) {
      setView({ kind: 'lock' });
    }
  }, [view.kind, activeProfile]);

  const rememberLocalChild = (profileId: string) => {
    setLocalSignedInIds((prev) => {
      if (prev.includes(profileId)) return prev;
      const next = [...prev, profileId];
      try {
        localStorage.setItem(LOCAL_SIGNED_IN_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  // Close quick player switcher on outside click or Escape
  useEffect(() => {
    if (!switcherOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSwitcherOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [switcherOpen]);

  const activeTheme: ThemeId = activeProfile?.settings.theme ?? family.defaultTheme;
  const reducedMotion = activeProfile?.settings.reducedMotion ?? false;
  const soundEnabled = activeProfile?.settings.soundEnabled ?? true;
  // On the lock screen, honor voiceNarration if any child profile in the family uses voice cues
  const voiceNarration =
    activeProfile?.settings.voiceNarration ??
    family.profiles.some((p) => p.settings.voiceNarration);

  const activeWorldId: WorldId = activeProfile
    ? resolveActiveWorld(activeProfile.activeWorldId, activeProfile.totalDeliberateSolves).id
    : 'meadow';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
    document.documentElement.setAttribute('data-reduced-motion', String(reducedMotion));
    document.documentElement.setAttribute('data-sunset', sunsetWarming ? 'warming' : 'normal');
    soundEngine.configure({
      enabled: soundEnabled,
      voiceEnabled: voiceNarration,
      theme: activeTheme,
      world: activeWorldId,
    });
  }, [activeTheme, reducedMotion, sunsetWarming, soundEnabled, voiceNarration, activeWorldId]);

  // Prevent accidental right-click context menus and image dragging on kid-facing screens
  useEffect(() => {
    const isEditable = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(target.closest('input, textarea, [contenteditable="true"]'));
    };
    const onContextMenu = (e: MouseEvent) => {
      if (view.kind !== 'parent' && !isEditable(e.target)) {
        e.preventDefault();
      }
    };
    const onDragStart = (e: DragEvent) => {
      if (!isEditable(e.target)) {
        e.preventDefault();
      }
    };
    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('dragstart', onDragStart);
    return () => {
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('dragstart', onDragStart);
    };
  }, [view.kind]);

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
      commitFamily((prev) => ({
        ...prev,
        defaultTheme: theme,
        profiles: prev.profiles.map((p) =>
          p.id === activeProfile.id
            ? { ...p, settings: { ...p.settings, theme }, updatedAt: Date.now() }
            : p
        ),
      }));
    } else {
      commitFamily((prev) => ({ ...prev, defaultTheme: theme }));
    }
  };

  const handleCreateChild = async (data: {
    name: string;
    avatarId: string;
    jacketId?: AvatarJacketId;
    age: number;
    pictureSequence: string[];
  }): Promise<{ ok: true; profileId: string } | { ok: false; error: string }> => {
    const existingPinHash = familyRef.current.profiles.find(
      (p) => p.settings.parentPinHash
    )?.settings.parentPinHash;
    const created = createChildProfile({
      ...data,
      familySalt: familyRef.current.id,
      theme: activeTheme,
    });
    const profile: ChildProfile = existingPinHash
      ? { ...created, settings: { ...created.settings, parentPinHash: existingPinHash } }
      : created;
    const candidateFamily: FamilySpace = {
      ...familyRef.current,
      profiles: [...familyRef.current.profiles, profile],
      updatedAt: Date.now(),
    };

    // Register the 5-picture passcode in Cloudflare D1 so login works from any device
    const reg = await registerPasscodeInCloud(candidateFamily, profile.id, data.pictureSequence);
    if (!reg.ok && reg.taken) {
      return { ok: false, error: reg.error };
    }

    if (reg.ok) {
      cloudSyncManager.markLinked(reg.family);
      commitFamily(() => reg.family, { skipCloud: true });
    } else {
      // Offline or transient network issue: save locally so the child can play immediately
      commitFamily(() => candidateFamily);
    }

    rememberLocalChild(profile.id);
    return { ok: true, profileId: profile.id };
  };

  const handleCloudChildLogin = (result: {
    profileId: string;
    family: FamilySpace;
  }) => {
    const local = familyRef.current;
    const hasLocalData = local.profiles.length > 0 || local.trials.length > 0;
    const adopted: FamilySpace = hasLocalData
      ? {
          ...mergeFamilySpaces(local, result.family),
          syncCode: result.family.syncCode,
          familyPasscode: result.family.familyPasscode ?? local.familyPasscode,
          claimedAt: result.family.claimedAt ?? local.claimedAt,
          syncRevision: result.family.syncRevision,
          lastSyncedAt: result.family.lastSyncedAt,
        }
      : result.family;

    cloudSyncManager.markLinked(adopted);
    commitFamily(() => adopted, { skipCloud: true });

    const matched =
      adopted.profiles.find((p) => p.id === result.profileId) ?? adopted.profiles[0];
    if (!matched) return;

    rememberLocalChild(matched.id);
    setView({ kind: 'playroom', profileId: matched.id });
  };

  const handleGrownUpFamilySignedIn = (remoteFamily: FamilySpace) => {
    const local = familyRef.current;
    const hasLocalData = local.profiles.length > 0 || local.trials.length > 0;
    const adopted: FamilySpace = hasLocalData
      ? {
          ...mergeFamilySpaces(local, remoteFamily),
          syncCode: remoteFamily.syncCode,
          familyPasscode: remoteFamily.familyPasscode,
          claimedAt: remoteFamily.claimedAt ?? local.claimedAt,
          syncRevision: remoteFamily.syncRevision,
          lastSyncedAt: remoteFamily.lastSyncedAt,
        }
      : remoteFamily;

    cloudSyncManager.markLinked(adopted);
    commitFamily(() => adopted, { skipCloud: true });
    setGrownUpAuthMode(null);
    setView({ kind: 'parent', profileId: adopted.profiles[0]?.id });
  };

  const handleUpdateFamilyPinEverywhere = (newPin: string, pinHash: string) => {
    const now = Date.now();
    commitFamily(
      (prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) => ({
          ...p,
          settings: { ...p.settings, parentPinHash: pinHash },
          updatedAt: now,
        })),
      }),
      { immediateCloud: true }
    );
    if (familyRef.current.syncCode) {
      void updateCloudFamilyPin(familyRef.current.syncCode, newPin);
    }
  };

  const handleRecordTrial = (
    trial: TrialRecord,
    earnedMarble: boolean,
    earnedHardSolve: boolean
  ) => {
    let unlocked: WonderItem | null = null;
    let unlockedWorld: AdventureWorld | null = null;

    // Immediately fire lightweight append-only delta trial sync (~350 bytes) to Cloudflare D1
    if (familyRef.current.syncCode) {
      void pushTrialDelta(familyRef.current.syncCode, [trial]);
    }

    commitFamily((prev) => {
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
        const prevSolves = p.totalDeliberateSolves;
        let totalDeliberateSolves = p.totalDeliberateSolves;

        if (earnedMarble) {
          marbleCount += 1;
          marblesTowardCapsule += 1;
          totalDeliberateSolves += 1;

          // Detect crossing an Adventure World threshold
          const crossed = ADVENTURE_WORLDS.find(
            (w) => w.unlockSolves > 0 && prevSolves < w.unlockSolves && totalDeliberateSolves >= w.unlockSolves
          );
          if (crossed) {
            unlockedWorld = crossed;
          }

          if (marblesTowardCapsule >= nextCapsuleThreshold) {
            const worldForDrop = resolveActiveWorld(p.activeWorldId, totalDeliberateSolves).id;
            const candidate = pickNextWonderItem(
              wonderShelfIds,
              marbleCount + Date.now(),
              worldForDrop
            );
            if (candidate) {
              unlocked = candidate;
              wonderShelfIds = [...wonderShelfIds, candidate.id];
              marblesTowardCapsule = 0;
              nextCapsuleThreshold = pickNextCapsuleThreshold(
                marbleCount + totalDeliberateSolves,
                earnedHardSolve
              );
            } else {
              // All 30 toys collected: keep jar calmly full without wrapping to an empty drop
              marblesTowardCapsule = nextCapsuleThreshold;
            }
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
    }, { immediateCloud: true });

    if (unlocked) {
      soundEngine.playCapsuleReveal();
      setRevealedWonder(unlocked);
    } else if (unlockedWorld) {
      soundEngine.playCapsuleReveal();
      setNewlyUnlockedWorld(unlockedWorld);
    }
  };

  const handleAwardBonusMarble = (profileId: string) => {
    let unlocked: WonderItem | null = null;
    commitFamily((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => {
        if (p.id !== profileId) return p;

        const marbleCount = p.marbleCount + 1;
        let marblesTowardCapsule = p.marblesTowardCapsule + 1;
        let nextCapsuleThreshold = p.nextCapsuleThreshold;
        let wonderShelfIds = p.wonderShelfIds;

        if (marblesTowardCapsule >= nextCapsuleThreshold) {
          const worldForDrop = resolveActiveWorld(p.activeWorldId, p.totalDeliberateSolves).id;
          const candidate = pickNextWonderItem(wonderShelfIds, marbleCount + Date.now(), worldForDrop);
          if (candidate) {
            unlocked = candidate;
            wonderShelfIds = [...wonderShelfIds, candidate.id];
            marblesTowardCapsule = 0;
            nextCapsuleThreshold = pickNextCapsuleThreshold(marbleCount, false);
          } else {
            marblesTowardCapsule = nextCapsuleThreshold;
          }
        }

        return {
          ...p,
          marbleCount,
          marblesTowardCapsule,
          nextCapsuleThreshold,
          wonderShelfIds,
          updatedAt: Date.now(),
        };
      }),
    }), { immediateCloud: true });

    if (unlocked) {
      soundEngine.playCapsuleReveal();
      setRevealedWonder(unlocked);
    }
  };

  const handleStampOffScreenQuest = (profileId: string, questId: string) => {
    let unlocked: WonderItem | null = null;
    commitFamily((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => {
        if (p.id !== profileId) return p;
        const existing = p.completedQuestIds ?? [];
        if (existing.includes(questId)) return p;

        const marbleCount = p.marbleCount + 1;
        let marblesTowardCapsule = p.marblesTowardCapsule + 1;
        let nextCapsuleThreshold = p.nextCapsuleThreshold;
        let wonderShelfIds = p.wonderShelfIds;

        if (marblesTowardCapsule >= nextCapsuleThreshold) {
          const worldForDrop = resolveActiveWorld(p.activeWorldId, p.totalDeliberateSolves).id;
          const candidate = pickNextWonderItem(wonderShelfIds, marbleCount + Date.now(), worldForDrop);
          if (candidate) {
            unlocked = candidate;
            wonderShelfIds = [...wonderShelfIds, candidate.id];
            marblesTowardCapsule = 0;
            nextCapsuleThreshold = pickNextCapsuleThreshold(marbleCount, false);
          } else {
            marblesTowardCapsule = nextCapsuleThreshold;
          }
        }

        return {
          ...p,
          completedQuestIds: [...existing, questId],
          marbleCount,
          marblesTowardCapsule,
          nextCapsuleThreshold,
          wonderShelfIds,
          updatedAt: Date.now(),
        };
      }),
    }), { immediateCloud: true });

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

  const showChildNameCard = Boolean(
    activeProfile && view.kind !== 'lock' && view.kind !== 'parent'
  );
  const kidAmbient = showChildNameCard ? getKidAmbientTheme(activeProfile) : null;
  const switchableProfiles =
    showChildNameCard && activeProfile
      ? family.profiles.filter(
          (p) =>
            p.id === activeProfile.id ||
            localSignedInIds.includes(p.id) ||
            family.profiles.length > 1
        )
      : [];
  const otherSiblings =
    showChildNameCard && activeProfile
      ? switchableProfiles.filter((p) => p.id !== activeProfile.id).slice(0, 3)
      : [];

  const handleSwitchChildTurn = (nextProfile: ChildProfile) => {
    soundEngine.playTap();
    setSwitcherOpen(false);
    rememberLocalChild(nextProfile.id);
    if (activeProfile?.id !== nextProfile.id) {
      setView({ kind: 'playroom', profileId: nextProfile.id });
      if (familyRef.current.syncCode) {
        void cloudSyncManager.syncNow(familyRef.current);
      }
    }
  };

  return (
    <div
      className={`app-shell ${view.kind !== 'parent' ? 'app-shell--viewport' : ''} ${kidAmbient ? 'kid-tinted' : ''}`}
      style={
        kidAmbient
          ? ({
              '--kid-bg': kidAmbient.bg,
              '--kid-bar': kidAmbient.bar,
              '--kid-ring': kidAmbient.ring,
              '--kid-pill': kidAmbient.pill,
            } as React.CSSProperties)
          : undefined
      }
    >
      <a href="#main-content" className="visually-hidden">
        Skip to content
      </a>

      <header className={`topbar no-print ${kidAmbient ? 'kid-tinted-bar' : ''}`}>
        {showChildNameCard && activeProfile ? (
          <div className="topbar-turn-group">
            <div className="player-switcher-wrap" ref={switcherRef}>
              <button
                type="button"
                className="topbar-player-card"
                aria-haspopup="menu"
                aria-expanded={switcherOpen}
                aria-label={`Signed in as ${activeProfile.name}. Tap to switch player.`}
                onClick={() => {
                  soundEngine.playTap();
                  setSwitcherOpen((o) => !o);
                }}
              >
                <span className="topbar-player-avatar-ring">
                  <AvatarCharacter
                    id={activeProfile.avatarId}
                    jacketId={activeProfile.jacketId}
                    theme={activeTheme}
                    size={52}
                  />
                </span>
                <span className="topbar-player-name">{activeProfile.name}</span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  style={{
                    opacity: 0.72,
                    transform: switcherOpen ? 'rotate(180deg)' : undefined,
                    transition: 'transform 150ms ease',
                  }}
                >
                  <path d="M4 6l4 4 4-4" />
                </svg>
              </button>

              {switcherOpen && (
                <div className="player-switcher-menu" role="menu" aria-label="Switch player">
                  {switchableProfiles.map((p) => {
                    const isCurrent = p.id === activeProfile.id;
                    const pAmbient = getKidAmbientTheme(p);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isCurrent}
                        className={`player-switcher-item ${isCurrent ? 'current' : ''}`}
                        style={
                          pAmbient
                            ? {
                                borderColor: isCurrent ? pAmbient.ring : undefined,
                                background: isCurrent ? pAmbient.bar : pAmbient.bg,
                              }
                            : undefined
                        }
                        onClick={() => handleSwitchChildTurn(p)}
                      >
                        <AvatarCharacter
                          id={p.avatarId}
                          jacketId={p.jacketId}
                          theme={p.settings.theme}
                          size={44}
                        />
                        <span className="player-switcher-item-name">{p.name}</span>
                        {isCurrent && <UiIcon name="check" size={16} />}
                      </button>
                    );
                  })}
                  <div className="player-switcher-divider" />
                  <button
                    type="button"
                    role="menuitem"
                    className="player-switcher-action"
                    onClick={() => {
                      soundEngine.playTap();
                      setSwitcherOpen(false);
                      if (isFamilyClaimed) {
                        setPendingPinProfile(activeProfile);
                      } else {
                        setGrownUpAuthMode('claim');
                      }
                    }}
                  >
                    <UiIcon name="key" size={16} />
                    <span style={{ flex: 1, textAlign: 'left' }}>Parent Mode</span>
                    {!isFamilyClaimed && <span className="player-switcher-badge">Claim</span>}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="player-switcher-action"
                    onClick={() => {
                      soundEngine.playTap();
                      setSwitcherOpen(false);
                      setView({ kind: 'lock' });
                    }}
                  >
                    <UiIcon name="lock" size={16} />
                    <span>Sign in another player</span>
                  </button>
                </div>
              )}
            </div>

            {/* 1-tap Turn-Taking sibling chips right in the header */}
            {otherSiblings.length > 0 && (
              <div className="turn-chips" role="group" aria-label="Take turns">
                {otherSiblings.map((sib) => {
                  const sibAmbient = getKidAmbientTheme(sib);
                  return (
                    <button
                      key={sib.id}
                      type="button"
                      className="turn-chip"
                      style={
                        sibAmbient
                          ? {
                              background: sibAmbient.pill,
                              borderColor: sibAmbient.ring,
                            }
                          : undefined
                      }
                      aria-label={`Switch turn to ${sib.name}`}
                      onClick={() => handleSwitchChildTurn(sib)}
                    >
                      <AvatarCharacter
                        id={sib.avatarId}
                        jacketId={sib.jacketId}
                        theme={sib.settings.theme}
                        size={32}
                      />
                      <span>{sib.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="topbar-brand">
            <BrandMark size={34} />
            <span>learnfun</span>
          </div>
        )}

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
                commitFamily((prev) => ({
                  ...prev,
                  profiles: prev.profiles.map((p) =>
                    p.id === activeProfile.id
                      ? {
                          ...p,
                          settings: { ...p.settings, soundEnabled: !p.settings.soundEnabled },
                          updatedAt: Date.now(),
                        }
                      : p
                  ),
                }))
              }
            >
              <UiIcon name={soundEnabled ? 'sound_on' : 'sound_off'} size={20} />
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
              <UiIcon name="lock" size={19} />
              <span>{view.kind === 'parent' ? 'Exit Parent' : 'Sign out'}</span>
            </button>
          )}
        </div>
      </header>

      <main id="main-content" className="main-container" tabIndex={-1}>
        {(view.kind === 'lock' || (view.kind !== 'parent' && !activeProfile)) && (
          <PictureLockScreen
            profiles={family.profiles}
            familySalt={family.id}
            isFamilyClaimed={isFamilyClaimed}
            theme={activeTheme}
            shuffleGrid={family.profiles.some((p) => p.settings.shufflePasswordGrid)}
            onLoginChild={(p) => {
              rememberLocalChild(p.id);
              setView({ kind: 'playroom', profileId: p.id });
            }}
            onCloudChildLogin={handleCloudChildLogin}
            onOpenOnboarding={() => setOnboardingOpen(true)}
            onOpenGrownUpSignIn={() => setGrownUpAuthMode('signin')}
            onOpenGrownUpClaim={() => setGrownUpAuthMode('claim')}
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
            onSelectWorld={(worldId: WorldId) => {
              commitFamily((prev) => ({
                ...prev,
                profiles: prev.profiles.map((p) =>
                  p.id === activeProfile.id ? { ...p, activeWorldId: worldId, updatedAt: Date.now() } : p
                ),
              }));
            }}
            onStampQuest={(questId: string) => handleStampOffScreenQuest(activeProfile.id, questId)}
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
          <div className="freeplay-stage">
            <div className="stage-header">
              <button
                type="button"
                className="home-icon-btn"
                aria-label="Playroom"
                title="Playroom"
                onClick={() => {
                  soundEngine.playTap();
                  setView({ kind: 'playroom', profileId: activeProfile.id });
                }}
              >
                <UiIcon name="home" size={22} />
              </button>
              <div className="freeplay-icon-switcher" role="group" aria-label="Free play toys">
                {FREE_PLAY_TOYS.map((toy) => (
                  <button
                    key={toy.id}
                    type="button"
                    aria-pressed={view.toyId === toy.id}
                    className={`freeplay-switch-btn ${view.toyId === toy.id ? 'active' : ''}`}
                    title={toy.title}
                    onClick={() => {
                      soundEngine.playTap();
                      setView({ kind: 'freeplay', profileId: activeProfile.id, toyId: toy.id });
                    }}
                  >
                    <GameIcon iconKey={toy.iconKey} size={24} />
                    <span>{toy.title}</span>
                  </button>
                ))}
              </div>
            </div>

            {activeTheme === 'kawaii70s' && (
              <KawaiiGuideBubble
                theme={activeTheme}
                character="tama"
                mood="happy"
                compact
                message={
                  view.toyId === 'marbles'
                    ? 'Drop marbles and move pegs to hear the chimes!'
                    : view.toyId === 'atelier'
                      ? 'Place wooden shapes and build anything you like!'
                      : view.toyId === 'draw'
                        ? 'Draw with crayons, paint, and stamps!'
                        : view.toyId === 'jigsaw'
                          ? 'Match the 16 pieces to build the picture!'
                          : 'Tap spots to add friends — watch them jump over the rope!'
                }
              />
            )}

            {view.toyId === 'marbles' && <MarbleChimeBoard theme={activeTheme} />}
            {view.toyId === 'atelier' && <PatternAtelier />}
            {view.toyId === 'loom' && <SoundLoom theme={activeTheme} />}
            {view.toyId === 'draw' && <DrawingPad />}
            {view.toyId === 'jigsaw' && <PicturePuzzle />}
          </div>
        )}

        {view.kind === 'shelf' && activeProfile && (
          <WonderShelfView
            ownedIds={activeProfile.wonderShelfIds}
            theme={activeTheme}
            onEarnBonusMarble={() => handleAwardBonusMarble(activeProfile.id)}
            onBack={() => setView({ kind: 'playroom', profileId: activeProfile.id })}
          />
        )}

        {view.kind === 'parent' && (
          <ParentDashboard
            family={family}
            initialProfileId={activeProfile?.id ?? family.profiles[0]?.id ?? ''}
            syncStatus={syncStatus}
            onSyncNow={() => cloudSyncManager.syncNow(familyRef.current)}
            onLinkCloudFamily={(merged) => {
              cloudSyncManager.markLinked(merged);
              commitFamily(() => merged, { skipCloud: true });
            }}
            onUnlinkCloud={() => {
              cloudSyncManager.markOff();
              commitFamily(
                (prev) => ({
                  ...prev,
                  syncCode: undefined,
                  familyPasscode: undefined,
                  claimedAt: undefined,
                  syncRevision: undefined,
                  lastSyncedAt: undefined,
                }),
                { skipCloud: true }
              );
            }}
            onUpdateProfile={(pid, updater) =>
              commitFamily((prev) => ({
                ...prev,
                profiles: prev.profiles.map((p) => (p.id === pid ? updater(p) : p)),
              }))
            }
            onUpdateFamilyPin={handleUpdateFamilyPinEverywhere}
            onUpdateDefaultTheme={(theme) =>
              commitFamily((prev) => ({ ...prev, defaultTheme: theme }))
            }
            onReplaceFamily={(next) => {
              commitFamily(() => ({
                ...next,
                syncCode: next.syncCode ?? familyRef.current.syncCode,
                familyPasscode: next.familyPasscode ?? familyRef.current.familyPasscode,
                claimedAt: next.claimedAt ?? familyRef.current.claimedAt,
              }));
              setView({ kind: 'parent', profileId: next.profiles[0]?.id });
            }}
            onDeleteProfile={(pid) => {
              const now = Date.now();
              const updated = commitFamily((prev) => ({
                ...prev,
                profiles: prev.profiles.filter((p) => p.id !== pid),
                trials: prev.trials.filter((t) => t.profileId !== pid),
                deletedProfileIds: { ...(prev.deletedProfileIds ?? {}), [pid]: now },
              }), { immediateCloud: true });
              setView({ kind: 'parent', profileId: updated.profiles[0]?.id });
            }}
            onPlayAsChild={(pid) => {
              soundEngine.playTap();
              rememberLocalChild(pid);
              setView({ kind: 'playroom', profileId: pid });
            }}
            onOpenClaimFamily={() => setGrownUpAuthMode('claim')}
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
        isFamilyClaimed={isFamilyClaimed}
        familyLabel={family.label}
        onCreate={handleCreateChild}
        onStartPlaying={(profileId) => {
          setOnboardingOpen(false);
          setView({ kind: 'playroom', profileId });
        }}
        onClaimAccount={() => {
          setOnboardingOpen(false);
          setGrownUpAuthMode('claim');
        }}
        onClose={() => setOnboardingOpen(false)}
      />

      <ParentPinModal
        open={pendingPinProfile !== null}
        expectedHash={
          pendingPinProfile?.settings.parentPinHash ??
          family.profiles.find((p) => p.settings.parentPinHash)?.settings.parentPinHash
        }
        familySalt={family.id}
        onCancel={() => setPendingPinProfile(null)}
        onUnlock={() => {
          const target = pendingPinProfile;
          setPendingPinProfile(null);
          setView({ kind: 'parent', profileId: target?.id });
        }}
        onSaveNewPin={(newPin) => {
          const target = pendingPinProfile;
          const pinHash = hashParentPin(newPin, family.id);
          handleUpdateFamilyPinEverywhere(newPin, pinHash);
          setPendingPinProfile(null);
          setView({ kind: 'parent', profileId: target?.id });
        }}
      />

      <GrownUpAuthModal
        open={grownUpAuthMode !== null}
        initialMode={grownUpAuthMode ?? 'signin'}
        family={family}
        theme={activeTheme}
        onClose={() => setGrownUpAuthMode(null)}
        onSignedIn={(remoteFamily) => handleGrownUpFamilySignedIn(remoteFamily)}
        onClaimed={(claimedFamily, _pin, nextAction) => {
          cloudSyncManager.markLinked(claimedFamily);
          commitFamily(() => claimedFamily, { skipCloud: true });
          setGrownUpAuthMode(null);
          if (nextAction === 'add_child') {
            setOnboardingOpen(true);
          } else if (nextAction === 'parent') {
            setView({ kind: 'parent', profileId: claimedFamily.profiles[0]?.id });
          }
        }}
        onOfflinePinFallback={(pin) => {
          const pinHash = hashParentPin(pin, family.id);
          handleUpdateFamilyPinEverywhere(pin, pinHash);
          setGrownUpAuthMode(null);
          setView({ kind: 'parent', profileId: activeProfile?.id ?? family.profiles[0]?.id });
        }}
        onUseLocalParentMode={
          isFamilyClaimed && family.profiles[0]
            ? () => {
                setGrownUpAuthMode(null);
                setPendingPinProfile(activeProfile ?? family.profiles[0]);
              }
            : undefined
        }
      />

      <CapsuleRevealDialog
        item={revealedWonder}
        theme={activeTheme}
        inActiveSession={view.kind === 'session'}
        onClose={() => setRevealedWonder(null)}
        onVisitShelf={() => {
          setRevealedWonder(null);
          if (activeProfile) {
            setView({ kind: 'shelf', profileId: activeProfile.id });
          }
        }}
      />

      <WorldUnlockDialog
        world={newlyUnlockedWorld}
        onExplore={(w) => {
          setNewlyUnlockedWorld(null);
          if (activeProfile) {
            commitFamily((prev) => ({
              ...prev,
              profiles: prev.profiles.map((p) =>
                p.id === activeProfile.id ? { ...p, activeWorldId: w.id, updatedAt: Date.now() } : p
              ),
            }));
          }
        }}
        onClose={() => setNewlyUnlockedWorld(null)}
      />
    </div>
  );
}
