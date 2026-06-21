/**
 * Shared types used across the Playwright AI Agent.
 */

// ── Ticket ───────────────────────────────────────────────────────────────────

export interface TicketDetails {
  id: string;
  title: string;
  description: string;
  acceptanceCriteria: string[];
  labels?: string[];
  source: 'jira' | 'ado' | 'manual';
}

// ── Generated files ───────────────────────────────────────────────────────────

export type FileCategory = 'spec' | 'page' | 'fixture' | 'plan' | 'heal-patch';

export interface GeneratedFile {
  /** Workspace-relative path where the file will be written */
  path: string;
  /** File contents */
  content: string;
  /** Category label for the review summary */
  category: FileCategory;
}

// ── Test plan ─────────────────────────────────────────────────────────────────

export interface TestScenario {
  id: string;
  title: string;
  steps: string[];
  expectedResult: string;
  tags?: string[];
}

export interface TestPlan {
  ticketId: string;
  title: string;
  scenarios: TestScenario[];
  generatedAt: string;
}

// ── Heal ──────────────────────────────────────────────────────────────────────

export interface FailedTest {
  specFile: string;
  testName: string;
  errorMessage: string;
  stackTrace?: string;
  screenshotPath?: string;
}

export interface HealPatch {
  specFile: string;
  originalContent: string;
  patchedContent: string;
  reason: string;
}

// ── Agent result ──────────────────────────────────────────────────────────────

export interface AgentRunResult {
  ticketId?: string;
  mode: 'plan' | 'generate' | 'fix' | 'heal';
  files: GeneratedFile[];
  warnings: string[];
  summary?: string;
}
