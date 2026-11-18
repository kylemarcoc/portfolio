import { Info, MapPin, ScanLine } from 'lucide-react';
import { Button, Text, TextArea } from '@portfolio/ui';
import type { FormEvent, RefObject } from 'react';
import type { Finding, SanitisationMode } from '../types';

export function FindingEditor({
  mode,
  totalCount,
  findingPosition,
  busy,
  finding,
  fieldError,
  replacementRef,
  selectButtonRef,
  excludeButtonRef,
  onDraftChange,
  onSaveDraft,
  onToggleSelection,
  onExclude,
}: {
  mode: SanitisationMode;
  totalCount: number;
  findingPosition: number;
  busy: boolean;
  finding: Finding | undefined;
  fieldError: string;
  replacementRef: RefObject<HTMLTextAreaElement | null>;
  selectButtonRef: RefObject<HTMLButtonElement | null>;
  excludeButtonRef: RefObject<HTMLButtonElement | null>;
  onDraftChange: (value: string) => void;
  onSaveDraft: () => void;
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

  return (
    <>
      <div className="panel-heading">
        <h2>Finding details</h2>
        <span className="count">
          {findingPosition} of {totalCount}
        </span>
      </div>
      <form className="editor-body" onSubmit={onToggleSelection}>
        <div className="editor-category">
          <span className="category-dot" aria-hidden="true" />
          {finding.type}
        </div>
        <div className="field">
          <span className="field-label">Selection</span>
          <div className="editor-status-actions">
            <Button
              ref={selectButtonRef}
              type="submit"
              variant={finding.status === 'selected' ? 'primary' : 'secondary'}
              className="btn"
              aria-describedby="selection-hint"
              aria-pressed={finding.status === 'selected'}
              disabled={busy}
            >
              {finding.status === 'selected' ? 'Selected' : 'Select'}
            </Button>
            <Button
              ref={excludeButtonRef}
              type="button"
              variant={finding.status === 'excluded' ? 'primary' : 'secondary'}
              className="btn"
              data-action="exclude-finding"
              onClick={onExclude}
              aria-describedby="selection-hint"
              aria-pressed={finding.status === 'excluded'}
              disabled={busy}
            >
              {finding.status === 'excluded' ? 'Excluded' : 'Exclude'}
            </Button>
          </div>
          <p className="field-hint" id="selection-hint">
            {mode === 'redaction'
              ? 'Choose Selected to cover the match with a black bar. Unselected and Excluded keep the original text.'
              : 'Save your replacement and choose Selected to apply it. Unselected and Excluded keep the original text.'}{' '}
            Review the full page before continuing.
          </p>
        </div>
        <div className="field">
          <span className="field-label">Original value</span>
          <div className="original-value">{finding.value}</div>
        </div>
        {mode === 'anonymisation' ? (
          <div className="field">
            <Text as="label" htmlFor="replacement">
              Anonymisation value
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
              disabled={busy}
              onChange={(event) => onDraftChange(event.target.value)}
            />
            {fieldError && (
              <p className="field-validation" id="replacement-error">
                {fieldError}
              </p>
            )}
            <p className="field-hint" id="replacement-hint">
              Selecting this finding applies the replacement to the exported PDF.
            </p>
            <Button
              type="button"
              variant="secondary"
              className="btn save-draft-btn"
              onClick={onSaveDraft}
              disabled={busy || finding.draft === finding.replacement}
            >
              Save replacement
            </Button>
          </div>
        ) : (
          <div className="field">
            <span className="field-label">Redaction</span>
            <p className="field-hint">
              Selecting this finding covers it with a solid black bar in the exported PDF.
            </p>
          </div>
        )}
        <div className="field">
          <span className="field-label">Location in document</span>
          <div className="location">
            <MapPin aria-hidden="true" />
            <span>
              Page {finding.page}
              <small>Approximate match location from extracted text</small>
            </span>
          </div>
          <div className="confidence-row">
            <span>Rule-based text match</span>
            <strong>Review manually</strong>
          </div>
        </div>
      </form>
      <div className="editor-note">
        <Info aria-hidden="true" />
        <span>
          Selected findings are applied to the PDF export. Unselected and excluded findings retain
          their original text. Review the whole document because automatic matching can miss
          details.
        </span>
      </div>
    </>
  );
}
