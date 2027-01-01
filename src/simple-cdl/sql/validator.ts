import { SqlGenerationError } from '../errors.ts';
export { validateCsn, node, dictionary, reference } from '../csn/validator.ts';

export function sqlError(message: string, path: string): never {
  throw new SqlGenerationError(`${path}: ${message}`);
}
