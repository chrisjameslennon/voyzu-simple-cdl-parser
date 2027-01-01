import { downstreamNames } from '../csn/downstream-names.ts';
import { entityScope } from '../csn/scope.ts';
// Domain mapping ported from Voyzu's effective-CSN codegen and adapted to inferred CSN.
import type { CSN, CsnNode, Json } from '../csn/types.ts';
import { TypeScriptGenerationError, InvalidCsnImportError } from '../errors.ts';
import type { ErrorClass } from '../diagnostics.ts';
import { type Diagnostic  } from '../diagnostics.ts';
import { entityTransportFlags, transportFlags } from './annotations.ts';

export interface ContractOptions { additionalProperties?: boolean; onDiagnostic?: (diagnostic: Diagnostic) => void }
export interface Field { name: string; shape: Shape; required: boolean; nullable: boolean; readonly: boolean; node: CsnNode }
export type Shape = { node: CsnNode } & (
  | { kind: 'object'; fields: Field[] }
  | { kind: 'ref'; name: string; constraint?: Shape }
  | { kind: 'array'; item: Shape }
  | { kind: 'enum'; values: (string | number | boolean | null)[] }
  | { kind: 'scalar'; type: string }
  | { kind: 'void' }
);
export interface Declaration { name: string; symbol: string; shape: Shape; node: CsnNode }
export interface Operation { name: string; symbol: string; owner?: string; params?: Declaration; returns: Declaration; node: CsnNode }
export interface ContractModel { declarations: Declaration[]; operations: Operation[]; options: ContractOptions; diagnostics?: Diagnostic[] }
export const object = (value: unknown): CsnNode => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as CsnNode : {};
export const members = (value: unknown): Record<string, CsnNode> => object(value) as Record<string, CsnNode>;
export const hasNullEnum = (node: CsnNode): boolean => Object.values(members(node.enum)).some(member => member.val === null);
export function contractError(message: string, ErrorType: ErrorClass = TypeScriptGenerationError): never {
  throw new ErrorType(message);
}
const scalarTypes = new Set(['Boolean','String','LargeString','UUID','Date','Time','Timestamp','Integer','Double','Map']);
const constraints = ['length','precision','scale','dimension','@assert.range','@assert.format','@simplecdl.transport.format','enum'];
export function identifier(value: string): string {
  const result = value.replace(/[^A-Za-z0-9_$]/g, '_').replace(/^./, c => c.toUpperCase());
  return /^[A-Za-z_$]/.test(result) ? result : '_' + result;
}
export const property = (name: string) => name === '__proto__' ? '["__proto__"]' : JSON.stringify(name);
export function docComment(doc: Json | undefined, indent = ''): string {
  if (typeof doc !== 'string' || !doc) return '';
  return `${indent}/** ${doc.replaceAll('*/', '* /').replace(/\r?\n/g, '\n' + indent + ' * ')} */\n`;
}

