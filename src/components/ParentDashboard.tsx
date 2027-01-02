import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  ChildProfile,
  ChildSettings,
  DomainFocusMode,
  FamilySpace,
  ThemeId,
} from '../types/models';
import {
  analyzeChildProfile,
  formatClinicianEvaluationReport,
  formatClinicianSummaryText,
} from '../engine/psychometrics';
import { resolveActiveWorld } from '../engine/worlds';
import {
  exportFamilyJson,
  hashParentPin,
  importFamilyJson,
  updateChildProfileDetails,
} from '../engine/storage';
import {
  createCloudFamily,
  deleteCloudFamily,
  registerPasscodeInCloud,
  type SyncStatusState,
} from '../engine/cloudSync';
import { GAME_BY_ID, GAMES } from '../games/registry';
import { encodePasscodeNumber, getPasscodeItemLabel } from '../engine/pictureAuth';
import { UiIcon } from './Icons';
import { PasscodeTileArt } from './PasscodeArt';
import { AvatarCharacter } from './AvatarArt';
import { ParentalGate } from './ParentalGate';
import { EditProfileModal } from './EditProfileModal';
import { LegalComplianceModal } from './LegalComplianceModal';
import { ModalDialog } from './ModalDialog';
import { CopySyncCodeControl, JoinFamilyModal } from './CloudSyncModals';
import { soundEngine } from '../engine/audio';

type ParentTab = 'overview' | 'flags' | 'guessing' | 'next' | 'clinical' | 'passcodes' | 'settings';

const TAB_ORDER: ParentTab[] = ['overview', 'flags', 'guessing', 'next', 'clinical', 'passcodes', 'settings'];

interface ParentDashboardProps {
  family: FamilySpace;
  initialProfileId: string;
  syncStatus: SyncStatusState;
  onSyncNow: () => Promise<{ ok: boolean; error?: string }>;
  onLinkCloudFamily: (merged: FamilySpace) => void;
  onUnlinkCloud: () => void;
  onUpdateProfile: (profileId: string, updater: (p: ChildProfile) => ChildProfile) => void;
  onUpdateDefaultTheme: (theme: ThemeId) => void;
  onReplaceFamily: (next: FamilySpace) => void;
  onDeleteProfile: (profileId: string) => void;
  onAddProfile: () => void;
  onExit: () => void;
}

