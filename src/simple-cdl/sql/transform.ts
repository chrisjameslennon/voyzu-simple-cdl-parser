import { downstreamNames } from '../csn/downstream-names.ts';
import type { CSN, CsnNode } from '../csn/types.ts';
import type { Column, Relation, RelationalModel, SqlOptions } from './types.ts';
import { SqlResolver } from './resolver.ts';
import { databaseName, identifierKey } from './identifiers.ts';
import { dictionary, node, reference, sqlError } from './validator.ts';
import {associationPairs} from './association.ts';

export function transform(csn: CSN, options: SqlOptions): RelationalModel {
  if (!options.sapCompatibility) csn = downstreamNames(csn);
  const nameKey = options.sapCompatibility ? (name: string) => name.toLowerCase() : identifierKey;
  const resolver = new SqlResolver(csn);
  for (const [name, value] of Object.entries(csn.definitions)) resolver.validateDefaults(value, `$.definitions.${name}`);
  const relations = new Map<string, Relation>();
  const names = new Map<string, string>();
  for (const [name, definition] of Object.entries(csn.definitions)) {
    if (definition.kind !== 'entity') continue;
    const dbName = databaseName(name), key = nameKey(dbName);
    if (names.has(key)) sqlError(`Database name conflicts with ${names.get(key)}`, name);
    names.set(key, name);
    relations.set(name, { sourceName: name, name: dbName, columns: [], foreignKeys: [], unique: [] });
  }
  function flatten(value: CsnNode, path: string[], name: string, owner: string, key = false, required = false, chain = new Set<CsnNode>(), collectConstraints = true): Column[] {
    if (chain.has(value)) sqlError('Cyclic structured or association key', `${owner}.${path.join('.')}`);
    const nextChain = new Set(chain).add(value);
    const effective = resolver.effective(value, `${owner}.${path.join('.')}`);
    if (effective.virtual === true) return [];
    const identity = options.sapCompatibility ? undefined : effective['@simplecdl.persistence.identity'];
    if (identity !== undefined && typeof identity !== 'boolean') sqlError('Identity annotation must be boolean', `${owner}.${path.join('.')}`);
    if (identity === true) {
      if (effective.elements || effective.items || !['cds.Integer', 'cds.Integer16', 'cds.Integer32', 'cds.Integer64', 'cds.UInt8'].includes(String(effective.type))) {
        sqlError('Identity requires a scalar integer element', `${owner}.${path.join('.')}`);
      }
      if (effective.default !== undefined || effective.value !== undefined) sqlError('Identity cannot be combined with a default or calculation', `${owner}.${path.join('.')}`);
    }
    const isKey = key || value.key === true, notNull = isKey || (value.notNull === undefined ? required : value.notNull === true);
    if (effective.elements) return Object.entries(dictionary(effective.elements)).flatMap(([part, child]) => flatten(child, [...path, part], `${name}_${part}`, owner, isKey, notNull, nextChain, collectConstraints));
    if (effective.type === 'cds.Composition') return [];
    if (effective.type === 'cds.Association') {
      if (typeof effective.target !== 'string') sqlError('Association target must be an entity name', owner);
      const associationTarget = resolver.definition(effective.target);
      const owningComposition = Object.entries(dictionary(associationTarget.elements)).find(([compositionName, e]) =>
        e.type === 'cds.Composition' && e.target === owner && Array.isArray(e.on) &&
        e.on.some(p => Array.isArray(node(p).ref) && (node(p).ref as string[]).join('.') === [compositionName, ...path].join('.')))?.[1];
      const integrity = effective['@assert.integrity'] ?? owningComposition?.['@assert.integrity'];
      const policy = typeof integrity === 'string' ? integrity.toUpperCase() : integrity;
      // SAP 7.2.1 permits explicit DB integrity even without global database enforcement.
      const databaseIntegrity = (options.sapCompatibility === true && policy === 'DB') ||
        ((options.integrity ?? 'database') === 'database' && policy !== false && policy !== 'RT');
      // Cascade follows composition ownership, never a custom annotation.
      const cascade = !!owningComposition;
      if (effective.on) {
        const pairs=associationPairs(csn,owner,path,effective);
        const relation=relations.get(owner);
        if(databaseIntegrity&&relation&&collectConstraints)relation.foreignKeys.push({name:`c__${databaseName(owner)}_${name}`,columns:pairs.map(p=>p.local),target:databaseName(String(effective.target)),targetColumns:pairs.map(p=>p.target),cascade});
        return [];
      }
      if (typeof effective.target !== 'string') sqlError('Association target must be an entity name', owner);
      const targetName = effective.target, target = resolver.definition(targetName);
      if (target.kind !== 'entity') sqlError(`${targetName} is not an entity`, owner);
      if (!Array.isArray(effective.keys) || !effective.keys.length) sqlError('Managed association requires target keys', `${owner}.${path.join('.')}`);
      const columns: Column[] = [], targetColumns: string[] = [];
      for (const raw of effective.keys) {
        const ref = reference(raw, `${owner}.${path.join('.')}.keys`);
        let member = target;
        for (const step of ref) {
          member = dictionary(resolver.effective(member, targetName).elements)[step];
          if (!member) sqlError(`Unknown target key ${ref.join('.')}`, owner);
        }
        const targetKeyColumns = flatten(member, ref, ref.join('_'), targetName, false, false, nextChain, false);
        for (const column of targetKeyColumns) {
          const suffix = typeof node(raw).as === 'string' ? String(node(raw).as) + column.name.slice(ref.join('_').length) : column.name;
          columns.push({ ...column, name: `${name}_${suffix}`, path: [...path, ...column.path], key: isKey, notNull, identity: false, default: undefined, value: undefined });
          targetColumns.push(column.name);
        }
      }
      const relation = relations.get(owner);
      // Key traversal can visit another entity; only attach constraints for its own declared association.
      if (databaseIntegrity && relation && collectConstraints) {
        relation.foreignKeys.push({ name: `c__${databaseName(owner)}_${name}`, columns: columns.map(c => c.name), target: databaseName(targetName), targetColumns, cascade });
      }
      return columns;
    }
    let defaultValue = effective.default ? { ...node(effective.default) } : undefined;
    if (defaultValue && typeof defaultValue['#'] === 'string') {
      const symbol = dictionary(effective.enum)[defaultValue['#']];
      defaultValue = { val: symbol.val ?? defaultValue['#'] };
    }
    return [{ name, path, type: effective, key: isKey, notNull, identity: identity === true, ...(defaultValue ? { default: defaultValue } : {}), ...(effective.value ? { value: node(effective.value) } : {}) }];
  }
  for (const [name, relation] of relations) {
    const definition = resolver.definition(name);
    for (const [elementName, element] of Object.entries(dictionary(definition.elements))) relation.columns.push(...flatten(element, [elementName], elementName, name));
    const used = new Set<string>();
    for (const column of relation.columns) {
      const key = nameKey(column.name);
      if (used.has(key)) sqlError(`Flattened column ${column.name} is duplicated`, name);
      used.add(key);
    }
    if (!relation.columns.length) sqlError('Entity has no persisted columns', name);
    for (const [annotation, value] of Object.entries(definition)) {
      if (!annotation.startsWith('@assert.unique.')) continue;
      if (!Array.isArray(value)) sqlError('Unique constraint must contain reference paths', name);
      const columns = value.flatMap(raw => {
        const parts = typeof node(raw)['='] === 'string' ? String(node(raw)['=']).split('.') : reference(raw, annotation);
        const matching = relation.columns.filter(c => parts.every((part, i) => c.path[i] === part));
        if (!matching.length) sqlError(`Unknown unique column ${parts.join('.')}`, name);
        return matching.map(c => c.name);
      });
      relation.unique.push({ name: `${relation.name}_${annotation.slice('@assert.unique.'.length)}`, columns });
    }
  }
  for (const [name, relation] of relations) {
    const definition = resolver.definition(name);
    if (!definition.projection) continue;
    const projection = node(definition.projection);
    if (Object.keys(projection).some(k => !['from','columns','excluding'].includes(k))) sqlError('Unsupported projection clause', name);
    const from = reference(projection.from, `${name}.projection.from`);
    if (from.length !== 1 || !relations.has(from[0])) sqlError('Projection source must be a persisted entity', name);
    const source = relations.get(from[0])!;
    if (projection.columns && (!Array.isArray(projection.columns) || projection.columns.some(c => c !== '*' && (Object.keys(node(c)).some(k => k !== 'ref') || reference(c, name).length !== 1)))) sqlError('Projection expressions and aliases are excluded', name);
    const selected = projection.columns as ('*' | CsnNode)[] | undefined;
    const excluded = projection.excluding as string[] | undefined;
    const names = (selected ?? ['*']).flatMap(c => c === '*' ? Object.keys(dictionary(resolver.definition(from[0]).elements)) : reference(c, name));
    const alias = typeof node(projection.from).as === 'string' ? String(node(projection.from).as) : from[0].split('.').at(-1)! + '_0';
    const joins: NonNullable<Relation['projection']>['joins'] = [];
    const joinedPaths = new Map<string, string>();
    function rewriteExpression(value: CsnNode, current: Relation, currentAlias: string, active: Set<Column>): CsnNode {
      if (value.ref) return resolvePath(reference(value, name), current, currentAlias, active);
      if (Array.isArray(value.xpr)) return { xpr: value.xpr.map(p => typeof p === 'string' ? p : rewriteExpression(node(p), current, currentAlias, active)) };
      return { ...value };
    }
    function resolvePath(parts: string[], current: Relation, currentAlias: string, active: Set<Column>): CsnNode {
      if (parts[0] === '$self') parts = parts.slice(1);
      const column = current.columns.find(c => c.path.join('.') === parts.join('.'));
      if (column) {
        if (column.value && column.value.stored !== true) {
          if (active.has(column)) sqlError('Cyclic calculated element', name);
          return rewriteExpression(column.value, current, currentAlias, new Set(active).add(column));
        }
        return { ref: [currentAlias, column.name] };
      }
      const association = dictionary(resolver.definition(current.sourceName).elements)[parts[0]];
      if (association?.type !== 'cds.Association' || typeof association.target !== 'string' || parts.length < 2) sqlError(`Unknown expression path ${parts.join('.')}`, name);
      const target = relations.get(association.target)!;
      const joinKey = currentAlias + '.' + parts[0];
      let joinAlias = joinedPaths.get(joinKey);
      if (!joinAlias) {
        joinAlias = parts[0] + '_' + (joins.length + 1);
        const pairs = target.columns.filter(c => c.key).map(c => {
          const local = current.columns.find(l => l.path.join('.') === [parts[0], ...c.path].join('.'));
          if (!local) sqlError(`Missing foreign key for ${parts[0]}`, name);
          return { left: [currentAlias, local.name], right: [joinAlias!, c.name] };
        });
        joins.push({ source: target.sourceName, alias: joinAlias, pairs }); joinedPaths.set(joinKey, joinAlias);
      }
      return resolvePath(parts.slice(1), target, joinAlias, active);
    }
    const viewColumns = names.filter(n => !excluded?.includes(n)).flatMap(n => {
      const sourceElement = resolver.effective(dictionary(resolver.definition(from[0]).elements)[n] ?? {}, name);
      if (sourceElement.virtual === true) return [];
      if (sourceElement.type === 'cds.Association' || sourceElement.type === 'cds.Composition') sqlError('Publishing associations in projections is excluded', name);
      const matching = source.columns.filter(c => c.path[0] === n);
      if (!matching.length) sqlError(`Unknown projection column ${n}`, name);
      return matching.map(c => ({ source: c.name, name: c.name, ...(c.value && c.value.stored !== true ? { expression: resolvePath(c.path, source, alias, new Set()) } : {}) }));
    });
    if (!viewColumns.length) sqlError('Projection selects no columns', name);
    relation.projection = { source: from[0], alias, columns: viewColumns, joins };
    relation.foreignKeys = [];
  }
  return { relations };
}
