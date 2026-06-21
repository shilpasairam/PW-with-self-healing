/**
 * Agent orchestrator – wires all skills into mode-based pipelines.
 *
 * Modes:
 *   plan     – fetch ticket → produce test plan JSON
 *   generate – fetch ticket → plan → generate spec + page + fixture
 *   fix      – read failed test result → patch spec file
 *   heal     – read test-results JSON → heal broken Page Objects
 */
import { fetchTicket } from './skills/fetchTicket';
import { planTest } from './skills/planTest';
import { generateTests } from './skills/generateTests';
import { fixTest } from './skills/fixTest';
import { healTest, parseFailuresFromResults } from './skills/healTest';
import type { AgentRunResult, FailedTest } from './types';
import { logger } from './utils/logger';

// ── Plan ──────────────────────────────────────────────────────────────────────

export async function runPlan(ticketId: string): Promise<AgentRunResult> {
  const warnings: string[] = [];

  logger.step('Fetching ticket…');
  const ticket = await fetchTicket(ticketId);
  logger.success(`Fetched: "${ticket.title}" [${ticket.source.toUpperCase()}]`);
  if (ticket.acceptanceCriteria.length === 0) warnings.push('No acceptance criteria found.');

  logger.step('Generating test plan…');
  const { plan, file } = await planTest(ticket);
  logger.success(`Plan: ${plan.scenarios.length} scenario(s) → ${file.path}`);

  return { ticketId, mode: 'plan', files: [file], warnings };
}

// ── Generate ──────────────────────────────────────────────────────────────────

export async function runGenerate(ticketId: string): Promise<AgentRunResult> {
  const warnings: string[] = [];

  logger.step('Fetching ticket…');
  const ticket = await fetchTicket(ticketId);
  logger.success(`Fetched: "${ticket.title}" [${ticket.source.toUpperCase()}]`);
  if (ticket.acceptanceCriteria.length === 0) warnings.push('No acceptance criteria found.');

  logger.step('Generating test plan…');
  const { plan, file: planFile } = await planTest(ticket);
  logger.success(`Plan: ${plan.scenarios.length} scenario(s)`);

  logger.step('Generating Playwright spec, Page Object & fixture…');
  const { spec, page, fixture } = await generateTests(plan);
  logger.success(`Spec: ${spec.path}`);
  logger.success(`Page: ${page.path}`);
  logger.success(`Fixture: ${fixture.path}`);

  return {
    ticketId,
    mode: 'generate',
    files: [planFile, spec, page, fixture],
    warnings,
  };
}

// ── Fix ───────────────────────────────────────────────────────────────────────

export async function runFix(failed: FailedTest): Promise<AgentRunResult> {
  logger.step(`Fixing failing test "${failed.testName}" in ${failed.specFile}…`);
  const fixed = await fixTest(failed);
  logger.success(`Fixed spec ready: ${fixed.path}`);

  return { mode: 'fix', files: [fixed], warnings: [] };
}

// ── Heal ──────────────────────────────────────────────────────────────────────

export async function runHeal(resultsJsonPath: string): Promise<AgentRunResult> {
  logger.step(`Parsing test failures from ${resultsJsonPath}…`);
  const requests = await parseFailuresFromResults(resultsJsonPath);

  if (requests.length === 0) {
    logger.info('No locator failures detected – nothing to heal.');
    return { mode: 'heal', files: [], warnings: ['No failures found in results JSON.'] };
  }

  logger.success(`Found ${requests.length} Page Object(s) requiring healing.`);
  const healed = await Promise.all(requests.map((r) => healTest(r)));
  healed.forEach((f) => logger.success(`Healed: ${f.path}`));

  return { mode: 'heal', files: healed, warnings: [] };
}