function triggerFileShareOrDownload(filename: string, content: string, mimeType: string) {
  // Native iOS Share Sheet inside WKWebView
  if (window.webkit?.messageHandlers?.learnfunShare) {
    window.webkit.messageHandlers.learnfunShare.postMessage({ filename, content, mimeType });
    return;
  }
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  // Keep ObjectURL alive long enough for Safari WebKit download reader
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function ParentDashboard({
  family,
  initialProfileId,
  syncStatus,
  onSyncNow,
  onLinkCloudFamily,
  onUnlinkCloud,
  onUpdateProfile,
  onUpdateDefaultTheme,
  onReplaceFamily,
  onDeleteProfile,
  onAddProfile,
  onExit,
}: ParentDashboardProps) {
  const [selectedId, setSelectedId] = useState(initialProfileId);
  const [tab, setTab] = useState<ParentTab>('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [pinDialogOpen, setPinDialogOpen] = useState(false);
  const [joinSyncOpen, setJoinSyncOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [gateAction, setGateAction] = useState<{
    purpose: string;
    run: () => void;
  } | null>(null);
  const [appliedNote, setAppliedNote] = useState<{ tone: 'good' | 'warn'; text: string } | null>(
    null
  );

  const noteTimerRef = useRef<number | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (noteTimerRef.current !== null) window.clearTimeout(noteTimerRef.current);
    };
  }, []);

  const showNote = (text: string, tone: 'good' | 'warn' = 'good') => {
    setAppliedNote({ tone, text });
    if (noteTimerRef.current !== null) window.clearTimeout(noteTimerRef.current);
    noteTimerRef.current = window.setTimeout(() => {
      noteTimerRef.current = null;
      setAppliedNote(null);
    }, 3200);
  };

  const profile =
    family.profiles.find((p) => p.id === selectedId) ?? family.profiles[0] ?? null;

  const report = useMemo(() => {
    if (!profile) return null;
    return analyzeChildProfile(profile, family.trials);
  }, [profile, family.trials]);

  if (!profile || !report) {
    return (
      <div className="card-raised" style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
        <h1>Parent Mode</h1>
        <p style={{ color: 'var(--ink-secondary)', marginTop: 8 }}>No child profiles yet.</p>
        <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center', gap: 12 }}>
          <button type="button" className="btn-primary" onClick={onAddProfile}>
            Add child
          </button>
          <button type="button" className="btn-quiet" onClick={onExit}>
            Back
          </button>
        </div>
      </div>
    );
  }

  const patchSettings = (patch: Partial<ChildSettings>, note?: string) => {
    soundEngine.playTap();
    onUpdateProfile(profile.id, (p) => ({
      ...p,
      settings: { ...p.settings, ...patch },
      updatedAt: Date.now(),
    }));
    if (patch.theme) {
      onUpdateDefaultTheme(patch.theme);
    }
    if (note) showNote(note, 'good');
  };

  const downloadSummary = () => {
    const text = formatClinicianSummaryText(profile, report);
    triggerFileShareOrDownload(
      `learnfun-summary-${profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`,
      text,
      'text/plain'
    );
  };

  const downloadClinicalPacket = () => {
    const md = formatClinicianEvaluationReport(profile, report);
    triggerFileShareOrDownload(
      `learnfun-clinical-review-${profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`,
      md,
      'text/markdown'
    );
    showNote('Downloaded Clinical Evaluation Packet (.md)', 'good');
  };

  const downloadBackupJson = () => {
    const json = exportFamilyJson(family);
    triggerFileShareOrDownload('learnfun-family-backup.json', json, 'application/json');
  };

  const printSummary = () => {
    if (window.webkit?.messageHandlers?.learnfunPrint) {
      window.webkit.messageHandlers.learnfunPrint.postMessage({
        title: `learnfun Summary - ${profile.name}`,
      });
      return;
    }
    window.print();
  };

  const handleEnableCloudSync = async () => {
    setSyncBusy(true);
    const res = await createCloudFamily(family);
    setSyncBusy(false);
    if (!res.ok) {
      soundEngine.playNeutralTryAgain();
      showNote(res.error, 'warn');
      return;
    }
    soundEngine.playSuccess();
    onLinkCloudFamily(res.family);
    showNote('Cloud sync is on. Save your Sync Code to link other devices.', 'good');
  };

  const handleManualSync = async () => {
    setSyncBusy(true);
    const res = await onSyncNow();
    setSyncBusy(false);
    if (!res.ok) {
      soundEngine.playNeutralTryAgain();
      showNote(res.error ?? 'Could not sync right now.', 'warn');
      return;
    }
    soundEngine.playSuccess();
    showNote('Synced across devices.', 'good');
  };

  const handleDeleteCloudCopy = async () => {
    if (!family.syncCode) return;
    setSyncBusy(true);
    const res = await deleteCloudFamily(family.syncCode);
    setSyncBusy(false);
    if (!res.ok) {
      soundEngine.playNeutralTryAgain();
      showNote(res.error, 'warn');
      return;
    }
    soundEngine.playTap();
    onUnlinkCloud();
    showNote('Cloud copy deleted. Local data remains on this device.', 'good');
  };

  const syncStatusLabel = (() => {
    if (!family.syncCode) return 'Off';
    if (syncBusy || syncStatus.kind === 'syncing') return 'Syncing…';
    if (syncStatus.kind === 'offline') return 'Offline · saved on device';
    if (syncStatus.kind === 'error') return syncStatus.message || 'Sync error';
    const ts = syncStatus.lastSyncedAt ?? family.lastSyncedAt;
    if (ts) {
      const timeStr = new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      return `Synced · ${timeStr}`;
    }
    return 'Connected';
  })();

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = importFamilyJson(text);
      if (!parsed.ok) {
        soundEngine.playNeutralTryAgain();
        showNote(parsed.error, 'warn');
        return;
      }
      soundEngine.playSuccess();
      onReplaceFamily(parsed.family);
      if (parsed.family.profiles[0]) {
        setSelectedId(parsed.family.profiles[0].id);
      }
      showNote(
        `Restored ${parsed.family.profiles.length} profile(s) and ${parsed.family.trials.length} trial(s).`,
        'good'
      );
    };
    reader.readAsText(file);
  };

  const recentTrials = family.trials
    .filter((t) => t.profileId === profile.id)
    .slice(-15)
    .reverse();

  const cm = report.clinicalMetrics;
  const clinicalItems: { label: string; value: string }[] = [
    ...(cm.corsiForwardMax !== null ? [{ label: 'Corsi forward span', value: `${cm.corsiForwardMax} blocks` }] : []),
    ...(cm.corsiBackwardMax !== null ? [{ label: 'Corsi backward span', value: `${cm.corsiBackwardMax} blocks` }] : []),
    ...(cm.sieglerHighestStage ? [{ label: 'Balance rule stage', value: cm.sieglerHighestStage }] : []),
    ...(cm.towerMedianPlanMs !== null ? [{ label: 'Tower first-move plan', value: `${(cm.towerMedianPlanMs / 1000).toFixed(1)}s` }] : []),
    ...(cm.flankerInterferenceMs !== null
      ? [{ label: 'Flanker interference', value: `${cm.flankerInterferenceMs >= 0 ? '+' : ''}${cm.flankerInterferenceMs}ms` }]
      : []),
    ...(cm.mastermindConsistencyPct !== null
      ? [{ label: 'Mastermind consistency', value: `${cm.mastermindConsistencyPct}%` }]
      : []),
  ];

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setTab(TAB_ORDER[(idx + 1) % TAB_ORDER.length]);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setTab(TAB_ORDER[(idx + TAB_ORDER.length - 1) % TAB_ORDER.length]);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
      {/* Hidden file picker for backup restore */}
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        className="visually-hidden"
        onChange={handleImportFile}
        aria-label="Choose backup JSON file"
      />

      {/* Header + Profile Switcher */}
      <div className="stage-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <AvatarCharacter
            id={profile.avatarId}
            jacketId={profile.jacketId}
            theme={profile.settings.theme}
            size={68}
          />
          <div>
            <h1>Parent Mode · {profile.name}</h1>
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
              Age {profile.age} · Parent notes
            </p>
          </div>
        </div>

        <div className="no-print" style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          {family.profiles.length > 1 && (
            <select
              aria-label="Switch child profile"
              value={profile.id}
              onChange={(e) => setSelectedId(e.target.value)}
              style={{
                minBlockSize: 44,
                padding: '0 12px',
                borderRadius: 'var(--radius-control)',
                border: 'var(--border-width) solid var(--border-strong)',
                background: 'var(--surface-raised)',
              }}
            >
              {family.profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Age {p.age})
                </option>
              ))}
            </select>
          )}
          <button type="button" className="btn-quiet" onClick={() => setEditOpen(true)}>
            <UiIcon name="edit" />
            <span>Edit</span>
          </button>
          <button type="button" className="btn-soft" onClick={onAddProfile}>
            <UiIcon name="plus" />
            <span>Add child</span>
          </button>
        </div>
      </div>

      {appliedNote && (
        <div className={`feedback-banner ${appliedNote.tone}`} role="status">
          <UiIcon name="check" size={16} />
          <span>{appliedNote.text}</span>
        </div>
      )}

      {/* Accessible Tabs */}
      <div className="parent-tabs no-print" role="tablist" aria-label="Parent dashboard sections">
        {(
          [
            ['overview', 'Overview'],
            ['flags', `2e Flags (${report.flags.length})`],
            ['guessing', 'Guessing & Pacing'],
            ['next', 'Next Steps'],
            ['clinical', 'Clinical Review'],
            ['passcodes', `Passcodes (${family.profiles.length})`],
            ['settings', 'Settings'],
          ] as [ParentTab, string][]
        ).map(([id, label], idx) => (
          <button
            key={id}
            id={`tab-${id}`}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onKeyDown={(e) => handleTabKeyDown(e, idx)}
            onClick={() => {
              soundEngine.playTap();
              setTab(id);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <section
          id="panel-overview"
          role="tabpanel"
          aria-labelledby="tab-overview"
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}
        >
          <div className="stat-row">
            <div className="stat-card">
              <span className="stat-label">Deliberate accuracy</span>
              <span className="stat-value">
                {report.deliberateCount + report.uncertainCount > 0
                  ? `${report.deliberateAccuracyPct}%`
                  : '—'}
              </span>
              <span className="stat-sub">Target flow zone: ~85%</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Rapid guessing</span>
              <span className="stat-value">{report.guessingRatePct}%</span>
              <span className="stat-sub">
                {report.rapidGuessCount + report.luckyFastCount} of {report.totalTrials} trials
              </span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Reasoning & Spatial (GAI)</span>
              <span className="stat-value">{report.gaiScore}</span>
              <span className="stat-sub">
                Age-{profile.age} baseline: {report.expectedForAge}
              </span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Proficiency & Control (CPI)</span>
              <span className="stat-value">{report.cpiScore}</span>
              <span className="stat-sub">
                Split: {report.gaiCpiGap >= 0 ? `+${report.gaiCpiGap}` : report.gaiCpiGap}
              </span>
            </div>
          </div>

          <div className="dashboard-split">
            <div className="card-raised">
              <div className="section-heading">
                <h2>Domain Profile</h2>
                <span className="section-meta">
                  Dashed line = age-{profile.age} reference ({report.expectedForAge})
                </span>
              </div>
              <figure style={{ margin: 0 }}>
                <svg
                  width="100%"
                  viewBox="0 0 560 306"
                  role="img"
                  aria-label="Horizontal bar chart comparing eight cognitive and social-emotional domain scores against age baseline"
                >
                  {[25, 50, 75, 100].map((v) => {
                    const x = 182 + (v / 100) * 332;
                    return (
                      <g key={v}>
                        <line x1={x} y1="12" x2={x} y2="278" stroke="var(--border)" strokeWidth="1" />
                        <text x={x} y="296" textAnchor="middle" fontSize="11" fill="var(--ink-muted)" className="mono">
                          {v}
                        </text>
                      </g>
                    );
                  })}

                  <line
                    x1={182 + (report.expectedForAge / 100) * 332}
                    y1="8"
                    x2={182 + (report.expectedForAge / 100) * 332}
                    y2="280"
                    stroke="var(--ink-secondary)"
                    strokeWidth="1.6"
                    strokeDasharray="4 4"
                  />

                  {report.domains.map((d, i) => {
                    const y = 20 + i * 32;
                    const barW = Math.max(6, (d.rating / 100) * 332);
                    const isAbove = d.deltaFromAge >= 10;
                    const isBelow = d.deltaFromAge <= -10;
                    return (
                      <g key={d.domain}>
                        <text x="172" y={y + 15} textAnchor="end" fontSize="12.5" fill="var(--ink)">
                          {d.label}
                        </text>
                        <rect
                          x="182"
                          y={y + 3}
                          width={barW}
                          height="16"
                          rx="4"
                          fill={isAbove ? 'var(--accent)' : isBelow ? 'var(--warn)' : 'var(--piece-blue)'}
                        />
                        <text x={188 + barW} y={y + 15} fontSize="12" fill="var(--ink-secondary)" className="mono">
                          {d.rating}
                        </text>
                      </g>
                    );
                  })}
                </svg>
                <figcaption className="visually-hidden">
                  Eight cognitive and social-emotional domains compared against age {profile.age} baseline {report.expectedForAge}.
                </figcaption>
              </figure>
            </div>

            <div className="card">
              <h2 id="domain-details-caption" style={{ marginBottom: 'var(--space-3)' }}>
                Domain Details
              </h2>
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="domain-details-caption"
                className="table-wrapper"
              >
                <table className="data-table domain-details-table">
                  <caption className="visually-hidden">Cognitive domain metrics</caption>
                  <thead>
                    <tr>
                      <th scope="col">Domain</th>
                      <th scope="col" className="num">Score</th>
                      <th scope="col" className="num">vs Age</th>
                      <th scope="col" className="num">Trials</th>
                      <th scope="col" className="num">Guess</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.domains.map((d) => (
                      <tr key={d.domain}>
                        <th scope="row">{d.label}</th>
                        <td className="num">{d.rating}</td>
                        <td className="num">{d.deltaFromAge >= 0 ? `+${d.deltaFromAge}` : d.deltaFromAge}</td>
                        <td className="num">{d.trials}</td>
                        <td className="num">{d.rapidGuessPct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {clinicalItems.length > 0 && (
            <div className="card-raised">
              <h2 style={{ marginBottom: 'var(--space-3)' }}>Task Details</h2>
              <div className="stat-row">
                {clinicalItems.map((item) => (
                  <div key={item.label} className="stat-card" style={{ background: 'var(--surface)' }}>
                    <span className="stat-label">{item.label}</span>
                    <span className="stat-value" style={{ fontSize: '1.25rem' }}>
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: 2E PROFILE & FLAGS */}
      {tab === 'flags' && (
        <section
          id="panel-flags"
          role="tabpanel"
          aria-labelledby="tab-flags"
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}
        >
          <div className="card" style={{ background: 'var(--surface-subtle)' }}>
            <p style={{ fontSize: '0.92rem', color: 'var(--ink-secondary)' }}>
              These notes show patterns from the games—not medical diagnoses.
            </p>
          </div>

          {report.flags.length === 0 ? (
            <div className="card-raised">
              <h2>Nothing flagged yet</h2>
              <p style={{ color: 'var(--ink-secondary)', marginTop: 8 }}>
                {report.totalTrials < 12
                  ? `${report.totalTrials} games played so far. Play a few sets across different days to spot clear patterns.`
                  : 'Scores are balanced with low guessing.'}
              </p>
            </div>
          ) : (
            <div className="flag-list">
              {report.flags.map((flag) => (
                <article key={flag.id} className={`flag-card ${flag.kind}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <h3>{flag.title}</h3>
                    <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                      {flag.kind === 'strength' ? 'Strength' : 'Support indicator'} · {flag.confidence} signal
                    </span>
                  </div>
                  <p style={{ fontSize: '0.92rem', color: 'var(--ink)' }}>{flag.observation}</p>
                  <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>{flag.meaning}</p>
                  {flag.suggestedPatch && flag.suggestedActionLabel && (
                    <div style={{ marginTop: 4 }}>
                      <button
                        type="button"
                        className="btn-soft"
                        onClick={() => patchSettings(flag.suggestedPatch!, `Applied: ${flag.suggestedActionLabel}`)}
                      >
                        {flag.suggestedActionLabel}
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: GUESSING & PACING */}
      {tab === 'guessing' && (
        <section
          id="panel-guessing"
          role="tabpanel"
          aria-labelledby="tab-guessing"
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}
        >
          <div className="stat-row">
            <div className="stat-card">
              <span className="stat-label">Deliberate trials</span>
              <span className="stat-value">{report.deliberateCount}</span>
              <span className="stat-sub">Earned marble credit</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Uncertain / effortful</span>
              <span className="stat-value">{report.uncertainCount}</span>
              <span className="stat-sub">Slow or multi-attempt</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Rapid guesses</span>
              <span className="stat-value">{report.rapidGuessCount}</span>
              <span className="stat-sub">Blocked from rewards</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Suggested wind-down</span>
              <span className="stat-value">{report.recommendedSunsetMinutes} min</span>
              <span className="stat-sub">Based on fatigue curve</span>
            </div>
          </div>

          {report.sessionTrend.length >= 2 && (
            <div className="card-raised">
              <div className="section-heading">
                <h2>Session Trend</h2>
                <span className="section-meta">Green = accuracy · Amber = rapid guess</span>
              </div>
              <svg
                width="100%"
                viewBox="0 0 540 160"
                role="img"
                aria-label="Session accuracy and rapid guessing trend across recent play sets"
              >
                {[0, 50, 100].map((v) => {
                  const y = 132 - (v / 100) * 112;
                  return (
                    <g key={v}>
                      <line x1="42" y1={y} x2="520" y2={y} stroke="var(--border)" strokeWidth="1" />
                      <text x="34" y={y + 4} textAnchor="end" fontSize="11" fill="var(--ink-muted)" className="mono">
                        {v}%
                      </text>
                    </g>
                  );
                })}
                {/* 85% Flow target line */}
                <line
                  x1="42"
                  y1={132 - 0.85 * 112}
                  x2="520"
                  y2={132 - 0.85 * 112}
                  stroke="var(--accent)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                  opacity="0.55"
                />
                {(() => {
                  const pts = report.sessionTrend;
                  const stepX = 460 / Math.max(1, pts.length - 1);
                  const accPoints = pts
                    .map((p, i) => `${52 + i * stepX},${132 - (p.accuracyPct / 100) * 112}`)
                    .join(' ');
                  const guessPoints = pts
                    .map((p, i) => `${52 + i * stepX},${132 - (p.guessingPct / 100) * 112}`)
                    .join(' ');
                  return (
                    <>
                      <polyline fill="none" stroke="var(--accent)" strokeWidth="2.5" points={accPoints} />
                      <polyline fill="none" stroke="var(--warn)" strokeWidth="2.2" strokeDasharray="5 3" points={guessPoints} />
                      {pts.map((p, i) => {
                        const x = 52 + i * stepX;
                        const ay = 132 - (p.accuracyPct / 100) * 112;
                        const gy = 132 - (p.guessingPct / 100) * 112;
                        return (
                          <g key={p.sessionId}>
                            <circle cx={x} cy={ay} r="4" fill="var(--accent)" />
                            <circle cx={x} cy={gy} r="3.5" fill="var(--warn)" />
                            <text x={x} y="150" textAnchor="middle" fontSize="11" fill="var(--ink-muted)" className="mono">
                              {p.label}
                            </text>
                          </g>
                        );
                      })}
                    </>
                  );
                })()}
              </svg>
            </div>
          )}

          <div className="dashboard-split">
            <div className="card-raised">
              <h2 id="fatigue-caption" style={{ marginBottom: 'var(--space-3)' }}>
                Session Fatigue Curve
              </h2>
              <div tabIndex={0} role="region" aria-labelledby="fatigue-caption" className="table-wrapper">
                <table className="data-table fatigue-table">
                  <caption className="visually-hidden">Accuracy and guessing by session minute</caption>
                  <thead>
                    <tr>
                      <th scope="col">Window</th>
                      <th scope="col" className="num">Trials</th>
                      <th scope="col" className="num">Accuracy</th>
                      <th scope="col" className="num">Rapid guess</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.fatigueBuckets.map((b) => (
                      <tr key={b.label}>
                        <th scope="row">{b.label}</th>
                        <td className="num">{b.trials}</td>
                        <td className="num">{b.trials > 0 ? `${b.accuracyPct}%` : '—'}</td>
                        <td className="num">{b.trials > 0 ? `${b.rapidGuessPct}%` : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {recentTrials.length > 0 && (
              <div className="card">
                <h2 id="recent-trials-caption" style={{ marginBottom: 'var(--space-3)' }}>
                  Recent Trials
                </h2>
                <div tabIndex={0} role="region" aria-labelledby="recent-trials-caption" className="table-wrapper">
                  <table className="data-table recent-trials-table">
                    <caption className="visually-hidden">Recent puzzle trials</caption>
                    <thead>
                      <tr>
                        <th scope="col">Game</th>
                        <th scope="col">Pace</th>
                        <th scope="col" className="num">Time</th>
                        <th scope="col" className="num">Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentTrials.map((t) => (
                        <tr key={t.id}>
                          <th scope="row">{GAME_BY_ID[t.gameId]?.title ?? t.gameId}</th>
                          <td>{t.guessClass.replace('_', ' ')}</td>
                          <td className="num">{(t.rtMs / 1000).toFixed(1)}s</td>
                          <td className="num">{t.correct ? 'Solved' : 'Missed'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 4: NEXT STEPS & SPECIALIST SUMMARY */}
      {tab === 'next' && (
        <section
          id="panel-next"
          role="tabpanel"
          aria-labelledby="tab-next"
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}
        >
          <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }} className="no-print">
            <button type="button" className="btn-primary" onClick={printSummary}>
              <UiIcon name="print" />
              <span>Print Specialist Summary</span>
            </button>
            <button type="button" className="btn-soft" onClick={downloadSummary}>
              <UiIcon name="download" />
              <span>Download Summary (.txt)</span>
            </button>
          </div>

          <div className="flag-list">
            {report.recommendations.map((rec, i) => (
              <div key={i} className="flag-card">
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  {rec.category === 'in_app'
                    ? 'App pacing'
                    : rec.category === 'offline_play'
                      ? 'Off-screen play'
                      : 'Specialist note'}
                </div>
                <h3>{rec.title}</h3>
                <p style={{ color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>{rec.detail}</p>
              </div>
            ))}
          </div>

          <div className="card">
            <h2 id="games-origin-caption" style={{ marginBottom: 'var(--space-3)' }}>
              Games
            </h2>
            <div tabIndex={0} role="region" aria-labelledby="games-origin-caption" className="table-wrapper">
              <table className="data-table games-table">
                <caption className="visually-hidden">Classic source for each game</caption>
                <thead>
                  <tr>
                    <th scope="col">Game</th>
                    <th scope="col">Based on</th>
                  </tr>
                </thead>
                <tbody>
                  {GAMES.map((g) => (
                    <tr key={g.id}>
                      <th scope="row">{g.title}</th>
                      <td style={{ color: 'var(--ink-secondary)' }}>{g.classicOrigin}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 5: CLINICAL EVALUATION FRAMEWORK */}
      {tab === 'clinical' && (
        <section
          id="panel-clinical"
          role="tabpanel"
          aria-labelledby="tab-clinical"
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}
        >
          <div className="card-raised">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
              <div style={{ maxWidth: 640 }}>
                <h2>Clinical & Psychometric Evaluation Framework</h2>
                <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', marginTop: 6 }}>
                  Structured for review by pediatric neuropsychologists, OTs, SLPs, and 2e educators.
                  Metrics use classical paradigms and heuristic age baselines (0–100) — educational
                  observations only, not a standardized clinical diagnosis.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                <button type="button" className="btn-primary" onClick={downloadClinicalPacket}>
                  <UiIcon name="download" size={16} />
                  <span>Download Review Packet (.md)</span>
                </button>
                <button type="button" className="btn-soft" onClick={printSummary}>
                  <UiIcon name="print" size={16} />
                  <span>Print</span>
                </button>
                <button type="button" className="btn-quiet" onClick={() => setLegalOpen(true)}>
                  <span>Privacy & COPPA</span>
                </button>
              </div>
            </div>
          </div>

          {/* Ex-Gaussian Reaction-Time Variability (IIV) */}
          <div className="stat-row">
            <div className="stat-card">
              <span className="stat-label">Baseline Speed (Ex-Gaussian μ)</span>
              <span className="stat-value">
                {report.exGaussian.sampleSize >= 10
                  ? `${(report.exGaussian.muMs / 1000).toFixed(2)}s`
                  : 'Pending'}
              </span>
              <span className="stat-sub">
                {report.exGaussian.sampleSize >= 10
                  ? `n = ${report.exGaussian.sampleSize} · ${report.exGaussian.basis === 'speeded_tasks' ? 'speeded tasks' : 'task-normalized'}`
                  : `Needs 10+ homogeneous trials (${report.exGaussian.sampleSize}/10)`}
              </span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Short-Term Jitter (σ)</span>
              <span className="stat-value">
                {report.exGaussian.sampleSize >= 10
                  ? `${(report.exGaussian.sigmaMs / 1000).toFixed(2)}s`
                  : '—'}
              </span>
              <span className="stat-sub">Gaussian spread</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Slow-Tail Lapses (τ)</span>
              <span className="stat-value">
                {report.exGaussian.sampleSize >= 10
                  ? `${(report.exGaussian.tauMs / 1000).toFixed(2)}s`
                  : '—'}
              </span>
              <span className="stat-sub">Attentional lapse tail proxy</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Intra-Individual Variability (CV)</span>
              <span className="stat-value">
                {report.exGaussian.sampleSize >= 10 ? `${report.exGaussian.iivCvPct}%` : '—'}
              </span>
              <span className="stat-sub">
                {report.exGaussian.interpretation === 'elevated_tail_lapses'
                  ? 'Elevated variability'
                  : report.exGaussian.interpretation === 'moderate_variability'
                    ? 'Moderate variability'
                    : report.exGaussian.interpretation === 'steady'
                      ? 'Steady pacing'
                      : 'Gathering baseline'}
              </span>
            </div>
          </div>

          {/* SEL Clinical Dissociations (Interoception, Regulation & Theory of Mind) */}
          <div className="card">
            <h2 style={{ marginBottom: 'var(--space-2)' }}>Social-Emotional & Perspective Sub-Metrics</h2>
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.86rem', marginBottom: 'var(--space-3)' }}>
              {report.exGaussian.basisLabel}. SEL percentages reflect first-try accuracy before exploratory retry feedback.
            </p>
            <div className="stat-row">
              <div className="stat-card" style={{ background: 'var(--surface)' }}>
                <span className="stat-label">Interoception (Body Clues)</span>
                <span className="stat-value" style={{ fontSize: '1.2rem' }}>
                  {report.clinicalMetrics.selInteroceptionPct !== null
                    ? `${report.clinicalMetrics.selInteroceptionPct}%`
                    : '—'}
                </span>
                <span className="stat-sub">Body & Storm</span>
              </div>
              <div className="stat-card" style={{ background: 'var(--surface)' }}>
                <span className="stat-label">Regulation & Repair</span>
                <span className="stat-value" style={{ fontSize: '1.2rem' }}>
                  {report.clinicalMetrics.selRegulationPct !== null
                    ? `${report.clinicalMetrics.selRegulationPct}%`
                    : '—'}
                </span>
                <span className="stat-sub">Calm tools & CPS</span>
              </div>
              <div className="stat-card" style={{ background: 'var(--surface)' }}>
                <span className="stat-label">Perspective Taking (ToM)</span>
                <span className="stat-value" style={{ fontSize: '1.2rem' }}>
                  {report.clinicalMetrics.selTheoryOfMindPct !== null
                    ? `${report.clinicalMetrics.selTheoryOfMindPct}%`
                    : '—'}
                </span>
                <span className="stat-sub">
                  {report.clinicalMetrics.selHighestToMStage ?? 'Two Shoes'}
                </span>
              </div>
            </div>
          </div>

          {/* 8-Domain Reliability & SEM Table */}
          <div className="card">
            <h2 style={{ marginBottom: 'var(--space-3)' }}>Eight-Domain Reliability & Precision</h2>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Domain</th>
                    <th scope="col" className="num">Rating</th>
                    <th scope="col" className="num">vs Age</th>
                    <th scope="col" className="num">n</th>
                    <th scope="col">Confidence</th>
                    <th scope="col" className="num">Accuracy (±SEM)</th>
                    <th scope="col" className="num">Median RT</th>
                    <th scope="col" className="num">Rapid Guess</th>
                  </tr>
                </thead>
                <tbody>
                  {report.domains.map((d) => (
                    <tr key={d.domain}>
                      <th scope="row">{d.label}</th>
                      <td className="num">{d.rating}</td>
                      <td className="num">{d.deltaFromAge >= 0 ? `+${d.deltaFromAge}` : d.deltaFromAge}</td>
                      <td className="num">{d.trials}</td>
                      <td style={{ textTransform: 'capitalize', color: d.reliability === 'stable' ? 'var(--good)' : 'var(--ink-secondary)' }}>
                        {d.reliability}
                      </td>
                      <td className="num">{d.trials > 0 ? `${d.accuracyPct}% (±${d.semPct}%)` : '—'}</td>
                      <td className="num">{d.trials > 0 ? `${(d.medianRtMs / 1000).toFixed(1)}s` : '—'}</td>
                      <td className="num">{d.rapidGuessPct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Longitudinal Weekly Trend */}
          {report.weeklyTrend.length > 0 && (
            <div className="card">
              <h2 style={{ marginBottom: 'var(--space-3)' }}>Longitudinal Weekly Trajectory</h2>
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Week of</th>
                      <th scope="col" className="num">Trials</th>
                      <th scope="col" className="num">Accuracy</th>
                      <th scope="col" className="num">Rapid Guess</th>
                      <th scope="col" className="num">Median RT</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.weeklyTrend.map((w) => (
                      <tr key={w.weekKey}>
                        <th scope="row">{w.label}</th>
                        <td className="num">{w.trials}</td>
                        <td className="num">{w.accuracyPct}%</td>
                        <td className="num">{w.guessingPct}%</td>
                        <td className="num">{(w.medianRtMs / 1000).toFixed(1)}s</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Off-Screen Transfer Quests for Child's Current World */}
          {(() => {
            const w = resolveActiveWorld(profile.activeWorldId, profile.totalDeliberateSolves);
            return (
              <div className="card">
                <h2 style={{ marginBottom: 'var(--space-2)' }}>Off-Screen Transfer Quests · {w.name}</h2>
                <p style={{ color: 'var(--ink-secondary)', fontSize: '0.88rem', marginBottom: 'var(--space-3)' }}>
                  Research shows isolated screen puzzles produce near transfer; real-world growth comes from pairing them with playful off-screen strategy practice.
                </p>
                <div className="flag-list">
                  {w.offScreenQuests.map((q) => (
                    <div key={q.title} className="flag-card">
                      <div style={{ fontSize: '0.78rem', color: 'var(--accent)', fontWeight: 600 }}>{q.skill}</div>
                      <h3>{q.title}</h3>
                      <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>{q.prompt}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </section>
      )}

      {/* TAB 5: ALL PASSCODES ON THIS DEVICE */}
      {tab === 'passcodes' && (
        <section
          id="panel-passcodes"
          role="tabpanel"
          aria-labelledby="tab-passcodes"
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}
        >
          <div className="card-raised">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
              <div>
                <h2>All players on this device ({family.profiles.length})</h2>
                <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', marginTop: 4 }}>
                  Every user and picture passcode created on this machine. Tap the pictures backwards (or use the number) for Parent Mode.
                </p>
              </div>
              <button type="button" className="btn-soft" onClick={onAddProfile}>
                <UiIcon name="plus" size={16} />
                <span>Add player</span>
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {family.profiles.map((p) => {
                const code = encodePasscodeNumber(p.pictureSequence);
                const isSelected = p.id === profile.id;
                const labels = p.pictureSequence.map((picId) => getPasscodeItemLabel(picId));
                return (
                  <div
                    key={p.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 'var(--space-3)',
                      padding: 'var(--space-3) var(--space-4)',
                      borderRadius: 'var(--radius-tile)',
                      background: isSelected ? 'var(--accent-tint)' : 'var(--surface-subtle)',
                      border: `1.5px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                      <AvatarCharacter
                        id={p.avatarId}
                        jacketId={p.jacketId}
                        theme={p.settings.theme}
                        size={52}
                      />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '1.02rem' }}>
                          {p.name}{' '}
                          <span style={{ fontWeight: 400, color: 'var(--ink-muted)' }}>· Age {p.age}</span>
                        </div>
                        <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                          {p.pictureSequence.map((picId, idx) => (
                            <div
                              key={idx}
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: 2,
                                padding: '4px 6px',
                                borderRadius: 8,
                                background: 'var(--surface-raised)',
                                border: '1px solid var(--border)',
                              }}
                            >
                              <PasscodeTileArt id={picId} theme={p.settings.theme} size={34} />
                              <span style={{ fontSize: '0.72rem', color: 'var(--ink-secondary)' }}>
                                {labels[idx]}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                      {code && (
                        <>
                          <code className="passcode-number-chip tabular">{code}</code>
                          <button
                            type="button"
                            className="btn-quiet"
                            onClick={() => {
                              void navigator.clipboard?.writeText(code);
                              soundEngine.playTap();
                              showNote(`Copied ${p.name}'s passcode number ${code}`, 'good');
                            }}
                          >
                            <UiIcon name="copy" size={16} />
                            <span>Copy</span>
                          </button>
                        </>
                      )}
                      {!isSelected && (
                        <button
                          type="button"
                          className="btn-soft"
                          onClick={() => {
                            soundEngine.playTap();
                            setSelectedId(p.id);
                          }}
                        >
                          Select
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* TAB 6: SETTINGS & PROFILES */}
      {tab === 'settings' && (
        <section
          id="panel-settings"
          role="tabpanel"
          aria-labelledby="tab-settings"
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}
        >
          <div className="card-raised">
            <h2 style={{ marginBottom: 'var(--space-2)' }}>Sensory Presets</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
              <button
                type="button"
                className="btn-soft"
                onClick={() =>
                  patchSettings(
                    { theme: 'montessori', reducedMotion: true, soundEnabled: false, sunsetMinutes: 15 },
                    'Applied Sensory-Calm preset'
                  )
                }
              >
                Sensory-Calm
              </button>
              <button
                type="button"
                className="btn-soft"
                onClick={() =>
                  patchSettings(
                    { voiceNarration: true, soundEnabled: true, tapToPlaceMode: true },
                    'Applied Audio-First / Dyslexia preset'
                  )
                }
              >
                Audio-First / Dyslexia
              </button>
              <button
                type="button"
                className="btn-soft"
                onClick={() =>
                  patchSettings(
                    { sunsetMinutes: 10, domainFocus: 'support_attention', soundEnabled: true },
                    'Applied ADHD Pacing preset'
                  )
                }
              >
                ADHD Pacing (10m)
              </button>
              <button
                type="button"
                className="btn-soft"
                onClick={() =>
                  patchSettings(
                    { tapToPlaceMode: true, reducedMotion: true },
                    'Applied Motor-Friendly preset'
                  )
                }
              >
                Motor-Friendly
              </button>
            </div>
          </div>

          <div className="card-raised">
            <h2 style={{ marginBottom: 'var(--space-2)' }}>Theme</h2>
            <div className="setting-row">
              <span>Visual style</span>
              <div className="segmented" role="group" aria-label="Visual theme">
                {(
                  [
                    ['montessori', 'Montessori'],
                    ['bauhaus', 'Bauhaus'],
                    ['kawaii70s', '70s Math Book'],
                  ] as [ThemeId, string][]
                ).map(([tId, label]) => (
                  <button
                    key={tId}
                    type="button"
                    aria-pressed={profile.settings.theme === tId}
                    onClick={() => patchSettings({ theme: tId }, `Theme set to ${label}`)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="setting-row">
              <label htmlFor="allow-child-theme">Child can switch theme</label>
              <input
                id="allow-child-theme"
                type="checkbox"
                checked={profile.settings.allowChildThemeSwitch}
                onChange={(e) => patchSettings({ allowChildThemeSwitch: e.target.checked })}
              />
            </div>
          </div>

          <div className="card-raised">
            <h2 style={{ marginBottom: 'var(--space-2)' }}>Accessibility</h2>
            <div className="setting-row">
              <label htmlFor="sound-toggle">Tactile sound effects</label>
              <input
                id="sound-toggle"
                type="checkbox"
                checked={profile.settings.soundEnabled}
                onChange={(e) => patchSettings({ soundEnabled: e.target.checked })}
              />
            </div>
            <div className="setting-row">
              <label htmlFor="voice-toggle">Calm voice cues</label>
              <input
                id="voice-toggle"
                type="checkbox"
                checked={profile.settings.voiceNarration}
                onChange={(e) => patchSettings({ voiceNarration: e.target.checked })}
              />
            </div>
            <div className="setting-row">
              <label htmlFor="tap-place-toggle">Tap-to-place mode</label>
              <input
                id="tap-place-toggle"
                type="checkbox"
                checked={profile.settings.tapToPlaceMode}
                onChange={(e) => patchSettings({ tapToPlaceMode: e.target.checked })}
              />
            </div>
            <div className="setting-row">
              <label htmlFor="shuffle-lock-toggle">Shuffle picture lock grid</label>
              <input
                id="shuffle-lock-toggle"
                type="checkbox"
                checked={profile.settings.shufflePasswordGrid}
                onChange={(e) => patchSettings({ shufflePasswordGrid: e.target.checked })}
              />
            </div>
            <div className="setting-row">
              <label htmlFor="reduced-motion-toggle">Reduce motion</label>
              <input
                id="reduced-motion-toggle"
                type="checkbox"
                checked={profile.settings.reducedMotion}
                onChange={(e) => patchSettings({ reducedMotion: e.target.checked })}
              />
            </div>
          </div>

          <div className="card-raised">
            <h2 style={{ marginBottom: 'var(--space-2)' }}>Pacing</h2>
            <div className="setting-row">
              <label htmlFor="focus-select">Flow set focus</label>
              <select
                id="focus-select"
                value={profile.settings.domainFocus}
                onChange={(e) =>
                  patchSettings({ domainFocus: e.target.value as DomainFocusMode })
                }
              >
                <option value="balanced">Balanced</option>
                <option value="stretch_strengths">Stretch strengths</option>
                <option value="support_working_memory">Support working memory</option>
                <option value="support_flexibility">Support cognitive flexibility</option>
                <option value="support_attention">Support impulse & attention</option>
              </select>
            </div>
            <div className="setting-row">
              <label htmlFor="sunset-select">Wind-down timer</label>
              <select
                id="sunset-select"
                value={profile.settings.sunsetMinutes}
                onChange={(e) => patchSettings({ sunsetMinutes: Number(e.target.value) })}
              >
                <option value={0}>Off</option>
                <option value={10}>10 minutes</option>
                <option value={15}>15 minutes</option>
                <option value={20}>20 minutes</option>
                <option value={30}>30 minutes</option>
              </select>
            </div>
          </div>

          <div className="card-raised">
            <h2 style={{ marginBottom: 'var(--space-2)' }}>Cloud Sync</h2>
            {!family.syncCode ? (
              <div className="setting-row">
                <span>Sync across devices</span>
                <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={syncBusy}
                    onClick={() =>
                      setGateAction({
                        purpose: 'Confirm grown-up access to turn on Cloud Sync and create a Family Sync Code.',
                        run: () => void handleEnableCloudSync(),
                      })
                    }
                  >
                    <UiIcon name="cloud" size={16} />
                    <span>{syncBusy ? 'Turning on…' : 'Turn on'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-soft"
                    disabled={syncBusy}
                    onClick={() =>
                      setGateAction({
                        purpose: 'Confirm grown-up access to link an existing Family Sync Code.',
                        run: () => setJoinSyncOpen(true),
                      })
                    }
                  >
                    <UiIcon name="key" size={16} />
                    <span>Join with code</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="setting-row">
                  <span>Sync code</span>
                  <CopySyncCodeControl syncCode={family.syncCode} />
                </div>
                <div className="setting-row">
                  <span>Status</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                    <span className="tabular" style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                      {syncStatusLabel}
                    </span>
                    <button
                      type="button"
                      className="btn-soft"
                      disabled={syncBusy}
                      onClick={() => void handleManualSync()}
                    >
                      <UiIcon name="refresh" size={16} />
                      <span>Sync now</span>
                    </button>
                  </div>
                </div>
                <div className="setting-row">
                  <span>Device link</span>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn-quiet"
                      disabled={syncBusy}
                      onClick={() =>
                        setGateAction({
                          purpose: 'Confirm grown-up access to stop syncing on this device. Cloud copy is kept.',
                          run: () => {
                            onUnlinkCloud();
                            showNote('Unlinked this device from Cloud Sync.', 'good');
                          },
                        })
                      }
                    >
                      Unlink device
                    </button>
                    <button
                      type="button"
                      className="btn-danger"
                      disabled={syncBusy}
                      onClick={() =>
                        setGateAction({
                          purpose: 'Confirm grown-up access to permanently delete your cloud copy from Cloudflare.',
                          run: () => void handleDeleteCloudCopy(),
                        })
                      }
                    >
                      <UiIcon name="trash" size={16} />
                      <span>Delete cloud copy</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="card-raised">
            <h2 style={{ marginBottom: 'var(--space-3)' }}>Profiles & Security</h2>
            <div className="setting-row">
              <span>{profile.name}'s picture key (forward)</span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {profile.pictureSequence.map((id, i) => (
                  <PasscodeTileArt key={i} id={id} theme={profile.settings.theme} size={42} />
                ))}
              </div>
            </div>
            <div className="setting-row">
              <span>Parent Mode key (reverse)</span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {[...profile.pictureSequence].reverse().map((id, i) => (
                  <PasscodeTileArt key={i} id={id} theme={profile.settings.theme} size={42} />
                ))}
              </div>
            </div>
            {encodePasscodeNumber(profile.pictureSequence) && (
              <div className="setting-row">
                <span>Passcode number</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <code className="passcode-number-chip tabular">
                    {encodePasscodeNumber(profile.pictureSequence)}
                  </code>
                  <button
                    type="button"
                    className="btn-quiet"
                    onClick={() => {
                      const num = encodePasscodeNumber(profile.pictureSequence);
                      if (num) {
                        void navigator.clipboard?.writeText(num);
                        soundEngine.playTap();
                        showNote(`Copied passcode number ${num}`, 'good');
                      }
                    }}
                  >
                    <UiIcon name="copy" size={16} />
                    <span>Copy</span>
                  </button>
                </div>
              </div>
            )}
            <div className="setting-row">
              <span>Parent PIN lock</span>
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                {profile.settings.parentPinHash ? (
                  <>
                    <button
                      type="button"
                      className="btn-soft"
                      onClick={() => {
                        setNewPin('');
                        setPinDialogOpen(true);
                      }}
                    >
                      <UiIcon name="key" size={16} />
                      <span>Change PIN</span>
                    </button>
                    <button
                      type="button"
                      className="btn-quiet"
                      onClick={() =>
                        setGateAction({
                          purpose: 'Confirm grown-up access to remove the Parent PIN.',
                          run: () => patchSettings({ parentPinHash: undefined }, 'Parent PIN removed'),
                        })
                      }
                    >
                      Remove PIN
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn-soft"
                    onClick={() => {
                      setNewPin('');
                      setPinDialogOpen(true);
                    }}
                  >
                    <UiIcon name="key" size={16} />
                    <span>Set 4-digit PIN</span>
                  </button>
                )}
              </div>
            </div>
            <div className="setting-row">
              <span>Manage profiles</span>
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                <button type="button" className="btn-soft" onClick={() => setEditOpen(true)}>
                  <UiIcon name="edit" size={16} />
                  <span>Edit profile</span>
                </button>
                <button type="button" className="btn-soft" onClick={onAddProfile}>
                  <UiIcon name="plus" size={16} />
                  <span>Add player</span>
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() =>
                    setGateAction({
                      purpose: `Confirm grown-up access to remove ${profile.name}'s profile from this device.`,
                      run: () => onDeleteProfile(profile.id),
                    })
                  }
                >
                  <UiIcon name="trash" size={16} />
                  <span>Remove profile</span>
                </button>
              </div>
            </div>
            <div className="setting-row">
              <span>Backup & restore</span>
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() =>
                    setGateAction({
                      purpose: 'Confirm grown-up access to export family backup JSON.',
                      run: downloadBackupJson,
                    })
                  }
                >
                  <UiIcon name="download" size={16} />
                  <span>Export backup</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setGateAction({
                      purpose: 'Confirm grown-up access to restore a saved family backup JSON.',
                      run: () => importInputRef.current?.click(),
                    })
                  }
                >
                  <UiIcon name="upload" size={16} />
                  <span>Import backup</span>
                </button>
              </div>
            </div>
            <div className="setting-row">
              <span>About</span>
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-quiet"
                  onClick={() =>
                    setGateAction({
                      purpose: 'Confirm grown-up access to open Privacy Policy.',
                      run: () => window.open('/privacy/', '_blank', 'noopener,noreferrer'),
                    })
                  }
                >
                  Privacy
                </button>
                <button
                  type="button"
                  className="btn-quiet"
                  onClick={() =>
                    setGateAction({
                      purpose: 'Confirm grown-up access to open Parent Support.',
                      run: () => window.open('/support/', '_blank', 'noopener,noreferrer'),
                    })
                  }
                >
                  Support
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <EditProfileModal
        open={editOpen}
        profile={profile}
        allProfiles={family.profiles}
        familySalt={family.id}
        theme={profile.settings.theme}
        onClose={() => setEditOpen(false)}
        onSave={async (updates) => {
          const updatedProfile = updateChildProfileDetails(profile, updates, family.id);
          if (updates.pictureSequence) {
            const candidateFamily: FamilySpace = {
              ...family,
              profiles: family.profiles.map((p) => (p.id === profile.id ? updatedProfile : p)),
              updatedAt: Date.now(),
            };
            const res = await registerPasscodeInCloud(
              candidateFamily,
              profile.id,
              updates.pictureSequence
            );
            if (res.ok) {
              onLinkCloudFamily(res.family);
              showNote(`Updated ${updates.name}'s picture key across devices`, 'good');
              return { ok: true };
            }
            if (res.taken) {
              return { ok: false, error: res.error };
            }
            // Offline fallback: update locally
          }
          onUpdateProfile(profile.id, () => updatedProfile);
          showNote(`Updated ${updates.name}'s profile`, 'good');
          return { ok: true };
        }}
      />

      <ModalDialog
        open={pinDialogOpen}
        title="Set 4-digit Parent PIN"
        onClose={() => setPinDialogOpen(false)}
      >
        <p style={{ color: 'var(--ink-secondary)' }}>
          Adds a second check when entering Parent Mode by reversing {profile.name}'s picture key.
        </p>
        <form
          className="field-group"
          style={{ gap: 'var(--space-3)' }}
          onSubmit={(e) => {
            e.preventDefault();
            if (newPin.length !== 4) return;
            patchSettings(
              { parentPinHash: hashParentPin(newPin, family.id) },
              'Parent PIN saved'
            );
            setPinDialogOpen(false);
            setNewPin('');
          }}
        >
          <label htmlFor="new-parent-pin" style={{ fontWeight: 500 }}>
            4-digit PIN
          </label>
          <input
            id="new-parent-pin"
            type="password"
            autoComplete="new-password"
            inputMode="numeric"
            pattern="[0-9]{4}"
            maxLength={4}
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="••••"
            data-autofocus=""
            required
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
            <button type="button" className="btn-quiet" onClick={() => setPinDialogOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={newPin.length !== 4}>
              Save PIN
            </button>
          </div>
        </form>
      </ModalDialog>

      <JoinFamilyModal
        open={joinSyncOpen}
        localFamily={family}
        onJoined={(merged) => {
          setJoinSyncOpen(false);
          onLinkCloudFamily(merged);
          if (merged.profiles[0] && !merged.profiles.some((p) => p.id === selectedId)) {
            setSelectedId(merged.profiles[0].id);
          }
          showNote(`Linked family (${merged.profiles.length} player${merged.profiles.length === 1 ? '' : 's'}).`, 'good');
        }}
        onClose={() => setJoinSyncOpen(false)}
      />

      <LegalComplianceModal open={legalOpen} onClose={() => setLegalOpen(false)} />

      <ParentalGate
        open={gateAction !== null}
        purpose={gateAction?.purpose ?? ''}
        onCancel={() => setGateAction(null)}
        onPass={() => {
          const fn = gateAction?.run;
          setGateAction(null);
          fn?.();
        }}
      />
    </div>
  );
}
