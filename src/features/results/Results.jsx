import { memo, Profiler, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { PageHeading } from '../../shared/ui.jsx';
import { records, selectResults, subjects } from './results.js';
import { rowHeight, visibleRows } from './visibleRows.js';
import './results.css';

function recordCommit(id, phase, actualDuration) {
  if (import.meta.env.MODE === 'profile') {
    const label = `${id}:${phase}`;
    performance.measure(label, { start: performance.now() - actualDuration, duration: actualDuration });
  }
}

const ResultRow = memo(function ResultRow({ row, index }) {
  return <tr data-result-row aria-rowindex={index + 2}>
    <td>{row.id}</td>
    <td>{row.learner}</td>
    <td>{row.subject}</td>
    <td className="result-score">{row.score}%</td>
    <td><span className={row.score >= 60 ? 'result-passed' : 'result-practice'}>{row.status}</span></td>
  </tr>;
});

const ResultsTable = memo(function ResultsTable({ rows }) {
  const viewport = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [height, setHeight] = useState(480);

  useLayoutEffect(() => {
    const element = viewport.current;
    setHeight(element.clientHeight);
    const observer = new ResizeObserver(() => setHeight(element.clientHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    viewport.current.scrollTop = 0;
    setScrollTop(0);
  }, [rows]);

  const { start, end, top, bottom } = visibleRows(rows.length, scrollTop, height);
  return <div className="results-scroll" tabIndex={0} role="region" aria-label="Scrollable results"
    ref={viewport} onScroll={event => setScrollTop(event.currentTarget.scrollTop)}>
    <table className="results-table" aria-label="Assessment records" aria-rowcount={rows.length + 1}>
      <thead><tr aria-rowindex={1}><th scope="col">Attempt</th><th scope="col">Learner</th><th scope="col">Subject</th><th scope="col">Score</th><th scope="col">Status</th></tr></thead>
      <tbody>
        {top > 0 && <tr className="result-spacer" aria-hidden="true"><td colSpan={5} style={{ height: top }} /></tr>}
        {rows.slice(start, end).map((row, index) => <ResultRow key={row.id} row={row} index={start + index} />)}
        {bottom > 0 && <tr className="result-spacer" aria-hidden="true"><td colSpan={5} style={{ height: bottom }} /></tr>}
      </tbody>
    </table>
  </div>;
});

const ResultsControls = memo(function ResultsControls({ query, subject, sort, onSearch, onSubject, onSort }) {
  return <div className="results-controls">
    <label>Search attempts<input type="search" value={query} onChange={onSearch} placeholder="Attempt ID, learner or subject" /></label>
    <label>Subject<select value={subject} onChange={event => onSubject(event.target.value)}>
      <option value="all">All subjects</option>
      {subjects.map(name => <option key={name}>{name}</option>)}
    </select></label>
    <label>Sort by<select value={sort} onChange={event => onSort(event.target.value)}>
      <option value="id">Attempt ID</option><option value="score">Highest score</option>
    </select></label>
  </div>;
});

export function Results() {
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('all');
  const [sort, setSort] = useState('id');
  const [showNotes, setShowNotes] = useState(false);
  const rows = useMemo(() => selectResults(records, query, subject, sort), [query, subject, sort]);
  const onSearch = useCallback(event => setQuery(event.target.value), []);

  return <>
    <PageHeading title="Assessment results" description="Search and compare practice attempts in the QuizAlem dataset." />
    <section className="panel results-panel" aria-label="Results explorer" style={{ '--result-row-height': `${rowHeight}px` }}>
      <ResultsControls query={query} subject={subject} sort={sort} onSearch={onSearch} onSubject={setSubject} onSort={setSort} />
      <div className="results-meta">
        <p role="status">{rows.length.toLocaleString('en-US')} of {records.length.toLocaleString('en-US')} attempts</p>
        <button className="button secondary" aria-expanded={showNotes} aria-controls="dataset-notes" onClick={() => setShowNotes(value => !value)}>Dataset notes</button>
      </div>
      {showNotes && <p id="dataset-notes" className="dataset-notes">Synthetic practice data for 1,000 learners. A score of 60% or higher is marked Passed.</p>}
      {rows.length ? <Profiler id="ResultsTable" onRender={recordCommit}><ResultsTable rows={rows} /></Profiler> : <p className="empty-text">No attempts match these filters.</p>}
    </section>
  </>;
}
