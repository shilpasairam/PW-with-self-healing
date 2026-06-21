/**
 * fixTest skill – analyses a failing Playwright spec and returns a patched version.
 */
import fse from 'fs-extra';
import path from 'path';
import { complete, stripCodeFences } from '../aiClient';
import { fixerPrompt } from '../prompts/fixerPrompt';
import type { FailedTest, GeneratedFile } from '../types';

export async function fixTest(failed: FailedTest): Promise<GeneratedFile> {
  const absSpec = path.isAbsolute(failed.specFile)
    ? failed.specFile
    : path.resolve(process.cwd(), failed.specFile);

  const specContent = await fse.readFile(absSpec, 'utf8');

  const userContent = JSON.stringify({
    specFile: failed.specFile,
    specContent,
    testName: failed.testName,
    errorMessage: failed.errorMessage,
    stackTrace: failed.stackTrace ?? '',
  });

  const raw = await complete(fixerPrompt, userContent);

  return {
    path: failed.specFile,
    content: stripCodeFences(raw),
    category: 'spec',
  };
}
