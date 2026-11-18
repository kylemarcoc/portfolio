import { ArrowRight, Check, RefreshCw, Search } from 'lucide-react';
import { Button, Card, TextInput } from '@portfolio/ui';
import { Spinner } from './workflow-chrome';
import type { Finding, WorkflowState } from '../types';

export type ReviewFindingsSummary = {
  selected: number;
  excluded: number;
  unselected: number;
  unsavedFindings: Finding[];
  filteredFindings: Finding[];
};

/** Left-hand findings search, status filter, selectable list, and action footer. */
export function ReviewFindingsPanel({
  state,
  hasUnsaved,
  summary,
  onSearchChange,
  onFilterChange,
  onSelectFinding,
  onRescan,
  onProceed,
}: {
  state: WorkflowState;
  hasUnsaved: boolean;
  summary: ReviewFindingsSummary;
  onSearchChange: (value: string) => void;
  onFilterChange: (filter: 'all' | 'unselected') => void;
  onSelectFinding: (id: string) => void;
  onRescan: () => void;
  onProceed: () => void;
}) {
  const { selected, excluded, unselected, unsavedFindings, filteredFindings } = summary;

  return (
    <Card className="panel" style={{ margin: 0, padding: 0 }}>
      <div className="panel-heading">
        <h2>Findings</h2>
        <span className="count">{state.findings.length} detected</span>
      </div>
      <div className="findings-tools">
        <div className="search">
          <Search aria-hidden="true" />
          <TextInput
            type="search"
            placeholder="Search findings…"
            aria-label="Search findings"
            value={state.query}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>
        <div className="filter-tabs" role="group" aria-label="Filter findings">
          <Button
            variant="secondary"
            className="filter-button"
            data-filter="all"
            aria-pressed={state.filter === 'all'}
            onClick={() => onFilterChange('all')}
          >
            All findings
          </Button>
          <Button
            variant="secondary"
            className="filter-button"
            data-filter="unselected"
            aria-pressed={state.filter === 'unselected'}
            onClick={() => onFilterChange('unselected')}
          >
            Unselected · {unselected}
          </Button>
        </div>
      </div>
      <div className="findings-list" id="findings-list" role="group" aria-label="Document findings">
        {filteredFindings.length ? (
          filteredFindings.map((finding) => (
            <button
              type="button"
              className="finding"
              key={finding.id}
              aria-pressed={finding.id === state.selected}
              onClick={() => onSelectFinding(finding.id)}
            >
              <span className="finding-top">
                <span className="finding-category">
                  <span className="category-dot" aria-hidden="true" />
                  {finding.type}
                </span>
                <span>p. {finding.page}</span>
              </span>
              <strong>{finding.value}</strong>
              <span className="finding-bottom">
                <span>{finding.category}</span>
                <span>
                  {finding.draft !== finding.replacement ? 'Unsaved · ' : ''}
                  {finding.status[0].toUpperCase() + finding.status.slice(1)}
                </span>
              </span>
            </button>
          ))
        ) : (
          <div className="empty-state">
            <Check aria-hidden="true" />
            <strong>
              {state.findings.length ? 'No findings match this view.' : 'No text matches returned.'}
            </strong>
            {state.findings.length
              ? 'Try another search or switch to all findings.'
              : 'Review every page or rescan before approval.'}
          </div>
        )}
      </div>
      <div className="findings-actions">
        <Button
          variant="secondary"
          className="btn"
          onClick={onRescan}
          disabled={state.busy || hasUnsaved}
        >
          {state.busy ? (
            <>
              <Spinner /> Rescanning…
            </>
          ) : (
            <>
              <RefreshCw aria-hidden="true" /> Rescan document
            </>
          )}
        </Button>
        <Button className="btn" onClick={onProceed} disabled={state.busy || hasUnsaved}>
          Proceed to approval <ArrowRight aria-hidden="true" />
        </Button>
        <p id="review-progress">
          {hasUnsaved
            ? `Unsaved edits on ${unsavedFindings.map((finding) => `${finding.type} (p. ${finding.page})`).join(', ')}. Save before continuing.`
            : `${selected} selected · ${excluded} excluded · ${unselected} unselected`}
        </p>
      </div>
    </Card>
  );
}
