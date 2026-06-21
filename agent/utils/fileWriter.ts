import path from 'path';
import fse from 'fs-extra';
import type { GeneratedFile } from '../types';
import { logger } from './logger';

const WORKSPACE_ROOT = path.resolve(__dirname, '..', '..');

/**
 * Write an array of generated files to disk.
 * @param files     - Files to write.
 * @param overwrite - If false (default), skip files that already exist.
 * @returns Paths of files actually written.
 */
export async function writeFiles(
  files: GeneratedFile[],
  overwrite = false,
): Promise<string[]> {
  const written: string[] = [];

  for (const file of files) {
    const absPath = path.isAbsolute(file.path)
      ? file.path
      : path.join(WORKSPACE_ROOT, file.path);

    if (!overwrite && (await fse.pathExists(absPath))) {
      logger.warn(`Skipped (already exists): ${file.path}`);
      continue;
    }

    await fse.ensureDir(path.dirname(absPath));
    await fse.writeFile(absPath, file.content, 'utf8');
    logger.success(`Written: ${file.path}`);
    written.push(file.path);
  }

  return written;
}
