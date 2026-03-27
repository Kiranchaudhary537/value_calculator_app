import * as fs from 'fs';
import * as path from 'path';
import { DZapTestConfig, ScenarioResult } from '../config/types';

interface ReportSummary {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  durationMs: number;
}

function getSummary(results: ScenarioResult[]): ReportSummary {
  return {
    total: results.length,
    passed: results.filter(r => r.status === 'passed').length,
    failed: results.filter(r => r.status === 'failed').length,
    skipped: results.filter(r => r.status === 'skipped').length,
    durationMs: results.reduce((sum, r) => sum + r.durationMs, 0),
  };
}

function formatDuration(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

function truncate(str: string, len: number): string {
  return str.length > len ? str.slice(0, len) + '...' : str;
}

function generateTextReport(results: ScenarioResult[], config: DZapTestConfig): string {
  const summary = getSummary(results);
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const lines: string[] = [];

  lines.push('══════════════════════════════════════════════════════');
  lines.push(`  DZapTestKit Report — ${config.env} / chainId: ${config.chainId}`);
  lines.push(`  Mode: ${config.mode} | ${now}`);
  lines.push('══════════════════════════════════════════════════════');
  lines.push('');
  lines.push(`  ✓ ${summary.passed} passed   ✗ ${summary.failed} failed   ○ ${summary.skipped} skipped   Total: ${summary.total}`);
  lines.push(`  Duration: ${formatDuration(summary.durationMs)}`);
  lines.push('──────────────────────────────────────────────────────');

  // Failures
  const failures = results.filter(r => r.status === 'failed' && r.error?.category !== 'SKIPPED');
  if (failures.length > 0) {
    lines.push('');
    lines.push('FAILURES:');
    for (const f of failures) {
      lines.push('');
      lines.push(`  ✗ ${f.scenarioId}`);
      lines.push(`    Action:   ${f.action}`);
      lines.push(`    Provider: ${f.provider}`);
      if (f.sourceDetails?.token) lines.push(`    Source:   token ${f.sourceDetails.token}`);
      if (f.sourceDetails?.pool) lines.push(`    Source:   pool ${truncate(f.sourceDetails.pool, 20)}`);
      if (f.destinationDetails?.token) lines.push(`    Dest:     token ${f.destinationDetails.token}`);
      if (f.destinationDetails?.pool) lines.push(`    Dest:     pool ${truncate(f.destinationDetails.pool, 20)}`);
      if (f.error) lines.push(`    Error:    ${f.error.message}`);
      lines.push(`    Duration: ${formatDuration(f.durationMs)}`);
    }
  }

  // Skipped
  const skipped = results.filter(r => r.status === 'skipped');
  if (skipped.length > 0) {
    lines.push('');
    lines.push('SKIPPED:');
    for (const s of skipped) {
      lines.push('');
      lines.push(`  ○ ${s.scenarioId}`);
      lines.push(`    Reason: ${s.error?.message || 'unknown'}`);
    }
  }

  lines.push('');
  lines.push('──────────────────────────────────────────────────────');

  return lines.join('\n');
}

export function generateReport(results: ScenarioResult[], config: DZapTestConfig): void {
  const summary = getSummary(results);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const reportsDir = path.resolve('reports');

  if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });

  // JSON report
  const jsonPath = path.join(reportsDir, `report-${timestamp}.json`);
  const jsonReport = { config, summary, results };
  fs.writeFileSync(jsonPath, JSON.stringify(jsonReport, null, 2), 'utf-8');

  // Text report
  const textReport = generateTextReport(results, config);
  const txtPath = path.join(reportsDir, `report-${timestamp}.txt`);
  fs.writeFileSync(txtPath, textReport, 'utf-8');

  // Console output (always)
  console.log(textReport);
  console.log(`Report saved: ${jsonPath}`);
  console.log(`Report saved: ${txtPath}`);
  console.log('══════════════════════════════════════════════════════');
}
