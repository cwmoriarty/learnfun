import { useMemo, useState } from 'react';
import type {
  ChildProfile,
  ChildSettings,
  DomainFocusMode,
  FamilySpace,
  ThemeId,
} from '../types/models';
import {
  analyzeChildProfile,
  formatClinicianSummaryText,
} from '../engine/psychometrics';
import { exportFamilyJson } from '../engine/storage';
import { GAME_BY_ID, GAMES } from '../games/registry';
import { PictureArt, UiIcon } from './Icons';
import { ParentalGate } from './ParentalGate';
import { soundEngine } from '../engine/audio';

type ParentTab = 'overview' | 'flags' | 'guessing' | 'next' | 'settings';

interface ParentDashboardProps {
  family: FamilySpace;
  initialProfileId: string;
  onUpdateProfile: (profileId: string, updater: (p: ChildProfile) => ChildProfile) => void;
  onDeleteProfile: (profileId: string) => void;
  onAddProfile: () => void;
  onExit: () => void;
}

export function ParentDashboard({
  family,
  initialProfileId,
  onUpdateProfile,
  onDeleteProfile,
  onAddProfile,
  onExit,
}: ParentDashboardProps) {
  const [selectedId, setSelectedId] = useState(initialProfileId);
  const [tab, setTab] = useState<ParentTab>('overview');
  const [gateAction, setGateAction] = useState<{
    purpose: string;
    run: () => void;
  } | null>(null);
  const [appliedNote, setAppliedNote] = useState('');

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
    if (note) {
      setAppliedNote(note);
      window.setTimeout(() => setAppliedNote(''), 2600);
    }
  };

  const downloadSummary = () => {
    const text = formatClinicianSummaryText(profile, report);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learnfun-summary-${profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadBackupJson = () => {
    const json = exportFamilyJson(family);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learnfun-family-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const recentTrials = family.trials
    .filter((t) => t.profileId === profile.id)
    .slice(-15)
    .reverse();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
      {/* Header + Profile Switcher */}
      <div className="stage-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <PictureArt id={profile.avatarId} theme={profile.settings.theme} size={46} />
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
          <button type="button" className="btn-soft" onClick={onAddProfile}>
            <UiIcon name="plus" />
            <span>Add child</span>
          </button>
        </div>
      </div>

      {appliedNote && (
        <div className="feedback-banner good" role="status">
          <UiIcon name="check" size={16} />
          <span>{appliedNote}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="parent-tabs no-print" role="tablist" aria-label="Parent dashboard sections">
        {(
          [
            ['overview', 'Overview'],
            ['flags', `2e Flags (${report.flags.length})`],
            ['guessing', 'Guessing & Pacing'],
            ['next', 'Next Steps'],
            ['settings', 'Settings'],
          ] as [ParentTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
          <div className="stat-row">
            <div className="stat-card">
              <span className="stat-label">Deliberate accuracy</span>
              <span className="stat-value">{report.totalTrials > 0 ? `${report.deliberateAccuracyPct}%` : '—'}</span>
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
              <span className="stat-sub">Age-{profile.age} baseline: {report.expectedForAge}</span>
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
            {/* Domain Bar Chart vs Age Reference */}
            <div className="card-raised">
              <div className="section-heading">
                <h2>Domain Profile</h2>
                <span className="section-meta">Dashed line = age-{profile.age} reference ({report.expectedForAge})</span>
              </div>
              <figure style={{ margin: 0 }}>
                <svg
                  width="100%"
                  viewBox="0 0 540 270"
                  role="img"
                  aria-label="Horizontal bar chart comparing seven cognitive domain scores against age baseline"
                >
                  {/* Reference grid */}
                  {[25, 50, 75, 100].map((v) => {
                    const x = 160 + (v / 100) * 340;
                    return (
                      <g key={v}>
                        <line x1={x} y1="12" x2={x} y2="245" stroke="var(--border)" strokeWidth="1" />
                        <text x={x} y="262" textAnchor="middle" fontSize="11" fill="var(--ink-muted)" className="mono">
                          {v}
                        </text>
                      </g>
                    );
                  })}

                  {/* Age baseline dashed marker */}
                  <line
                    x1={160 + (report.expectedForAge / 100) * 340}
                    y1="8"
                    x2={160 + (report.expectedForAge / 100) * 340}
                    y2="248"
                    stroke="var(--ink-secondary)"
                    strokeWidth="1.6"
                    strokeDasharray="4 4"
                  />

                  {report.domains.map((d, i) => {
                    const y = 20 + i * 32;
                    const barW = Math.max(6, (d.rating / 100) * 340);
                    const isAbove = d.deltaFromAge >= 10;
                    const isBelow = d.deltaFromAge <= -10;
                    return (
                      <g key={d.domain}>
                        <text x="150" y={y + 15} textAnchor="end" fontSize="12.5" fill="var(--ink)">
                          {d.label}
                        </text>
                        <rect
                          x="160"
                          y={y + 3}
                          width={barW}
                          height="16"
                          rx="4"
                          fill={
                            isAbove
                              ? 'var(--accent)'
                              : isBelow
                                ? 'var(--warn)'
                                : 'var(--piece-blue)'
                          }
                        />
                        <text
                          x={166 + barW}
                          y={y + 15}
                          fontSize="12"
                          fill="var(--ink-secondary)"
                          className="mono"
                        >
                          {d.rating}
                        </text>
                      </g>
                    );
                  })}
                </svg>
                <figcaption className="visually-hidden">
                  Seven cognitive domains compared against age {profile.age} baseline {report.expectedForAge}.
                </figcaption>
              </figure>
            </div>

            {/* Accessible Semantic Data Table */}
            <div className="card">
              <h2 style={{ marginBottom: 'var(--space-3)' }}>Domain Details</h2>
              <table className="data-table">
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
                      <td>{d.label}</td>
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
      )}

      {/* TAB 2: 2E PROFILE & FLAGS */}
      {tab === 'flags' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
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
        </div>
      )}

      {/* TAB 3: GUESSING & PACING */}
      {tab === 'guessing' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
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

          <div className="dashboard-split">
            <div className="card-raised">
              <h2 style={{ marginBottom: 'var(--space-3)' }}>Session Fatigue Curve</h2>
              <table className="data-table">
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
                      <td>{b.label}</td>
                      <td className="num">{b.trials}</td>
                      <td className="num">{b.trials > 0 ? `${b.accuracyPct}%` : '—'}</td>
                      <td className="num">{b.trials > 0 ? `${b.rapidGuessPct}%` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card">
              <h2 style={{ marginBottom: 'var(--space-3)' }}>Recent Trials</h2>
              {recentTrials.length === 0 ? (
                <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
                  No puzzles completed yet.
                </p>
              ) : (
                <table className="data-table">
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
                        <td>{GAME_BY_ID[t.gameId]?.title ?? t.gameId}</td>
                        <td>{t.guessClass.replace('_', ' ')}</td>
                        <td className="num">{(t.rtMs / 1000).toFixed(1)}s</td>
                        <td className="num">{t.correct ? 'Solved' : 'Missed'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: NEXT STEPS & SPECIALIST SUMMARY */}
      {tab === 'next' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }} className="no-print">
            <button type="button" className="btn-primary" onClick={() => window.print()}>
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
            <h2 style={{ marginBottom: 'var(--space-3)' }}>Games</h2>
            <table className="data-table">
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
                    <td>{g.title}</td>
                    <td style={{ color: 'var(--ink-secondary)' }}>{g.classicOrigin}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: SETTINGS & PROFILES */}
      {tab === 'settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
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
            <h2 style={{ marginBottom: 'var(--space-3)' }}>Picture Key & Profiles</h2>
            <div className="setting-row">
              <span>{profile.name}'s picture key (forward)</span>
              <div style={{ display: 'flex', gap: 6 }}>
                {profile.pictureSequence.map((id, i) => (
                  <PictureArt key={i} id={id} theme={profile.settings.theme} size={32} />
                ))}
              </div>
            </div>
            <div className="setting-row">
              <span>Parent Mode key (reverse)</span>
              <div style={{ display: 'flex', gap: 6 }}>
                {[...profile.pictureSequence].reverse().map((id, i) => (
                  <PictureArt key={i} id={id} theme={profile.settings.theme} size={32} />
                ))}
              </div>
            </div>
            <div className="setting-row">
              <span>Manage family data</span>
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                <button type="button" className="btn-soft" onClick={onAddProfile}>
                  <UiIcon name="plus" />
                  <span>Add player</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setGateAction({
                      purpose: 'Confirm grown-up access to export family data backup.',
                      run: downloadBackupJson,
                    })
                  }
                >
                  <UiIcon name="download" />
                  <span>Export backup</span>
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
                  <UiIcon name="trash" />
                  <span>Remove profile</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