export function buildContractModel(csn: CSN, options: ContractOptions = {}, ErrorType: ErrorClass = TypeScriptGenerationError): ContractModel {
  const contractError = (message: string): never => { throw new ErrorType(message); };
  const diagnostics: Diagnostic[] = [];
  const warned = new Set<string>();
  csn = downstreamNames(entityScope(csn));
  const definitions = csn.definitions;
  if (!definitions || csn.$version !== '2.0') throw new InvalidCsnImportError('Expected resolved CSN 2.0 with definitions.');
  const publicName = (name: string): string => name;
  const names = Object.keys(definitions).sort();
  const depths = new Map(names.map(name => [name, 1]));
  const candidates = () => new Map(names.map(name => [name, name.split('.').slice(-depths.get(name)!).map(identifier).join('')]));
  let symbols = candidates();
  while (true) {
    const groups = new Map<string, string[]>();
    for (const [name, symbol] of symbols) groups.set(symbol, [...groups.get(symbol) ?? [], name]);
    let changed = false;
    for (const group of groups.values()) if (group.length > 1) for (const name of group) {
      if (depths.get(name)! < name.split('.').length) { depths.set(name, depths.get(name)! + 1); changed = true; }
    }
    if (!changed) break;
    symbols = candidates();
  }
  // Reserve generated support/export names as well as both TypeScript naming forms.
  const used = new Set(['Type','Format','ModelSchemas','registerFormats']);
  function allocate(preferred: string): string {
    let symbol = preferred;
    let index = 2;
    const variants = (s: string) => [s, `I${s}`, `${s}Schema`];
    while (variants(symbol).some(s => used.has(s))) symbol = preferred + index++;
    variants(symbol).forEach(s => used.add(s));
    return symbol;
  }
  for (const name of names) symbols.set(name, allocate(symbols.get(name)!));
  const declarations: Declaration[] = [];
  const operations: Operation[] = [];

  function dereferenceType(input: CsnNode, visiting = new Set<string>()): CsnNode {
    if (typeof input.type !== 'object' || input.type === null) return input;
    const parts = object(input.type).ref;
    if (!Array.isArray(parts) || parts.some(p => typeof p !== 'string')) contractError('Unsupported type-of reference.');
    const ref = parts as string[];
    const key = ref.join(':');
    if (visiting.has(key)) contractError(`Circular type-of reference ${key}.`);
    const next = new Set(visiting).add(key);
    let target = definitions[ref[0]];
    for (const segment of ref.slice(1)) {
      const resolved = effective(target ?? {}, next);
      const container = typeof resolved.target === 'string' ? definitions[resolved.target] : resolved;
      target = members(object(container.items ?? container).elements)[segment];
    }
    if (!target) contractError(`Unknown type-of reference ${key}.`);
    const inherited = { ...effective(target, next) };
    delete inherited.key; delete inherited.kind; delete inherited.value; delete inherited.$calc;
    const local = { ...input }; delete local.type;
    return { ...inherited, ...local };
  }
  function effective(input: CsnNode, visiting = new Set<string>()): CsnNode {
    const node = dereferenceType(input, visiting);
    if (typeof node.type !== 'string' || node.type.startsWith('cds.')) return node;
    if (visiting.has(node.type)) contractError(`Circular named type ${node.type}.`);
    const base = definitions[node.type];
    if (!base) contractError(`Unknown type ${node.type}.`);
    const inherited = { ...effective(base, new Set(visiting).add(node.type)) };
    // Downstream contracts inherit type documentation unless the field overrides it.
    // This is an effective view only; the SAP-compatible CSN remains untouched.
    delete inherited.key; delete inherited.kind;
    return { ...inherited, ...node, type: inherited.type ?? node.type };
  }
  function fields(elements: Json | undefined, owner: string): Field[] {
    return Object.entries(members(elements)).filter(([, node]) => !node['@odata.foreignKey4']).map(([name, node]) => {
      const resolved = effective(node);
      const entityDeniesWrite = definitions[owner]?.kind === 'entity' && definitions[owner]['@simplecdl.transport.deny.write'] === true;
      const flags = transportFlags(resolved, `${owner}.${name}`);
      return { name, node: resolved, shape: shape(node, `${owner}.${name}`), required: false, nullable: !entityDeniesWrite && flags.nullable, readonly: flags.computed || flags.immutable };
    });
  }
  function shape(input: CsnNode, owner: string, expand = false): Shape {
    const node = dereferenceType(input);
    const resolved = effective(node);
    const format = resolved['@simplecdl.transport.format'];
    if (format !== undefined && (format !== 'email' || !['cds.String','cds.LargeString'].includes(String(resolved.type)) || resolved.items || resolved.elements)) {
      contractError(`${owner}: @simplecdl.transport.format supports 'email' on String or LargeString only.`);
    }
    if (!expand && typeof node.type === 'string' && !node.type.startsWith('cds.')) {
      const name = publicName(node.type);
      const base = effective(definitions[node.type]);
      const hasConstraint = constraints.some(key => Object.hasOwn(node, key) && JSON.stringify(node[key]) !== JSON.stringify(base[key]));
      return { kind: 'ref', name, node: resolved, ...(hasConstraint ? { constraint: shape(resolved, owner, true) } : {}) };
    }
    if (resolved.items) return { kind: 'array', item: shape(object(resolved.items), owner + '.item'), node: resolved };
    if (resolved.elements) return { kind: 'object', fields: fields(resolved.elements, owner), node: resolved };
    if (resolved.type === 'cds.Association' || resolved.type === 'cds.Composition') {
      let target: Shape;
      if (typeof resolved.target === 'string') target = { kind: 'ref', name: publicName(resolved.target), node: {} };
      else if (typeof resolved.targetAspect === 'string') target = { kind: 'ref', name: resolved.targetAspect, node: {} };
      else if (resolved.targetAspect) target = shape(object(resolved.targetAspect), owner + '.child');
      else return contractError(`Missing relationship target at ${owner}.`);
      const cardinality = object(resolved.cardinality);
      return cardinality.max === '*' || Number(cardinality.max) > 1 ? { kind: 'array', item: target, node: resolved } : { ...target, node: resolved };
    }
    const type = String(resolved.type ?? '').replace(/^cds\./, '');
    if (!scalarTypes.has(type)) {
      const key = `${owner}:${type}`;
      if (!warned.has(key)) {
        warned.add(key);
        const diagnostic: Diagnostic = {code: 'unsupported-contract-type', severity: 'warning',
          message: `${resolved.type} at ${owner} is not supported in contracts; using a string transport value.`,
          span: {file: '<csn>', offset: 0, line: 1, column: 1}};
        diagnostics.push(diagnostic);
        options.onDiagnostic?.(diagnostic);
      }
      return {kind: 'scalar', type: 'Unsupported', node: resolved};
    }
    if (resolved.enum) {
      const values = Object.entries(members(resolved.enum)).map(([key, value]) => {
        let literal = Object.hasOwn(value, 'val') ? value.val : key;
        if (resolved.type === 'cds.Integer64' || resolved.type === 'cds.Int64') literal = String(literal);
        if (literal !== null && !['string','number','boolean'].includes(typeof literal)) contractError(`Invalid enum value at ${owner}.${key}.`);
        if (typeof literal === 'string' && !literal.trim()) contractError(`Empty or whitespace-only enum value at ${owner}.${key}.`);
        return literal as string | number | boolean | null;
      });
      if (!values.length) contractError(`Empty enum at ${owner}.`);
      return { kind: 'enum', values, node: resolved };
    }
    return { kind: 'scalar', type, node: resolved };
  }
  for (const name of names) {
    const node = definitions[name];
    if (['context','annotation','action','function'].includes(String(node.kind))) continue;
    if (node.kind === 'entity') entityTransportFlags(node, name);
    declarations.push({ name, symbol: symbols.get(name)!, shape: shape(node, name), node });
  }
  function addOperation(name: string, node: CsnNode, owner?: string) {
    const symbol = symbols.get(name) ?? allocate(name.split('.').map(identifier).join(''));
    const params = node.params && Object.keys(members(node.params)).length ? { name: name + '.params', symbol: allocate(symbol + 'Params'), shape: { kind: 'object' as const, fields: fields(node.params, name + '.params'), node: {} }, node: {} } : undefined;
    const returns: Declaration = { name: name + '.returns', symbol: allocate(symbol + 'Result'), shape: node.returns ? shape(object(node.returns), name + '.returns') : { kind: 'void', node: {} }, node: object(node.returns) };
    if (params) declarations.push(params);
    declarations.push(returns);
    operations.push({ name, symbol, owner, params, returns, node });
  }
  for (const name of names) {
    const node = definitions[name];
    if (['action','function'].includes(String(node.kind))) addOperation(name, node);
    for (const [op, value] of Object.entries(members(node.actions))) addOperation(`${name}.${op}`, value, name);
  }
  for (const declaration of declarations) visitShape(declaration.shape, s => {
    if (s.kind === 'ref' && !declarations.some(d => d.name === s.name)) contractError(`Missing contract definition ${s.name}.`);
  });
  return referencedContracts({ declarations, operations, options, diagnostics }, undefined, ErrorType);
}

