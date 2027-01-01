import { validateElement } from '../csn/validator.ts';
import { recognisedBuiltinTypes, isSupportedBuiltinType, isSupportedDefinition } from '../csn/supported.ts';
import { UnsupportedTypeError } from '../errors.ts';
import { DuplicateDefinitionError, ImportError, UnresolvedReferenceError, InvalidDefinitionError, UnsupportedFeatureError, CircularReferenceError } from '../errors.ts';
import type { AnnotationValue, Declaration, SourceFileAst, TypeExpression } from '../ast/nodes.ts';
import type { CsnNode, CsnDefinition, CsnProjection, CsnElement, Json } from '../csn/types.ts';
import { expressionCsn } from '../csn/expression.ts';
import { fail, type Diagnostic } from '../diagnostics.ts';
import type { Model, ResolvedDefinition } from './model.ts';
import { expressionReferences } from './validator.ts';
import { importIdentity } from './loader.ts';

interface Symbol { name: string; declaration: Declaration; source: SourceFileAst; scope: string }
const builtins = new Set<string>(recognisedBuiltinTypes);
const object = (value: Json | undefined): CsnNode => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const members = (value: Json | undefined): Record<string, CsnNode> => object(value) as Record<string, CsnNode>;
function inherited(value: CsnNode): CsnNode {
  const copy = structuredClone(value); delete copy.doc;
  for (const name of ['elements', 'params', 'enum']) if (copy[name]) copy[name] = Object.fromEntries(Object.entries(members(copy[name])).map(([key, member]) => [key, inherited(member)]));
  if (copy.items) copy.items = inherited(object(copy.items));
  return copy;
}
function annotations(declaration: Declaration): CsnNode {
  const result: CsnNode = {};
  function flatten(name: string, value: AnnotationValue) {
    if (value && typeof value === 'object' && !Array.isArray(value) && !('#' in value)) {
      for (const [key, child] of Object.entries(value)) flatten(`${name}.${key}`, child);
    } else {
      result[`@${name}`] = value;
    }
  }
  for (const a of declaration.annotations) flatten(a.name, a.value);
  if (declaration.doc !== undefined) result.doc = declaration.doc;
  return result;
}
function metadata(node: CsnNode): CsnNode { return Object.fromEntries(Object.entries(node).filter(([key]) => key.startsWith('@'))); }

