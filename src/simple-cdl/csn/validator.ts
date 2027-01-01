import { isSupportedDefinition, isSupportedBuiltinType } from './supported.ts';
import type { InferredCSN, CsnNode, CsnElement, Json } from './types.ts';
import { InvalidCsnImportError, UnsupportedDefinitionError, UnsupportedFeatureError, UnsupportedTypeError } from '../errors.ts';

const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
function invalidCsn(message: string, path: string): never { throw new InvalidCsnImportError(`${path}: ${message}`); }
function unsupportedDefinition(message: string, path: string): never { throw new UnsupportedDefinitionError(`${path}: ${message}`); }
function unsupportedFeature(message: string, path: string): never { throw new UnsupportedFeatureError(`${path}: ${message}`); }
export function node(value: unknown): CsnNode {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as CsnNode : {};
}
export function dictionary(value: unknown): Record<string, CsnNode> { return node(value) as Record<string, CsnNode>; }
export function reference(value: Json | undefined, path: string): string[] {
  const ref = node(value).ref;
  if (!Array.isArray(ref) || !ref.length || ref.some(p => typeof p !== 'string')) invalidCsn('Expected a nonempty string reference path', path);
  return ref as string[];
}
export function validateCsn(value: unknown): asserts value is InferredCSN {
  const csn = node(value);
  if (csn.$version !== '2.0') invalidCsn('Expected CSN format 2.0', '$.$version');
  if (!csn.definitions || typeof csn.definitions !== 'object' || Array.isArray(csn.definitions)) invalidCsn('Expected definitions dictionary', '$.definitions');
  for (const [name, d] of Object.entries(dictionary(csn.definitions))) {
    const path = `$.definitions.${name}`;
    if (!d || typeof d !== 'object' || Array.isArray(d)) invalidCsn('Expected definition object', path);
    if (typeof d.kind !== 'string') invalidCsn('Expected definition kind', path);
    if (!isSupportedDefinition(d.kind)) unsupportedDefinition(`Definition kind '${d.kind}' is not supported by Simple CDL.`, path);
    if (d.query) unsupportedFeature('Only Simple CDL projections are supported', path);
    if (['entity','aspect'].includes(d.kind) && !isRecord(d.elements)) invalidCsn('Expected elements dictionary', path);
    walk(d, path);
  }
}
function walk(d: CsnNode, path: string): void {
  if (!d || typeof d !== 'object' || Array.isArray(d)) invalidCsn('Expected member object', path);
  if (typeof d.type === 'string' && d.type.startsWith('cds.') && !['cds.Association','cds.Composition'].includes(d.type) && !isSupportedBuiltinType(d.type.slice(4))) throw new UnsupportedTypeError(`${path}: Data type '${d.type}' is not supported by Simple CDL.`);
  if (d.type !== undefined && typeof d.type !== 'string') reference(d.type, `${path}.type`);
  if (d.type === 'cds.Association' && node(d.cardinality).max === '*') unsupportedFeature('To-many associations are excluded', path);
  for (const field of ['key','notNull','virtual']) if (d[field] !== undefined && typeof d[field] !== 'boolean') invalidCsn(`Expected boolean ${field}`, path);
  for (const field of ['length','precision','scale']) if (d[field] !== undefined && (typeof d[field] !== 'number' || !Number.isSafeInteger(d[field]) || Number(d[field]) < 0)) invalidCsn(`Invalid ${field}`, path);
  if (d.target !== undefined && typeof d.target !== 'string') invalidCsn('Expected relationship target name', path);
  if (d.type === 'cds.Association' && typeof d.target !== 'string') invalidCsn('Expected association target', path);
  if (d.type === 'cds.Composition' && d.target === undefined && d.targetAspect === undefined) invalidCsn('Expected composition target or target aspect', path);
  if (d.cardinality !== undefined && !isRecord(d.cardinality)) invalidCsn('Expected cardinality object', path);
  if (d.keys !== undefined) {
    if (!Array.isArray(d.keys)) invalidCsn('Expected keys array', path);
    d.keys.forEach((key,i) => reference(key,`${path}.keys[${i}]`));
  }
  if (d.on !== undefined && !Array.isArray(d.on)) invalidCsn('Expected ON expression array', path);
  if (d.projection !== undefined) {
    if (!isRecord(d.projection)) invalidCsn('Expected projection object', path);
    const projection = node(d.projection);
    if (Object.keys(projection).some(k => !['from','columns','excluding'].includes(k))) unsupportedFeature('Unsupported projection clause', path);
    reference(projection.from,`${path}.projection.from`);
    if (projection.columns !== undefined) {
      if (!Array.isArray(projection.columns)) invalidCsn('Expected projection columns array', path);
      projection.columns.forEach((column,i) => { if (column !== '*') {
        if (isRecord(column) && Object.keys(column).some(k => k !== 'ref')) unsupportedFeature('Projection aliases and expressions are excluded', path);
        reference(column,`${path}.projection.columns[${i}]`);
      } });
    }
    if (projection.excluding !== undefined && (!Array.isArray(projection.excluding) || projection.excluding.some(x => typeof x !== 'string'))) invalidCsn('Expected projection excluding names', path);
  }
  for (const field of ['elements','params','enum']) {
    if (d[field] !== undefined && (d[field] === null || typeof d[field] !== 'object' || Array.isArray(d[field]))) invalidCsn(`Expected ${field} dictionary`, path);
    for (const [name, member] of Object.entries(dictionary(d[field]))) {
      const location = `${path}.${field}.${name}`;
      if (field !== 'enum') validateElement(member, location);
      else walk(member, location);
    }
  }
  for (const field of ['items','returns']) if (d[field] !== undefined) {
    const child = d[field];
    if (!child || typeof child !== 'object' || Array.isArray(child)) invalidCsn(`Expected ${field} object`, path);
    validateElement(child, `${path}.${field}`);
  }
  if (d.targetAspect !== undefined && typeof d.targetAspect !== 'string') {
    if (!d.targetAspect || typeof d.targetAspect !== 'object' || Array.isArray(d.targetAspect)) invalidCsn('Expected target aspect name or object', path);
    walk(d.targetAspect, `${path}.targetAspect`);
  }
  for (const [key, value] of Object.entries(d)) if (key.startsWith('@') && !key.startsWith('@assert.unique.')) annotation(value, `${path}.${key}`);
}
/** A completed element must have a type, structured body or array item. */
export function validateElement(value: unknown, path: string): asserts value is CsnElement {
  if (!isRecord(value)) invalidCsn('Expected element object', path);
  const element = node(value);
  if (element.type === undefined && element.elements === undefined && element.items === undefined) invalidCsn('Expected element type, elements or items', path);
  walk(element, path);
}
function annotation(value: Json, path: string): void {
  if (Array.isArray(value)) { value.forEach((v, i) => annotation(v, `${path}[${i}]`)); return; }
  if (value && typeof value === 'object') {
    if (Object.hasOwn(value, 'xpr') || Object.hasOwn(value, '=')) unsupportedFeature('Annotation expressions are excluded', path);
    for (const [key, child] of Object.entries(value)) annotation(child, `${path}.${key}`);
  }
}
