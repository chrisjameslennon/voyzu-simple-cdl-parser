import type { Model } from '../model/model.ts';
import type { InferredCSN } from './types.ts';
import packageJson from '../../../package.json' with { type: 'json' };

export function toCsn(model: Model): InferredCSN {
  return {
    ...(model.namespace ? { namespace: model.namespace } : {}),
    definitions: Object.fromEntries([...model.definitions].map(([name, definition]) => [name, structuredClone(definition.effective)])),
    meta: { creator: `Voyzu Simple CDL compiler v${packageJson.version}`, compilerCsnFlavor: 'inferred' },
    $version: '2.0',
  };
}
