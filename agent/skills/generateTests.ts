/**
 * generateTests skill – produces Playwright spec, Page Object, and fixture from a test plan.
 */
import { complete, stripCodeFences } from '../aiClient';
import {
  generatorSpecPrompt,
  generatorPagePrompt,
  generatorFixturePrompt,
} from '../prompts/generatorPrompt';
import type { TestPlan, GeneratedFile } from '../types';

export async function generateTests(
  plan: TestPlan,
): Promise<{ spec: GeneratedFile; page: GeneratedFile; fixture: GeneratedFile }> {
  const planJson = JSON.stringify(plan);
  const safeId = plan.ticketId.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const pageName = toClassName(plan.title);

  const [specRaw, pageRaw, fixtureRaw] = await Promise.all([
    complete(generatorSpecPrompt, planJson),
    complete(generatorPagePrompt, planJson),
    complete(generatorFixturePrompt, planJson),
  ]);

  return {
    spec: {
      path: `tests/specs/${safeId}.spec.ts`,
      content: stripCodeFences(specRaw),
      category: 'spec',
    },
    page: {
      path: `tests/pages/${pageName}Page.ts`,
      content: stripCodeFences(pageRaw),
      category: 'page',
    },
    fixture: {
      path: `tests/fixtures/${safeId}.json`,
      content: stripCodeFences(fixtureRaw),
      category: 'fixture',
    },
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function toClassName(title: string): string {
  return title
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
}
