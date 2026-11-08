import { Info, MapPin, ScanLine } from 'lucide-react';
import { Button, Text, TextArea } from '@portfolio/ui';
import type { FormEvent, RefObject } from 'react';
import { sampleFindings } from '../../../data/sampleFindings';
import type { Finding, SanitisationMode, WorkflowState } from '../types';

export function FindingMark({
  id,
  finding,
  mode,
  selected,
  onSelect,
}: {
  id: string;
  finding: Finding | undefined;
  mode: SanitisationMode;
  selected: boolean;
  onSelect: () => void;
}) {
  if (!finding) return <span>{sampleFindings.find((item) => item.id === id)?.value}</span>;
  const applied = finding.status === 'selected';
  const redacted = applied && mode === 'redaction';
  const anonymised = applied && mode === 'anonymisation';
  const excluded = finding.status === 'excluded';
  const visibleValue = redacted
    ? '[REDACTED]'
    : anonymised
      ? finding.anonymisationValue
      : finding.value;
  const accessibleName = redacted
    ? `Select redacted ${finding.type}`
    : `Review ${finding.type}: ${visibleValue}`;

  return (
    <button
      type="button"
      className={`mark${selected ? ' selected' : ''}${applied ? ' applied' : ''}${redacted ? ' redacted' : ''}${excluded ? ' excluded' : ''}`}
      aria-label={accessibleName}
      aria-pressed={selected}
      onClick={onSelect}
    >
      {visibleValue}
    </button>
  );
}

export function SamplePaper({
  state,
  onFindingSelect,
}: {
  state: WorkflowState;
  onFindingSelect: (id: string) => void;
}) {
  const getFinding = (id: string) => state.findings.find((finding) => finding.id === id);
  const mark = (id: string) => (
    <FindingMark
      id={id}
      finding={getFinding(id)}
      mode={state.mode}
      selected={getFinding(id)?.id === state.selected}
      onSelect={() => onFindingSelect(id)}
    />
  );

  return (
    <article
      className="paper"
      style={{ zoom: state.zoom / 100 }}
      aria-label="Interactive sample PDF page"
    >
      <div className="paper-header">
        <div className="paper-logo">
          northbrook<span>.</span>
          <small>ADVISORY &amp; PARTNERS</small>
        </div>
        <span className="paper-confidential">Sample · Confidential</span>
      </div>
      <h2>Client engagement letter</h2>
      <div className="paper-subtitle">PRIVATE &amp; CONFIDENTIAL · 06 NOVEMBER 2026</div>
      <h3>01 / An introduction</h3>
      <p>
        Thank you for choosing Northbrook Advisory. This letter outlines our proposed engagement and
        records the client information supplied for our initial consultation.
      </p>
      <h3>02 / Client details</h3>
      <table aria-label="Sample client details">
        <tbody>
          <tr>
            <td>Full name</td>
            <td>{mark('name')}</td>
          </tr>
          <tr>
            <td>Email address</td>
            <td>{mark('email')}</td>
          </tr>
          <tr>
            <td>Telephone</td>
            <td>{mark('phone')}</td>
          </tr>
          <tr>
            <td>Postal address</td>
            <td>{mark('address')}</td>
          </tr>
          <tr>
            <td>Client reference</td>
            <td>{mark('reference')}</td>
          </tr>
          <tr>
            <td>Date of birth</td>
            <td>{mark('birth')}</td>
          </tr>
        </tbody>
      </table>
      <h3>03 / Scope of engagement</h3>
      <p>
        We will prepare an independent assessment and provide recommendations based on the
        information made available to us. All working materials will be treated as confidential.
      </p>
      <p>
        Please review the details above before this document is shared with anyone outside the
        engagement team.
      </p>
      <div className="paper-footer">
        <span>NORTHBROOK ADVISORY · FICTIONAL SAMPLE DOCUMENT</span>
        <span>01</span>
      </div>
    </article>
  );
}

