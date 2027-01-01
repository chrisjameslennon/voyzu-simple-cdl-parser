import type { CSN, CsnNode } from '../csn/types.ts';
import { dictionary, node, reference, sqlError } from './validator.ts';

export class SqlResolver {
  csn: CSN;
  constructor(csn: CSN) { this.csn = csn; }
  definition(name: string): CsnNode {
    if (!Object.hasOwn(this.csn.definitions, name)) sqlError(`Unknown definition ${name}`, `$.definitions.${name}`);
    return this.csn.definitions[name];
  }
  effective(value: CsnNode, path: string, chain = new Set<CsnNode>()): CsnNode {
    if (chain.has(value)) sqlError('Cyclic type reference', path);
    const type = value.type;
    if (!type || typeof type === 'string' && type.startsWith('cds.')) return value;
    const next = new Set(chain).add(value);
    let base: CsnNode;
    if (typeof type === 'string') base = this.definition(type);
    else {
      const ref = reference(type, `${path}.type`);
      base = this.definition(ref[0]);
      for (const part of ref.slice(1)) {
        base = dictionary(this.effective(base, path, next).elements)[part];
        if (!base) sqlError(`Unknown type member ${part}`, path);
      }
    }
    const resolved = this.effective(base, path, next);
    const { kind: _kind, doc: _doc, ...properties } = resolved;
    return { ...properties, ...value, type: resolved.type ?? '' };
  }
  validateDefaults(value: CsnNode, path: string): void {
    const effective = this.effective(value, path);
    const defaultValue = node(effective.default);
    if (typeof defaultValue['#'] === 'string' && !Object.hasOwn(dictionary(effective.enum), defaultValue['#'])) sqlError(`Unknown enum symbol ${defaultValue['#']}`, `${path}.default`);
    for (const [key, member] of Object.entries(dictionary(value.elements))) this.validateDefaults(member, `${path}.elements.${key}`);
    if (value.items) this.validateDefaults(node(value.items), `${path}.items`);
    for (const [key, member] of Object.entries(dictionary(value.params))) this.validateDefaults(member, `${path}.params.${key}`);
    if (value.returns) this.validateDefaults(node(value.returns), `${path}.returns`);
  }
}