/** Inheritance is already flattened; only actual shape references need exports. */
export function referencedContracts(model: ContractModel, roots?: readonly string[], ErrorType: ErrorClass = TypeScriptGenerationError): ContractModel {
  const contractError = (message: string): never => { throw new ErrorType(message); };
  const byName = new Map(model.declarations.map(declaration => [declaration.name, declaration]));
  const included = new Set<string>();
  function include(name: string): void {
    if (included.has(name)) return;
    const declaration = byName.get(name);
    if (!declaration) return contractError(`Missing contract definition ${name}.`);
    included.add(name);
    visitShape(declaration.shape, shape => {
      if (shape.kind === 'ref') include(shape.name);
    });
  }
  for (const declaration of model.declarations) if (declaration.node.kind === 'entity' && (!roots || roots.includes(declaration.name))) include(declaration.name);
  for (const operation of model.operations) {
    if (operation.params) include(operation.params.name);
    include(operation.returns.name);
  }
  return { ...model, declarations: model.declarations.filter(declaration => included.has(declaration.name)) };
}

export function visitShape(shape: Shape, visit: (shape: Shape) => void): void {
  visit(shape);
  if (shape.kind === 'object') shape.fields.forEach(f => visitShape(f.shape, visit));
  if (shape.kind === 'array') visitShape(shape.item, visit);
  if (shape.kind === 'ref' && shape.constraint) visitShape(shape.constraint, visit);
}
