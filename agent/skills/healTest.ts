/**
 * healTest skill – detects broken locators after UI changes and patches Page Object files.
 */
import fse from 'fs-extra';
import path from 'path';
import { complete, stripCodeFences } from '../aiClient';
import { healerPrompt } from '../prompts/healerPrompt';
import type { GeneratedFile } from '../types';

export interface HealRequest {
  /** Workspace-relative path to the Page Object file */
  pageFile: string;
  /** List of locator errors reported by the test runner */
  errors: string[];
  /** Optional: updated HTML/DOM fragment of the changed page */
  domSnapshot?: string;
}

export async function healTest(req: HealRequest): Promise<GeneratedFile> {
  const absPage = path.isAbsolute(req.pageFile)
    ? req.pageFile
    : path.resolve(process.cwd(), req.pageFile);

  const pageContent = await fse.readFile(absPage, 'utf8');

  const userContent = JSON.stringify({
    pageFile: req.pageFile,
    pageContent,
    errors: req.errors,
    domSnapshot: req.domSnapshot ?? '',
  });

  const raw = await complete(healerPrompt, userContent);

  return {
    path: req.pageFile,
    content: stripCodeFences(raw),
    category: 'heal-patch',
  };
}

/**
 * Parse broken-locator errors from a Playwright JSON results file.
 * Returns an array of HealRequest objects grouped by Page Object file.
 */
export async function parseFailuresFromResults(
  resultsJsonPath: string,
): Promise<HealRequest[]> {
  if (!(await fse.pathExists(resultsJsonPath))) return [];

  const results = await fse.readJSON(resultsJsonPath);
  const map = new Map<string, string[]>();

  for (const suite of results.suites ?? []) {
    for (const spec of suite.specs ?? []) {
      for (const result of spec.results ?? []) {
        for (const error of result.errors ?? []) {
          const msg: string = error.message ?? '';
          // Heuristic: extract page file from stack trace
          const match = msg.match(/tests[\\/]pages[\\/][\w/\\-]+\.ts/);
          const pageFile = match ? match[0].replace(/\\/g, '/') : 'tests/pages/UnknownPage.ts';
          if (!map.has(pageFile)) map.set(pageFile, []);
          map.get(pageFile)!.push(msg);
        }
      }
    }
  }

  return Array.from(map.entries()).map(([pageFile, errors]) => ({ pageFile, errors }));
}
