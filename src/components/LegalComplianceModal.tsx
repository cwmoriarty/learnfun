import { ModalDialog } from './ModalDialog';

interface LegalComplianceModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Plain-language COPPA, GDPR-K, and Apple Kids Category Privacy & Parental Rights notice.
 * Canonical public URLs are also served at /privacy and /terms by the Cloudflare Worker.
 */
export function LegalComplianceModal({ open, onClose }: LegalComplianceModalProps) {
  return (
    <ModalDialog
      open={open}
      title="Privacy, COPPA & Parental Rights"
      onClose={onClose}
      footer={
        <button type="button" className="btn-primary" onClick={onClose}>
          Close
        </button>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', fontSize: '0.94rem' }}>
        <section>
          <h3 style={{ marginBottom: 4 }}>Built for Children Under 13 (COPPA & GDPR-K)</h3>
          <p style={{ color: 'var(--ink-secondary)' }}>
            learnfun contains zero advertisements, zero behavioral tracking, zero third-party ad or analytics SDKs,
            and zero social feeds. Children never enter an email address, phone number, last name, or location.
          </p>
        </section>

        <section>
          <h3 style={{ marginBottom: 4 }}>What Data Is Stored</h3>
          <ul style={{ margin: '4px 0 0 18px', color: 'var(--ink-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <li>
              <strong>On-device first:</strong> Nickname, age (4–10), avatar/jacket, picture passcode, puzzle trials,
              marbles, and shelf toys are stored locally in IndexedDB and localStorage.
            </li>
            <li>
              <strong>Optional Family Cloud Sync:</strong> When a parent enables sync or creates a cross-device
              passcode, gameplay progress syncs to Cloudflare D1 under a random 16-character family sync key.
            </li>
            <li>
              <strong>Voice sampler privacy (SK-1 mode):</strong> Short voice clips recorded in Music Loom stay
              strictly in temporary device RAM and are never saved to disk or uploaded to any server.
            </li>
            <li>
              <strong>Zero-PII crash diagnostics:</strong> Anonymized error fingerprints (error type and route only,
              never child names or codes) help keep the app reliable.
            </li>
          </ul>
        </section>

        <section>
          <h3 style={{ marginBottom: 4 }}>Parental Controls & Right to Delete</h3>
          <p style={{ color: 'var(--ink-secondary)' }}>
            Parents can review all data, export a complete JSON backup, unlink devices, or permanently delete their
            family’s cloud records (including profiles, trial history, and passcode registry entries) at any time from{' '}
            <strong>Parent Mode → Settings</strong>. All external links and destructive actions sit behind a grown-up
            Parental Gate.
          </p>
        </section>

        <section>
          <h3 style={{ marginBottom: 4 }}>Educational & Non-Diagnostic Notice</h3>
          <p style={{ color: 'var(--ink-secondary)' }}>
            learnfun’s domain indices, 2e asynchronous profile notes, and clinical metrics are educational observation
            tools designed to support parent awareness and clinician conversations. They are not a medical,
            psychological, or educational diagnosis.
          </p>
        </section>

        <p style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
          Permanent web links:{' '}
          <a href="/privacy" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>
            learnfun.cwmoriarty.com/privacy
          </a>{' '}
          ·{' '}
          <a href="/terms" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>
            learnfun.cwmoriarty.com/terms
          </a>
        </p>
      </div>
    </ModalDialog>
  );
}
