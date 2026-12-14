import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluate } from './semver-guard.mjs';

const base = { labels: [], breakingReport: '', apiReportDiff: '' };

test('accepts a conventional title with no breaking signals', () => {
  assert.deepEqual(evaluate({ ...base, title: 'feat(typescript): add listAll' }), []);
  assert.deepEqual(evaluate({ ...base, title: 'fix: retry on 504' }), []);
});

test('rejects a non-conventional title', () => {
  assert.equal(evaluate({ ...base, title: 'Update stuff' }).length, 1);
  assert.equal(evaluate({ ...base, title: 'feat(TypeScript): x' }).length, 1);
});

test('breaking spec change needs "!" or the not-breaking label', () => {
  const breakingReport = 'error [api-path-removed-without-deprecation] at spec/openapi.json\n  GET /templates/{id}';
  assert.equal(evaluate({ ...base, title: 'feat(spec): sync', breakingReport }).length, 1);
  assert.deepEqual(evaluate({ ...base, title: 'feat(spec)!: sync', breakingReport }), []);
  assert.deepEqual(evaluate({ ...base, title: 'feat(spec): sync', breakingReport, labels: ['not-breaking'] }), []);
  assert.deepEqual(evaluate({ ...base, title: 'chore: release', breakingReport: 'No changes detected\n' }), []);
});

test('removed public API lines need "!" when the spec is not the cause', () => {
  const apiReportDiff = '--- a/etc/autodm-sdk.api.md\n+++ b/etc/autodm-sdk.api.md\n-    retrieve(id: string): Promise<Template>;\n+    get(id: string): Promise<Template>;';
  assert.equal(evaluate({ ...base, title: 'refactor(typescript): rename', apiReportDiff }).length, 1);
  assert.deepEqual(evaluate({ ...base, title: 'refactor(typescript)!: rename', apiReportDiff }), []);
});

test('pure additions to the API report pass', () => {
  const apiReportDiff = '--- a/x\n+++ b/x\n+    archive(id: string): Promise<Automation>;';
  assert.deepEqual(evaluate({ ...base, title: 'feat(typescript): add archive', apiReportDiff }), []);
});

test('a broken SDK surface (griffe, cargo-semver-checks) needs "!"', () => {
  const surfaceReports = [
    { name: 'python.txt', text: 'src/autodm_sdk/_client.py:10: AutoDM.__init__(timeout): Parameter was removed' },
    { name: 'rust.txt', text: '' },
  ];
  assert.equal(evaluate({ ...base, title: 'fix(python): tidy', surfaceReports }).length, 1);
  assert.deepEqual(evaluate({ ...base, title: 'fix(python)!: drop timeout', surfaceReports }), []);
  assert.deepEqual(evaluate({ ...base, title: 'fix(rust): x', surfaceReports: [{ name: 'rust.txt', text: '  ' }] }), []);
});
