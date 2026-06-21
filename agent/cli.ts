#!/usr/bin/env node
/**
 * CLI entry point for the Playwright AI Agent.
 *
 * Interactive:            npm run agent
 * Plan from ticket:       npm run agent -- --mode plan   --ticket PROJ-123
 * Generate tests:         npm run agent -- --mode generate --ticket PROJ-123
 * Fix a failing test:     npm run agent -- --mode fix    --spec tests/specs/login.spec.ts --test "Login with valid credentials" --error "Locator not found"
 * Heal broken locators:   npm run agent -- --mode heal   --results test-results/results.json
 * Dry run (no file write): add --dry-run
 * Overwrite existing:      add --overwrite
 */

import path from 'path';
import inquirer from 'inquirer';
import ora from 'ora';
import chalk from 'chalk';
import { runPlan, runGenerate, runFix, runHeal } from './index';
import { writeFiles } from './utils/fileWriter';
import { logger } from './utils/logger';
import type { AgentRunResult, FailedTest } from './types';

// ── CLI arg parsing ───────────────────────────────────────────────────────────

interface CliArgs {
  mode?: string;
  ticket?: string;
  spec?: string;
  test?: string;
  error?: string;
  results?: string;
  dryRun: boolean;
  overwrite: boolean;
}

function parseArgs(): CliArgs {
  const args = process.argv.slice(2);
  const get = (flag: string) => {
    const idx = args.indexOf(flag);
    return idx !== -1 ? args[idx + 1] : undefined;
  };
  return {
    mode: get('--mode'),
    ticket: get('--ticket'),
    spec: get('--spec'),
    test: get('--test'),
    error: get('--error'),
    results: get('--results'),
    dryRun: args.includes('--dry-run'),
    overwrite: args.includes('--overwrite'),
  };
}

// ── Interactive prompts ───────────────────────────────────────────────────────

async function promptMode(): Promise<string> {
  const { mode } = await inquirer.prompt<{ mode: string }>([
    {
      type: 'list',
      name: 'mode',
      message: 'What would you like to do?',
      choices: [
        { name: '📋  Plan    – Generate a test plan from a ticket', value: 'plan' },
        { name: '⚙️   Generate – Create Playwright spec, Page Object & fixture', value: 'generate' },
        { name: '🔧  Fix     – Fix a failing test', value: 'fix' },
        { name: '💊  Heal    – Heal broken locators from test results', value: 'heal' },
      ],
    },
  ]);
  return mode;
}

async function promptTicket(): Promise<string> {
  const { id } = await inquirer.prompt<{ id: string }>([
    {
      type: 'input',
      name: 'id',
      message: 'Enter Jira/ADO ticket ID (e.g. PROJ-123):',
      validate: (v) => v.trim().length > 0 || 'Ticket ID cannot be empty',
    },
  ]);
  return id.trim();
}

async function promptFixInputs(): Promise<FailedTest> {
  const answers = await inquirer.prompt<FailedTest>([
    { type: 'input', name: 'specFile', message: 'Path to failing spec file:' },
    { type: 'input', name: 'testName', message: 'Failing test name:' },
    { type: 'input', name: 'errorMessage', message: 'Error message:' },
    { type: 'input', name: 'stackTrace', message: 'Stack trace (optional):' },
  ]);
  return answers;
}

async function promptResultsPath(): Promise<string> {
  const { p } = await inquirer.prompt<{ p: string }>([
    {
      type: 'input',
      name: 'p',
      message: 'Path to Playwright results JSON (test-results/results.json):',
      default: 'test-results/results.json',
    },
  ]);
  return p.trim();
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  console.log(chalk.bold.cyan('\n  🎭  Playwright AI Agent\n'));

  const cli = parseArgs();
  const mode = cli.mode || (await promptMode());
  let result: AgentRunResult;

  const spinner = ora('Running agent…').start();

  try {
    if (mode === 'plan' || mode === 'generate') {
      const ticketId = cli.ticket || (spinner.stop(), await promptTicket());
      spinner.start('Running agent…');
      result = mode === 'plan' ? await runPlan(ticketId) : await runGenerate(ticketId);
    } else if (mode === 'fix') {
      const failed: FailedTest =
        cli.spec && cli.test && cli.error
          ? { specFile: cli.spec, testName: cli.test, errorMessage: cli.error, stackTrace: '' }
          : (spinner.stop(), await promptFixInputs());
      spinner.start('Running agent…');
      result = await runFix(failed);
    } else if (mode === 'heal') {
      const resultsPath = cli.results || (spinner.stop(), await promptResultsPath());
      spinner.start('Running agent…');
      result = await runHeal(resultsPath);
    } else {
      spinner.fail(`Unknown mode: ${mode}`);
      process.exit(1);
    }

    spinner.succeed('Agent pipeline complete.');
  } catch (err) {
    spinner.fail('Agent pipeline failed.');
    logger.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }

  // ── Summary ───────────────────────────────────────────────────────────────
  logger.divider();
  logger.info(`Mode: ${result.mode.toUpperCase()} | Files: ${result.files.length}`);
  for (const f of result.files) logger.info(`  [${f.category.padEnd(10)}] ${f.path}`);
  if (result.warnings.length) result.warnings.forEach((w) => logger.warn(w));
  logger.divider();

  if (cli.dryRun) {
    logger.info('Dry-run mode – no files written.');
    return;
  }

  // ── Confirm write ─────────────────────────────────────────────────────────
  if (!cli.overwrite) {
    const { confirm } = await inquirer.prompt<{ confirm: boolean }>([
      {
        type: 'confirm',
        name: 'confirm',
        message: `Write ${result.files.length} file(s) to disk?`,
        default: true,
      },
    ]);
    if (!confirm) { logger.info('Aborted.'); return; }
  }

  await writeFiles(result.files, cli.overwrite);
  logger.success('Done!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
