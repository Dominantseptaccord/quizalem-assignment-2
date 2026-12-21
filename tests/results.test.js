import test from 'node:test';
import assert from 'node:assert/strict';
import { records, selectResults } from '../src/features/results/results.js';

test('the deterministic fixture contains 5,000 distinct records', () => {
  assert.equal(records.length, 5000);
  assert.equal(new Set(records.map(row => row.id)).size, 5000);
  assert.ok(records.every(row => row.score >= 0 && row.score <= 100));
});

test('search, subject filter and score sort work together without changing the source', () => {
  const first = records[0];
  const result = selectResults(records, '  learner 01 ', 'Databases', 'score');
  assert.ok(result.length > 0 && result.length < records.length);
  assert.ok(result.every(row => row.learner.toLowerCase().includes('learner 01') && row.subject === 'Databases'));
  assert.ok(result.every((row, index) => !index || result[index - 1].score >= row.score));
  assert.equal(records[0], first);
});
