import { DuplicateDefinitionError } from '../errors.ts';
import type { CSN, CsnNode, Json } from './types.ts';
import { fail } from '../diagnostics.ts';

const object = (value: unknown): CsnNode => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as CsnNode : {};
const members = (value: unknown) => object(value) as Record<string, CsnNode>;

/** Rename generated composition backlinks in an isolated downstream view.
 * Explicit associations, including ones named up_, are never renamed.
 */
export function downstreamNames(input: CSN): CSN {
  const mappings = new Map<string, string>();
  for (const [parent, definition] of Object.entries(input.definitions)) {
    for (const [field, composition] of Object.entries(members(definition.elements))) {
      const child = composition.target;
      if (composition.type !== 'cds.Composition' || !composition.targetAspect || child !== parent + '.' + field) continue;
      const on = composition.on;
      if (!Array.isArray(on) || on.length !== 3 || on[1] !== '=') continue;
      const ref = object(on[0]).ref, self = object(on[2]).ref;
      if (!Array.isArray(ref) || ref.length !== 2 || ref[0] !== field || ref[1] !== 'up_' ||
          !Array.isArray(self) || self.length !== 1 || self[0] !== '$self') continue;
      const elements = members(input.definitions[child]?.elements);
      const backlink = elements.up_;
      if (backlink?.type !== 'cds.Association' || backlink.target !== parent || backlink.key !== true || backlink.notNull !== true) continue;
      const name = parent.split('.').at(-1)!.toLowerCase();
      if (name === 'up_') continue;
      if (Object.hasOwn(elements, name)) fail(DuplicateDefinitionError, `Generated downstream parent association ${name} conflicts with an element in ${child}`, {file:'<csn>',offset:0,line:1,column:1});
      mappings.set(child, name);
    }
  }
  if (!mappings.size) return input;
  const csn = structuredClone(input);
  function effective(node: CsnNode, seen = new Set<string>()): CsnNode {
    const type = node.type;
    if (typeof type !== 'string' || type.startsWith('cds.') || seen.has(type) || !input.definitions[type]) return node;
    return {...effective(input.definitions[type], new Set(seen).add(type)), ...node};
  }
  // Resolve paths against the original CSN, so nested composite keys follow
  // each association to the correct parent rather than replacing up_ globally.
  function path(ref: Json, owner: string, absolute = false): Json {
    if (!Array.isArray(ref) || ref.some(p => typeof p !== 'string')) return ref;
    let current = input.definitions[owner] ?? {}, entity = owner;
    return ref.map((part, index) => {
      const name = String(part);
      if (index === 0 && name === '$self') return name;
      if (index === 0 && absolute && Object.hasOwn(input.definitions, name)) {
        entity = name; current = input.definitions[name]; return name;
      }
      const renamed = name === 'up_' ? mappings.get(entity) ?? name : name;
      const member = effective(members(current.elements)[name] ?? {});
      if (typeof member.target === 'string') {
        entity = member.target; current = input.definitions[entity] ?? {};
      } else {
        entity = ''; current = member;
      }
      return renamed;
    });
  }
  function expressions(value: Json, owner: string): void {
    if (Array.isArray(value)) { value.forEach(v => expressions(v, owner)); return; }
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value.ref)) value.ref = path(value.ref, owner);
    for (const [key, child] of Object.entries(value)) {
      if (key !== 'ref' && !key.startsWith('@')) expressions(child, owner);
    }
  }
  function walk(node: CsnNode, owner: string, root = false): void {
    if (node.type && typeof node.type === 'object' && !Array.isArray(node.type) && node.type.ref) node.type.ref = path(node.type.ref, owner, true);
    if (typeof node.target === 'string' && Array.isArray(node.keys)) {
      for (const key of node.keys) {
        const entry = object(key);
        if (entry.ref) entry.ref = path(entry.ref, node.target);
      }
    }
    for (const key of ['on','value','default']) if (node[key]) expressions(node[key], owner);
    if (root) {
      for (const [annotation, value] of Object.entries(node)) {
        if (!annotation.startsWith('@assert.unique.') || !Array.isArray(value)) continue;
        for (const item of value) {
          const entry = object(item);
          if (typeof entry['='] === 'string') entry['='] = (path(entry['='].split('.'), owner) as string[]).join('.');
          if (entry.ref) entry.ref = path(entry.ref, owner);
        }
      }
    }
    if (node.elements) {
      const fields = members(node.elements);
      for (const field of Object.values(fields)) walk(field, owner);
      const name = root ? mappings.get(owner) : undefined;
      if (name) node.elements = Object.fromEntries(Object.entries(fields).map(([field, value]) => [field === 'up_' ? name : field, value]));
    }
    if (node.items) walk(object(node.items), owner);
    if (node.targetAspect && typeof node.targetAspect === 'object') walk(object(node.targetAspect), owner);
    for (const param of Object.values(members(node.params))) walk(param, owner);
    if (node.returns) walk(object(node.returns), owner);
  }
  for (const [owner, definition] of Object.entries(csn.definitions)) walk(definition, owner, true);
  return csn;
}