export function FindingEditor({
  state,
  finding,
  fieldError,
  onDraftChange,
  replacementRef,
  onToggleSelection,
  onExclude,
}: {
  state: WorkflowState;
  finding: Finding | undefined;
  fieldError: string;
  replacementRef: RefObject<HTMLTextAreaElement | null>;
  onDraftChange: (value: string) => void;
  onToggleSelection: (event: FormEvent<HTMLFormElement>) => void;
  onExclude: () => void;
}) {
  if (!finding) {
    return (
      <>
        <div className="panel-heading">
          <h2>Finding details</h2>
          <ScanLine aria-hidden="true" />
        </div>
        <div className="empty-state">
          <ScanLine aria-hidden="true" />
          <strong>Nothing selected.</strong>
          Select a finding to review its value and location.
        </div>
      </>
    );
  }
  const position = state.findings.indexOf(finding) + 1;
  const fieldLabel = state.mode === 'redaction' ? 'Redaction value' : 'Anonymisation value';

  return (
    <>
      <div className="panel-heading">
        <h2>Finding details</h2>
        <span className="count">
          {position} of {state.findings.length}
        </span>
      </div>
      <form className="editor-body" onSubmit={onToggleSelection}>
        <div className="editor-category">
          <span className="category-dot" />
          {finding.type}
        </div>
        <div className="field">
          <span className="field-label">Selection</span>
          <div className="editor-status-actions">
            <Button
              type="submit"
              variant={finding.status === 'selected' ? 'primary' : 'secondary'}
              className="btn"
              aria-describedby="selection-hint"
              aria-pressed={finding.status === 'selected'}
              disabled={state.busy}
            >
              {finding.status === 'selected' ? 'Selected' : 'Unselected'}
            </Button>
            <Button
              type="button"
              variant={finding.status === 'excluded' ? 'primary' : 'secondary'}
              className="btn"
              data-action="exclude-finding"
              onClick={onExclude}
              aria-describedby="selection-hint"
              aria-pressed={finding.status === 'excluded'}
              disabled={state.busy}
            >
              {finding.status === 'excluded' ? 'Excluded' : 'Exclude'}
            </Button>
          </div>
          <p className="field-hint" id="selection-hint">
            Save edits and toggle Selected or Unselected. Selected applies the saved value in the
            interactive sample preview; Unselected shows the original. Excluded keeps the original
            in the plan.
          </p>
        </div>
        <div className="field">
          <span className="field-label">Original value</span>
          <div className="original-value">{finding.value}</div>
        </div>
        <div className="field">
          <Text as="label" htmlFor="replacement">
            {fieldLabel}
          </Text>
          <TextArea
            ref={replacementRef}
            id="replacement"
            value={finding.draft}
            maxLength={120}
            aria-describedby={
              fieldError ? 'replacement-hint replacement-error' : 'replacement-hint'
            }
            aria-invalid={Boolean(fieldError)}
            disabled={state.busy}
            onChange={(event) => onDraftChange(event.target.value)}
          />
          {fieldError && (
            <p className="field-validation" id="replacement-error">
              {fieldError}
            </p>
          )}
          <p className="field-hint" id="replacement-hint">
            Saved as the {state.mode === 'redaction' ? 'redaction' : 'anonymisation'} value.
            Selecting this finding {state.mode === 'redaction' ? 'masks' : 'replaces'} it in the
            interactive sample preview. The updated PDF download applies it to the built-in sample
            only.
          </p>
        </div>
        <div className="field">
          <span className="field-label">Location in document</span>
          <div className="location">
            <MapPin aria-hidden="true" />
            <span>
              Page 1
              <small>
                {finding.line}
                {state.sample ? '' : ' · sample location'}
              </small>
            </span>
          </div>
          <div className="confidence-row">
            <span>Sample detection confidence</span>
            <strong>{finding.confidence}%</strong>
          </div>
          <div className="confidence-track">
            <span style={{ width: `${finding.confidence}%` }} />
          </div>
        </div>
      </form>
      <div className="editor-note">
        <Info aria-hidden="true" />
        <span>
          Selected findings apply their saved value in the interactive sample preview. Unselected
          and excluded findings show the original. The original file stays unchanged; updated-PDF
          export is for the built-in sample only.
        </span>
      </div>
    </>
  );
}