export function resolve(sources: SourceFileAst[]): Model {
  const symbols = new Map<string, Symbol>();
  const definitions = new Map<string, ResolvedDefinition>();
  const active = new Set<string>();
  const diagnostics: Diagnostic[] = [];
  const extensions: Symbol[] = [];
  const memberAnnotations = new Map<string, Declaration[]>();
  const extensionOrigins = new WeakMap<Declaration, Symbol>();
  const appendedIncludes = new Map<string, string[]>();
  function collect(declarations: Declaration[], source: SourceFileAst, scope: string): void {
    for (const declaration of declarations) {
      const name = scope ? `${scope}.${declaration.name}` : declaration.name;
      const symbol = { name, declaration, source, scope };
      if (declaration.kind === 'extend' || declaration.kind === 'annotate') { extensions.push(symbol); continue; }
      const previous = symbols.get(name);
      if (previous) fail(DuplicateDefinitionError, `Duplicate definition ${name}`, declaration.span, [previous.declaration.span]);
      symbols.set(name, symbol);
    }
  }
  for (const source of sources) collect(source.declarations, source, source.namespace ?? '');
  for (const source of sources) {
    const aliases = new Set<string>();
    for (const dependency of source.imports) for (const binding of dependency.bindings) {
      if (aliases.has(binding.alias)) fail(ImportError, `Duplicate import alias ${binding.alias}`, dependency.span);
      aliases.add(binding.alias);
      const targetFile = importIdentity(source.filename, dependency.from);
      const found = [...symbols.values()].some(s => s.source.filename === targetFile && (s.name === binding.name || s.name.startsWith(binding.name + '.')));
      if (!found) fail(ImportError, `${binding.name} is not defined by ${dependency.from}`, dependency.span);
    }
  }
  function lookup(name: string, context: Symbol): string {
    const first = name.split('.')[0];
    for (const dependency of context.source.imports) {
      const binding = dependency.bindings.find(b => b.alias === first);
      if (binding) { const resolved = binding.name + name.slice(first.length); if (symbols.has(resolved)) return resolved; fail(UnresolvedReferenceError, `Unknown imported reference ${name}`, context.declaration.span); }
    }
    for (const candidate of [context.scope && `${context.scope}.${name}`, context.source.namespace && `${context.source.namespace}.${name}`, name]) if (candidate && symbols.has(candidate)) return candidate;
    return fail(UnresolvedReferenceError, `Unknown reference ${name}`, context.declaration.span);
  }
  // Apply extensions to copies, preserving the original source AST.
  for (const extension of extensions) {
    const target = symbols.get(lookup(extension.declaration.name, extension))!;
    const declaration = structuredClone(target.declaration);
    declaration.annotations.push(...extension.declaration.annotations);
    if (extension.declaration.includes) {
      const added = extension.declaration.includes.map(n => lookup(n, extension));
      declaration.includes = [...declaration.includes ?? [], ...added];
      appendedIncludes.set(target.name, [...appendedIncludes.get(target.name) ?? [], ...added]);
    }
    if (extension.declaration.declarations) {
      if (extension.declaration.kind === 'annotate') memberAnnotations.set(target.name, [...memberAnnotations.get(target.name) ?? [], ...extension.declaration.declarations]);
      else {
        function rememberOrigin(d: Declaration): void {
          extensionOrigins.set(d, extension);
          for (const member of d.type?.elements ?? []) rememberOrigin(member);
        }
        extension.declaration.declarations.forEach(rememberOrigin);
        declaration.type = { ...declaration.type, elements: [...declaration.type?.elements ?? [], ...extension.declaration.declarations] };
      }
    }
    if (extension.declaration.projection) {
      if (!declaration.projection) fail(InvalidDefinitionError, 'Column extensions require a projection', extension.declaration.span);
      declaration.projection.columns = [...declaration.projection.columns ?? ['*'], ...extension.declaration.projection.columns ?? []];
    }
    target.declaration = declaration;
  }
  function effectiveBase(node: CsnNode, context: Symbol): CsnNode {
    if (typeof node.type === 'string' && !node.type.startsWith('cds.')) return effectiveBase({ ...build(node.type), ...node, type: build(node.type).type ?? '' }, context);
    return node;
  }
  const resolvingElementTypes = new Set<Declaration>();
  function typeNode(type: TypeExpression | undefined, context: Symbol, owner: Declaration): CsnNode {
    if (!type) return {};
    context = extensionOrigins.get(owner) ?? context;
    let node: CsnNode = {};
    if (type.items) {
      const item = typeNode(type.items, context, owner);
      for (const key of Object.keys(item)) if (key.startsWith('@') || key === 'default') delete item[key];
      node.items = item;
    }
    if (type.elements) node.elements = elementNodes(type.elements, context);
    if (type.relationship) {
      if (type.relationship === 'Association' && type.many) fail(UnsupportedFeatureError, 'Only to-one associations are supported', owner.span);
      node.type = `cds.${type.relationship}`;
      if (type.many) node.cardinality = { max: '*' };
      if (type.targetElements) node.targetAspect = { elements: elementNodes(type.targetElements, context) };
      else if (type.target) {
        const target = lookup(type.target, context), targetDeclaration = symbols.get(target)!.declaration;
        if (type.relationship === 'Composition' && targetDeclaration.kind === 'aspect') node.targetAspect = target;
        else { if (targetDeclaration.kind !== 'entity') fail(InvalidDefinitionError, `${target} is not an entity`, owner.span); node.target = target; }
      }
      if (type.on) { const expr = expressionCsn(type.on); node.on = expr.xpr ?? [expr]; }
    } else if (type.elementPath) {
      const targetName = type.localTypeOf ? context.name : lookup(type.name!, context);
      let target: CsnNode;
      if (targetName === context.name) {
        const element = context.declaration.type?.elements?.find(e => e.name === type.elementPath![0]);
        if (!element || element === owner) fail(UnresolvedReferenceError, `Unknown or cyclic element type ${type.elementPath.join('.')}`, owner.span);
        if (resolvingElementTypes.has(element)) fail(CircularReferenceError, `Cyclic element type ${element.name}`, owner.span);
        resolvingElementTypes.add(element);
        target = typeNode(element.type, context, element);
        resolvingElementTypes.delete(element);
      } else target = members(build(targetName).elements)[type.elementPath[0]];
      if (!target) fail(UnresolvedReferenceError, `Unknown element ${type.elementPath.join('.')}`, owner.span);
      for (const part of type.elementPath.slice(1)) { target = members(effectiveBase(target, context).elements)[part]; if (!target) fail(UnresolvedReferenceError, `Unknown element ${part}`, owner.span); }
      node = { ...propagated(target), type: { ref: [targetName, ...type.elementPath] } };
    } else if (type.name) {
      const short = type.name.replace(/^cds\./, '');
      if (builtins.has(short) && !isSupportedBuiltinType(short)) fail(UnsupportedTypeError, `Data type '${short}' is not supported by Simple CDL.`, owner.span);
      if (builtins.has(short)) node.type = `cds.${({Int16: 'Integer16', Int32: 'Integer32', Int64: 'Integer64'} as Record<string, string>)[short] ?? short}`;
      else {
        const name = lookup(type.name, context);
        if (['action','function'].includes(symbols.get(name)!.declaration.kind)) fail(InvalidDefinitionError, `${name} is not a data type`, owner.span);
        node = { ...propagated(build(name)), type: name };
      }
      if (type.facets?.length) {
        const base = effectiveBase(node, context).type;
        if (base === 'cds.Decimal') { node.precision = type.facets[0]; if (type.facets[1] !== undefined) node.scale = type.facets[1]; }
        else node.length = type.facets[0];
      }
    }
    if (type.enum) node.enum = Object.fromEntries(type.enum.map(e => [e.name, { ...annotations(e), ...(e.value ? expressionCsn(e.value) : {}) }]));
    if (type.notNull !== undefined) node.notNull = type.notNull;
    if (type.default) {
      const base = effectiveBase(node, context);
      if (base.items || base.elements || base.target || base.targetAspect) fail(InvalidDefinitionError, 'Defaults require a scalar type', owner.span);
      if (type.default.kind === 'literal' && type.default.value !== null) {
        const value = type.default.value, name = String(base.type);
        if ((['cds.String','cds.LargeString'].includes(name) && typeof value !== 'string') ||
            (name === 'cds.Boolean' && typeof value !== 'boolean') ||
            (/^cds\.(Integer\d*|UInt8|Decimal|DecimalFloat|Double)$/.test(name) && typeof value !== 'number')) fail(InvalidDefinitionError, `Default does not match ${name}`, owner.span);
      }
      node.default = type.default.kind === 'reference' && type.default.path.length === 1 && type.default.path[0].toLowerCase() === 'current_timestamp'
        ? { func: 'current_timestamp' } : expressionCsn(type.default);
      if (type.default.kind === 'symbol') {
        const base = effectiveBase(node, context), enums = members(base.enum), entry = enums[type.default.name];
        if (!entry) fail(UnresolvedReferenceError, `Unknown enum symbol ${type.default.name}`, owner.span);
        else object(node.default).val = entry.val ?? type.default.name;
      }
    }
    return node;
  }
  function propagated(base: CsnNode): CsnNode {
    return Object.fromEntries(Object.entries(base).filter(([key]) => key.startsWith('@') || ['length','precision','scale','srid','default','notNull'].includes(key)).map(([k,v]) => [k, structuredClone(v)]));
  }
  function elementNodes(elements: Declaration[], context: Symbol): Record<string, CsnElement> {
    const result: Record<string, CsnElement> = Object.create(null);
    for (const element of elements) {
      if (Object.hasOwn(result, element.name)) fail(DuplicateDefinitionError, `Duplicate element ${element.name}`, element.span);
      const node = { ...typeNode(element.type, context, element), ...annotations(element) };
      if (element.key) node.key = true;
      if (element.virtual) { node.virtual = true; node['@Core.Computed'] ??= true; }
      if (element.value) { node['@Core.Computed'] ??= true; node.value = { ...(element.stored ? { stored: true } : {}), ...expressionCsn(element.value) }; }
      validateElement(node, `${context.name}.${element.name}`);
      result[element.name] = node;
    }
    return result;
  }
  // Inference uses mutable JSON nodes; only completed definitions enter the resolved model.
  function checkedDefinition(node: CsnNode, owner: Declaration): CsnDefinition {
    if (typeof node.kind !== 'string' || !isSupportedDefinition(node.kind))
      throw new Error(`Unexpected inferred definition kind: ${node.kind}`);
    if (['entity','aspect'].includes(node.kind) && (!node.elements || typeof node.elements !== 'object' || Array.isArray(node.elements)))
      fail(InvalidDefinitionError, `Definition '${owner.name}' requires elements.`, owner.span);
    return node as CsnDefinition;
  }
  function build(name: string): CsnNode {
    const existing = definitions.get(name); if (existing) return existing.effective;
    const context = symbols.get(name)!;
    if (active.has(name)) fail(CircularReferenceError, `Cyclic type, include or projection dependency at ${name}`, context.declaration.span);
    active.add(name);
    const d = context.declaration;
    if (!isSupportedDefinition(d.kind)) throw new Error(`Unexpected declaration kind in resolver: ${d.kind}`);
    const node: CsnNode & { kind: typeof d.kind } = { kind: d.kind };
    if (d.includes) {
      node.includes = d.includes.map(n => lookup(n, context)); node.elements = {};
      for (const include of node.includes as string[]) {
        const base = build(include);
        if (!base.elements) fail(InvalidDefinitionError, `${include} has no elements to include`, d.span);
        Object.assign(node, metadata(base)); Object.assign(object(node.elements), inherited(object(base.elements)));
        // Strip documentation recursively from included members.
        node.elements = Object.fromEntries(Object.entries(members(node.elements)).map(([key, value]) => [key, inherited(value)]));
      }
    }
    const ownType = typeNode(d.type, context, d);
    if (node.elements && ownType.elements) ownType.elements = { ...object(node.elements), ...object(ownType.elements) };
    Object.assign(node, ownType);
    if (appendedIncludes.has(name)) {
      const appended = new Set(appendedIncludes.get(name)!.flatMap(include => Object.keys(object(build(include).elements))));
      const elements = Object.entries(members(node.elements));
      node.elements = Object.fromEntries([...elements.filter(([key]) => !appended.has(key)), ...elements.filter(([key]) => appended.has(key))]);
    }
    if (d.projection) {
      const sourceName = lookup(d.projection.source, context), base = build(sourceName);
      if (!base.elements) fail(InvalidDefinitionError, `${sourceName} has no elements`, d.span);
      Object.assign(node, metadata(base));
      const projection: CsnProjection = { from: { ref: [sourceName] } };
      if (d.projection.columns) projection.columns = d.projection.columns.map(c => c === '*' ? '*' : { ref: c.split('.') });
      if (d.projection.excluding) projection.excluding = d.projection.excluding;
      node.projection = projection; node.elements = {};
      for (const column of d.projection.columns ?? ['*']) {
        const names = column === '*' ? Object.keys(object(base.elements)) : [column];
        for (const key of names) {
          if (d.projection.excluding?.includes(key)) continue;
          const element = members(base.elements)[key]; if (!element) fail(UnresolvedReferenceError, `Unknown projected element ${key}`, d.span);
          if (element.type === 'cds.Association' || element.type === 'cds.Composition') fail(UnsupportedFeatureError, 'Projections cannot publish relationships', d.span);
          const copy = inherited(element);
          if (copy.value) { copy.$calc = { ...object(copy.value) }; delete object(copy.$calc).stored; delete copy.value; }
          object(node.elements)[key] = copy;
        }
      }
    }
    if (d.projection) {
      const projected = members(node.elements);
      // A calculation can only be expressed relative to the projection when
      // every referenced field remains available. The source keeps its value.
      function available(value: Json): boolean {
        if (Array.isArray(value)) return value.every(available);
        if (!value || typeof value !== 'object') return true;
        if (Array.isArray(value.ref)) {
          const path = value.ref[0] === '$self' ? value.ref.slice(1) : value.ref;
          let fields = projected;
          for (const part of path) {
            if (typeof part !== 'string' || !Object.hasOwn(fields, part)) return false;
            fields = members(effectiveBase(fields[part], context).elements);
          }
        }
        return Object.entries(value).every(([key, child]) => key === 'ref' || available(child));
      }
      for (const field of Object.values(projected)) {
        if (field.$calc && typeof field.$calc === 'object' && !available(field.$calc)) field.$calc = true;
      }
    }
    if (d.parameters?.length) node.params = elementNodes(d.parameters, context);
    if (d.returns) node.returns = typeNode(d.returns, context, d);
    Object.assign(node, annotations(d));
    function applyMemberAnnotations(entries: Declaration[], target: CsnNode): void {
      for (const entry of entries) {
        const member = members(target.elements)[entry.name];
        if (!member) fail(UnresolvedReferenceError, `Unknown annotated member ${entry.name}`, entry.span);
        Object.assign(member, annotations(entry));
        if (entry.declarations) applyMemberAnnotations(entry.declarations, member);
      }
    }
    applyMemberAnnotations(memberAnnotations.get(name) ?? [], node);
    definitions.set(name, { name, declaration: d, effective: checkedDefinition(node, d), generated: false }); active.delete(name); return node;
  }
  for (const name of symbols.keys()) build(name);
  // Associations are resolved after all entities exist, allowing legal cycles.
  function keys(target: string): Json[] {
    const definition = definitions.get(target)!;
    return Object.entries(members(definition.effective.elements)).filter(([, e]) => e.key === true).map(([name]) => ({ ref: [name] }));
  }
  function expand(name: string, definition: ResolvedDefinition, ancestry: string[] = []): void {
    for (const [elementName, element] of Object.entries(members(definition.effective.elements))) {
      if (element.type === 'cds.Association' && typeof element.target === 'string' && !element.on) element.keys = keys(element.target);
      if (element.type === 'cds.Composition' && element.targetAspect && definition.effective.kind === 'entity') {
        const aspectName = typeof element.targetAspect === 'string' ? element.targetAspect : undefined;
        if (aspectName && ancestry.includes(aspectName)) fail(CircularReferenceError, `Recursive composition aspect ${aspectName}`, definition.declaration.span);
        const aspect = aspectName ? definitions.get(aspectName)!.effective : object(element.targetAspect);
        const childName = `${name}.${elementName}`;
        if (definitions.has(childName)) fail(DuplicateDefinitionError, `Generated composition target conflicts with ${childName}`, definition.declaration.span);
        const parentLink = 'up_';
        if (Object.hasOwn(members(aspect.elements), parentLink)) fail(DuplicateDefinitionError, `Generated parent association ${parentLink} conflicts with a composition element in ${childName}`, definition.declaration.span);
        element.target = childName; element.on = [{ ref: [elementName, parentLink] }, '=', { ref: ['$self'] }];
        const child: CsnNode & {kind:'entity'} = { kind: 'entity', ...(aspectName ? { includes: [aspectName] } : {}), ...metadata(aspect), elements: {
          [parentLink]: { key: true, type: 'cds.Association', cardinality: { min: 1, max: 1 }, target: name, keys: keys(name), notNull: true },
          ...Object.fromEntries(Object.entries(members(aspect.elements)).map(([key, value]) => [key, inherited(value)])),
        } };
        const resolved = { name: childName, declaration: definition.declaration, effective: checkedDefinition(child, definition.declaration), generated: true };
        definitions.set(childName, resolved); expand(childName, resolved, [...ancestry, aspectName ?? childName]);
      }
    }
  }
  function inferKeys(node: CsnNode): void {
    if (node.type === 'cds.Association' && typeof node.target === 'string' && !node.on) node.keys = keys(node.target);
    for (const child of Object.values(members(node.elements))) inferKeys(child);
    if (node.items) inferKeys(object(node.items));
    if (typeof node.targetAspect === 'object') inferKeys(object(node.targetAspect));
  }
  for (const definition of definitions.values()) inferKeys(definition.effective);
  for (const [name, definition] of [...definitions]) expand(name, definition);
  function reference(path: string[], root: CsnNode, owner: Declaration): void {
    let node = root;
    for (const part of path[0] === '$self' ? path.slice(1) : path) {
      if (typeof node.target === 'string') node = definitions.get(node.target)!.effective;
      if (!node.elements && typeof node.type === 'string' && !node.type.startsWith('cds.')) node = definitions.get(node.type)!.effective;
      const next = members(node.elements)[part];
      if (!next) fail(UnresolvedReferenceError, `Unknown expression path ${path.join('.')}`, owner.span);
      node = next;
    }
  }
  function checkReferences(d: Declaration, node: CsnNode, root: CsnNode): void {
    if (d.value) for (const path of expressionReferences(d.value)) reference(path, root, d);
    if (d.type?.on) for (const path of expressionReferences(d.type.on)) reference(path, root, d);
    for (const element of d.type?.elements ?? []) checkReferences(element, members(node.elements)[element.name], node);
  }
  for (const definition of definitions.values()) if (!definition.generated) checkReferences(definition.declaration, definition.effective, definition.effective);
  return { sources, ...(sources[0]?.namespace ? { namespace: sources[0].namespace } : {}), definitions, diagnostics };
}
