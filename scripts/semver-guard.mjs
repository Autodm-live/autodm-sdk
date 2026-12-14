#!/usr/bin/env node
// Fails a PR whose title would make release-please publish the wrong version.
// Inputs (env): PR_TITLE, PR_LABELS (comma separated), BREAKING_FILE (oasdiff output),
// API_REPORT_DIFF_FILE (git diff of the TypeScript API report), SURFACE_BREAKING_FILES (comma separated reports from
// griffe, cargo-semver-checks ...: any non-empty file means the public surface of an SDK broke).
import { existsSync, readFileSync } from 'node:fs';

const TITLE = /^(feat|fix|perf|refactor|docs|test|build|ci|chore|revert)(\([a-z0-9-]+\))?(!)?: \S.*$/;

export function evaluate({ title, labels, breakingReport, apiReportDiff, surfaceReports = [] }) {
  const problems = [];
  const match = TITLE.exec(title);
  if (!match) {
    problems.push(
      `PR title "${title}" is not a Conventional Commit (e.g. "feat(typescript): add listAll"). ` +
        'release-please uses the squashed title to pick the next version.',
    );
    return problems;
  }
  const markedBreaking = Boolean(match[3]);
  const reviewed = labels.includes('not-breaking');

  const trimmedBreaking = breakingReport.trim();
  const specBreaking = trimmedBreaking.length > 0 && !/^No changes detected$/i.test(trimmedBreaking);
  const removedApiLines = apiReportDiff
    .split('\n')
    .filter((line) => line.startsWith('-') && !line.startsWith('---') && line.slice(1).trim() !== '');

  if (specBreaking && !markedBreaking && !reviewed) {
    problems.push(
      'oasdiff found breaking changes in spec/openapi.json, but the title has no "!". ' +
        'Use "feat(spec)!: ..." (and say what users must change), or add the "not-breaking" label after review.',
    );
  }
  if (!specBreaking && removedApiLines.length > 0 && !markedBreaking && !reviewed) {
    problems.push(
      `The public API report lost or changed ${removedApiLines.length} line(s), which can break users:\n` +
        removedApiLines.slice(0, 20).join('\n') +
        '\nMark the title with "!" if this is breaking, or add the "not-breaking" label after review.',
    );
  }
  const brokenSurfaces = surfaceReports.filter((r) => r.text.trim().length > 0);
  if (brokenSurfaces.length > 0 && !markedBreaking && !reviewed) {
    problems.push(
      `Public API checks found breaking changes in: ${brokenSurfaces.map((r) => r.name).join(', ')}.\n` +
        brokenSurfaces.map((r) => r.text.trim().split('\n').slice(0, 10).join('\n')).join('\n') +
        '\nMark the title with "!" if this is intended, or add the "not-breaking" label after review.',
    );
  }
  return problems;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const read = (path) => (path && existsSync(path) ? readFileSync(path, 'utf8') : '');
  const problems = evaluate({
    title: process.env.PR_TITLE ?? '',
    labels: (process.env.PR_LABELS ?? '').split(',').map((l) => l.trim()).filter(Boolean),
    breakingReport: read(process.env.BREAKING_FILE),
    apiReportDiff: read(process.env.API_REPORT_DIFF_FILE),
    surfaceReports: (process.env.SURFACE_BREAKING_FILES ?? '')
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean)
      .map((f) => ({ name: f, text: read(f) })),
  });
  if (problems.length) {
    for (const problem of problems) console.error(`::error::${problem.replace(/\n/g, '%0A')}`);
    process.exit(1);
  }
  console.log('semver guard: ok');
}
