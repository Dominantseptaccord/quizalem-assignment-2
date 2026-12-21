import { Profiler, useState } from 'react';
import { PageHeading } from '../../shared/ui.jsx';
import { records, selectResults, subjects } from './results.js';
import './results.css';

function recordCommit(id, phase, actualDuration) {
  if (import.meta.env.MODE === 'profile') {
    const label = `${id}:${phase}`;
    performance.measure(label, { start: performance.now() - actualDuration, duration: actualDuration });
  }
}

function ResultRow({ row, index }) {
  return <tr data-result-row aria-rowindex={index + 2}>
    <td>{row.id}</td>
    <td>{row.learner}</td>
    <td>{row.subject}</td>
    <td className="result-score">{row.score}%</td>
    <td><span className={row.score >= 60 ? 'result-passed' : 'result-practice'}>{row.status}</span></td>
  </tr>;
}

function ResultsTable({ rows }) {
  return <div className="results-scroll" tabIndex={0} role="region" aria-label="Scrollable results">
    <table className="results-table" aria-label="Assessment records" aria-rowcount={rows.length + 1}>
      <thead><tr><th scope="col">Attempt</th><th scope="col">Learner</th><th scope="col">Subject</th><th scope="col">Score</th><th scope="col">Status</th></tr></thead>
      <tbody>{rows.map((row, index) => <ResultRow key={row.id} row={row} index={index} />)}</tbody>
    </table>
  </div>;
}

export function Results() {
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('all');
  const [sort, setSort] = useState('id');
  const [showNotes, setShowNotes] = useState(false);
  const rows = selectResults(records, query, subject, sort);

  return <>
    <PageHeading title="Assessment results" description="Search and compare practice attempts in the QuizAlem dataset." />
    <section className="panel results-panel" aria-label="Results explorer">
      <div className="results-controls">
        <label>Search attempts<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Attempt ID, learner or subject" /></label>
        <label>Subject<select value={subject} onChange={event => setSubject(event.target.value)}>
          <option value="all">All subjects</option>
          {subjects.map(name => <option key={name}>{name}</option>)}
        </select></label>
        <label>Sort by<select value={sort} onChange={event => setSort(event.target.value)}>
          <option value="id">Attempt ID</option><option value="score">Highest score</option>
        </select></label>
      </div>
      <div className="results-meta">
        <p role="status">{rows.length.toLocaleString('en-US')} of {records.length.toLocaleString('en-US')} attempts</p>
        <button className="button secondary" aria-expanded={showNotes} aria-controls="dataset-notes" onClick={() => setShowNotes(value => !value)}>Dataset notes</button>
      </div>
      {showNotes && <p id="dataset-notes" className="dataset-notes">Synthetic practice data for 1,000 learners. A score of 60% or higher is marked Passed.</p>}
      {rows.length ? <Profiler id="ResultsTable" onRender={recordCommit}><ResultsTable rows={rows} /></Profiler> : <p className="empty-text">No attempts match these filters.</p>}
    </section>
  </>;
}
