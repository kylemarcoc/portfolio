import { ArrowRight, Check, RefreshCw, Search } from 'lucide-react';
import { Button, Card, TextInput } from '@portfolio/ui';
import type { RefObject } from 'react';
import { Spinner } from './workflow-chrome';
import type { FindingsSummary } from '../workflow-helpers';

/** Left-hand findings search, status filter, selectable list, and action footer. */
export function ReviewFindingsPanel({
  totalCount,
  selectedId,
  filter,
  query,
  busy,
  hasUnsaved,
  summary,
  findingsListRef,
  allFilterRef,
  unselectedFilterRef,
  onSearchChange,
  onFilterChange,
  onSelectFinding,
  onRescan,
  onProceed,
}: {
  totalCount: number;
  selectedId: string | null;
  filter: 'all' | 'unselected';
  query: string;
  busy: boolean;
  hasUnsaved: boolean;
  summary: FindingsSummary;
  findingsListRef: RefObject<HTMLDivElement | null>;
  allFilterRef: RefObject<HTMLButtonElement | null>;
  unselectedFilterRef: RefObject<HTMLButtonElement | null>;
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
        <span className="count">{totalCount} detected</span>
      </div>
      <div className="findings-tools">
        <div className="search">
          <Search aria-hidden="true" />
          <TextInput
            type="search"
            placeholder="Search findings…"
            aria-label="Search findings"
            value={query}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>
        <div className="filter-tabs" role="group" aria-label="Filter findings">
          <Button
            ref={allFilterRef}
            variant="secondary"
            className="filter-button"
            data-filter="all"
            aria-pressed={filter === 'all'}
            onClick={() => onFilterChange('all')}
          >
            All findings
          </Button>
          <Button
            ref={unselectedFilterRef}
            variant="secondary"
            className="filter-button"
            data-filter="unselected"
            aria-pressed={filter === 'unselected'}
            onClick={() => onFilterChange('unselected')}
          >
            Unselected · {unselected}
          </Button>
        </div>
      </div>
      <div
        ref={findingsListRef}
        className="findings-list"
        id="findings-list"
        role="group"
        aria-label="Document findings"
      >
        {filteredFindings.length ? (
          filteredFindings.map((finding) => (
            <button
              type="button"
              className="finding"
              key={finding.id}
              aria-pressed={finding.id === selectedId}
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
              {totalCount ? 'No findings match this view.' : 'No text matches returned.'}
            </strong>
            {totalCount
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
          disabled={busy || hasUnsaved}
        >
          {busy ? (
            <>
              <Spinner /> Rescanning…
            </>
          ) : (
            <>
              <RefreshCw aria-hidden="true" /> Rescan document
            </>
          )}
        </Button>
        <Button className="btn" onClick={onProceed} disabled={busy || hasUnsaved}>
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
