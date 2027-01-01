// Port of Voyzu's Markdown presentation, using the engine's shared domain model.
import type { CSN, CsnNode, Json } from '../csn/types.ts';
import { members, object, type ContractModel, type Declaration, type Field, type Shape } from '../contracts/model.ts';
import { typeScriptType } from '../typescript/emitter.ts';

interface MarkdownOptions { title?: string; entityFragment?: boolean; selectedEntity?: string }
const html = (value: unknown): string => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('|', '&#124;').replace(/\r?\n/g, '<br>');
const escape = (value: unknown): string => html(value).replace(/([\\`*_[\]])/g, '\\$1');
const code = (value: unknown): string => `<code>${html(value)}</code>`;
// Encode punctuation, including the separator, to keep repeated definitions' anchors distinct.
const anchor = (path: string[]): string => 'definition-' + path.map(part => part.replace(/[^A-Za-z0-9]/g, char => '_' + char.codePointAt(0)!.toString(16) + '_')).join('--');
const link = (label: string, id: string): string => `[${escape(label)}](#${id})`;

function expression(value: Json | undefined): string {
  if (value === undefined) return '';
  if (Array.isArray(value)) return value.map(expression).join(' ');
  if (value === null || typeof value !== 'object') return String(value);
  if (Object.hasOwn(value, 'val')) return typeof value.val === 'string' ? `'${value.val.replaceAll("'", "''")}'` : String(value.val);
  if (value.ref) return (value.ref as Json[]).map(p => typeof p === 'string' ? p : expression(p)).join('.');
  if (value['#']) return '#' + value['#'];
  if (value.xpr) return '(' + expression(value.xpr) + ')';
  if (value.func) return `${value.func}(${Array.isArray(value.args) ? value.args.map(expression).join(', ') : ''})`;
  if (value.list) return '(' + (value.list as Json[]).map(expression).join(', ') + ')';
  return JSON.stringify(value);
}
function cdlType(node: CsnNode): string {
  if (node.items) return 'many ' + cdlType(object(node.items));
  if (node.elements) return 'Structured value';
  if (typeof node.type === 'object') return 'type of ' + expression(node.type);
  let type = String(node.type ?? 'void').replace(/^cds\./, '');
  if (typeof node.type === 'string' && !node.type.startsWith('cds.')) return node.type;
  if (type === 'Association' || type === 'Composition') {
    const many = object(node.cardinality).max === '*' || Number(object(node.cardinality).max) > 1;
    return `${type} ${type === 'Composition' ? 'of' : 'to'} ${many ? 'many' : 'one'}`;
  }
  if (node.length !== undefined) type += `(${node.length})`;
  else if (node.precision !== undefined) type += `(${node.precision}${node.scale === undefined ? '' : ',' + node.scale})`;
  else if (node.dimension !== undefined) type += `(${node.dimension})`;
  return type;
}

export function emitMarkdown(csn: CSN, model: ContractModel, options: MarkdownOptions = {}): string {
  const out: string[] = options.entityFragment ? [] : [`# ${escape(options.title ?? csn.namespace ?? 'Contract')}`, ''];
  const declarations = new Map(model.declarations.map(d => [d.name, d]));
  const generatedChildren = new Set<string>();
  for (const def of Object.values(csn.definitions)) for (const node of Object.values(members(def.elements))) {
    if (node.type === 'cds.Composition' && node.targetAspect && typeof node.target === 'string') generatedChildren.add(node.target);
  }
  // Generated children are nested in full documents, but need their own Flow preview.
  const entities = model.declarations.filter(d => d.node.kind === 'entity' &&
    (options.selectedEntity ? d.name === options.selectedEntity : !generatedChildren.has(d.name)));
  const entityAnchors = new Map(entities.map(d => [d.name, anchor([d.name])]));
  const documented = new Set<string>();
  const synthetic = new Set(model.operations.flatMap(op => [op.params?.name, op.returns.name]));
  function heading(label: string, level: number, id: string) {
    out.push(`<a id="${id}"></a>`, '', `${'#'.repeat(Math.min(level, 6))} ${escape(label)}`, '');
  }
  const known = new Set(['@mandatory','@readonly','@assert.format','@assert.range','@assert.integrity','@assert.target','@Core.Computed']);
  function annotations(node: CsnNode, label: string) {
    if (options.entityFragment) return;
    const entries = Object.entries(node).filter(([key]) => key.startsWith('@') && !known.has(key) && !key.startsWith('@odata.') && !key.startsWith('@cds.persistence') && !key.startsWith('@sql.'));
    if (!entries.length) return;
    out.push(`**${escape(label)} annotations**`, '', '| Annotation | Value |', '| --- | --- |');
    for (const [key, value] of entries) out.push(`| ${code(key)} | ${code(JSON.stringify(value))} |`);
    out.push('');
  }
  function properties(field: Field): string {
    const n = field.node;
    const parts: string[] = [];
    if (n.key) parts.push('Key');
    if (field.readonly) parts.push('Read only');
    if (n.type === 'cds.String' || n.length !== undefined) parts.push(`${n.type === 'cds.Binary' ? 'Maximum bytes' : 'Maximum length'}: ${n.length ?? 255}`);
    if (n.type === 'cds.Integer' || n.type === 'cds.Int32') parts.push('32-bit signed integer');
    if (n.precision !== undefined) parts.push(`Precision: ${escape(n.precision)}; scale: ${escape(n.scale ?? 'unspecified')} (CDL facets)`);
    if (n['@assert.format']) parts.push('Pattern: ' + code(n['@assert.format']));
    if (n['@assert.range'] !== undefined) parts.push('Range: ' + code(JSON.stringify(n['@assert.range'])));
    if (n.default !== undefined) parts.push('Default: ' + code(expression(n.default)));
    if (n.value || n.$calc) parts.push('Calculation: ' + code(expression(n.value ?? n.$calc)));
    if (n.notNull) parts.push('Database: NOT NULL');
    if (n.type === 'cds.Composition') parts.push('Owned child objects');
    if (n['@assert.integrity'] !== undefined) parts.push('Referential integrity: ' + code(n['@assert.integrity']) + ' (runtime/database constraint)');
    if (n['@assert.target'] !== undefined) parts.push('Target existence: ' + code(n['@assert.target']) + ' (runtime constraint)');
    const cardinality = object(n.cardinality);
    if (cardinality.min !== undefined) parts.push('Minimum items: ' + escape(cardinality.min));
    if (cardinality.max !== undefined && cardinality.max !== '*') parts.push('Maximum items: ' + escape(cardinality.max));
    return parts.join('<br>') || '—';
  }
  function attributes(field: Field): string {
    const parts = Object.entries(field.node)
      .filter(([key]) => key.startsWith('@') || ['key', 'notNull', 'virtual', 'localized', 'length', 'precision', 'scale', 'srid', 'default', 'value'].includes(key))
      .map(([key, value]) => {
        if (key === 'notNull') return code(value === true ? 'not null' : 'null');
        if (key === 'default' && Object.hasOwn(object(value), 'val')) return code('default: ' + JSON.stringify(object(value).val));
        return code(key + ': ' + JSON.stringify(value));
      });
    function enumValues(shape: Shape, seen = new Set<string>()): unknown[] | undefined {
      if (shape.kind === 'enum') return shape.values;
      if (shape.kind === 'array') return enumValues(shape.item, seen);
      if (shape.kind === 'ref' && !seen.has(shape.name)) {
        seen.add(shape.name);
        const declaration = declarations.get(shape.name);
        return declaration ? enumValues(declaration.shape, seen) : undefined;
      }
    }
    const values = enumValues(field.shape);
    if (values) parts.push(code('enum: ' + values.map(String).join(' | ')));
    return parts.join('<br>') || '—';
  }
  function renderShape(shape: Shape, node: CsnNode, label: string, path: string[], level: number, ancestors: Map<string, string>, name?: string) {
    const id = anchor(path);
    if (name) documented.add(name);
    const branch = new Map(ancestors);
    if (name) branch.set(name, id);
    const pending = new Map<string, { shape: Shape; node: CsnNode; label: string; path: string[]; name?: string }>();
    function type(value: Shape, member: string): string {
      if (value.kind === 'array') return type(value.item, member) + '[]';
      if (value.kind === 'ref') {
        const d = declarations.get(value.name)!;
        if (options.selectedEntity && d.node.kind === 'entity' && d.name !== options.selectedEntity) return code(d.symbol);
        const existing = entityAnchors.get(d.name) ?? branch.get(d.name);
        if (existing) return link(d.symbol, existing);
        const childPath = [...path, d.name];
        pending.set(d.name, { shape: d.shape, node: d.node, label: d.symbol, path: childPath, name: d.name });
        return link(d.symbol, anchor(childPath));
      }
      if (value.kind === 'object') {
        const childPath = [...path, 'field', member];
        pending.set('field:' + member, { shape: value, node: value.node, label: member, path: childPath });
        return link(member, anchor(childPath));
      }
      return code(typeScriptType(value, model));
    }
    if (options.entityFragment && path.length === 1 && entityAnchors.has(path[0])) out.push(`<a id="${id}"></a>`, '');
    else heading(label, level, id);
    if (options.entityFragment && path.length > 1 && name) out.push(code(name), '');
    if (node.doc) out.push(escape(node.doc), '');
    if (node.projection) {
      const projection = object(node.projection);
      const selection = Array.isArray(projection.excluding) ? ' excluding ' + projection.excluding.map(expression).map(code).join(', ')
        : Array.isArray(projection.columns) && !projection.columns.includes('*') ? ' selecting ' + projection.columns.map(expression).map(code).join(', ') : ' including all fields';
      out.push(`Projection on ${code(expression(projection.from))}${selection}.`, '');
    }
    if (shape.kind === 'object') {
      if (options.entityFragment) {
        if (path.length === 1) {
          out.push('## Entity Attributes', '');
          const entityAttributes = Object.entries(node).filter(([key]) => key.startsWith('@'));
          if (entityAttributes.length) {
            for (const [key, value] of entityAttributes) out.push('- ' + code(key + ': ' + JSON.stringify(value)));
            out.push('');
          } else out.push('None.', '');
          out.push('## Elements', '');
        }
        const isRelationship = (field: Field) => typeof field.node.target === 'string';
        const fields = shape.fields;
        const groups = [fields.filter(field => !isRelationship(field)), fields.filter(isRelationship)];
        groups.forEach((fields, index) => {
          if (!fields.length) return;
          if (index === 1) out.push('### Relationship Elements', '');
          out.push('| Property | Type | Description | Field attributes |', '| --- | --- | --- | --- |');
          for (const field of fields) {
            const raw = members(node.elements ?? node.params)[field.name] ?? field.node;
            const valueType = type(field.shape, field.name);
            const displayType = code(cdlType(raw)) + (isRelationship(field)
              ? ' → ' + valueType + (field.nullable ? ' &#124; ' + code('null') : '')
              : '');
            out.push(`| ${code(field.name)} | ${displayType} | ${escape(field.node.doc) || '—'} | ${attributes(field)} |`);
          }
          out.push('');
        });
      } else {
      out.push('| Property | Type | Required | Description | Field Properties |', '| --- | --- | --- | --- | --- |');
      for (const field of shape.fields) {
        const raw = members(node.elements ?? node.params)[field.name] ?? field.node;
        const cdl = cdlType(raw);
        const valueType = type(field.shape, field.name) + (field.nullable ? ' &#124; ' + code('null') : '');
        out.push(`| ${code(field.name)} | ${code(cdl)} → ${valueType} | ${field.required ? 'Yes' : 'No'} | ${escape(field.node.doc) || '—'} | ${properties(field)} |`);
      }
      out.push('');
      for (const field of shape.fields) annotations(field.node, field.name);
      }
    } else if (shape.kind === 'enum') {
      out.push('| Member | Value | Description |', '| --- | --- | --- |');
      const sourceEnum = Object.entries(members(shape.node.enum));
      shape.values.forEach((value, index) => out.push(`| ${code(sourceEnum[index]?.[0] ?? index)} | ${code(JSON.stringify(value))} | ${escape(sourceEnum[index]?.[1].doc) || '—'} |`));
      out.push('');
    } else {
      out.push(`${code(cdlType(node))} → ${type(shape, label)}`, '');
      const details = properties({ name: label, shape, node: shape.node, required: false, nullable: true, readonly: false });
      if (details !== '—') out.push(details, '');
    }
    annotations(node, label);
    for (const included of Array.isArray(node.includes) ? node.includes : []) {
      const d = declarations.get(String(included));
      if (d && !branch.has(d.name) && !entityAnchors.has(d.name)) pending.set(d.name, { shape: d.shape, node: d.node, label: d.symbol, path: [...path, d.name], name: d.name });
    }
    const referenced = [...pending.values()];
    if (options.entityFragment) {
      referenced.sort((a,b)=>a.label.localeCompare(b.label,'en',{sensitivity:'base'}));
      if (path.length === 1 && referenced.length) out.push('## Referenced Types', '');
    }
    for (const child of referenced) renderShape(child.shape, child.node, child.label, child.path, options.entityFragment ? 3 : level + 1, branch, child.name);
  }
  function operation(op: ContractModel['operations'][number], level: number) {
    const path = ['operation', op.name];
    const name = op.name.split('.').at(-1)!;
    heading(name, level, anchor(path));
    if (op.node.doc) out.push(escape(op.node.doc), '');
    const params = Object.entries(members(op.node.params)).map(([key, value]) => `${value['@mandatory'] ? '@mandatory ' : ''}${key} : ${cdlType(value)}`).join(', ');
    out.push(`<pre><code>${html(`${op.node.kind} ${name}(${params})${op.node.returns ? ' returns ' + cdlType(object(op.node.returns)) : ''};`)}</code></pre>`, '');
    annotations(op.node, name);
    if (op.params) renderShape(op.params.shape, { ...op.params.node, params: op.node.params }, 'Parameters', [...path, 'parameters'], level + 1, new Map());
    if (op.returns.shape.kind !== 'void') renderShape(op.returns.shape, op.returns.node, 'Returns', [...path, 'returns'], level + 1, new Map());
  }
  if (entities.length) {
    if (!options.entityFragment) out.push('## Entities', '', ...entities.map(d => '- ' + link(d.symbol, entityAnchors.get(d.name)!)), '');
    for (const d of entities) {
      renderShape(d.shape, d.node, d.symbol, [d.name], 3, new Map(), d.name);
      model.operations.filter(op => op.owner === d.name).forEach(op => operation(op, 4));
    }
  }
  const freeOperations = model.operations.filter(op => !op.owner || !entityAnchors.has(op.owner));
  if (freeOperations.length) { out.push('## Operations', ''); freeOperations.forEach(op => operation(op, 3)); }
  // Document remaining dependencies of the selected entities.
  const remaining = model.declarations.filter(d => !documented.has(d.name) && !synthetic.has(d.name));
  if (remaining.length && !options.selectedEntity) {
    out.push('## Definitions', '');
    for (const d of remaining) if (!documented.has(d.name)) renderShape(d.shape, d.node, d.symbol, [d.name], 3, new Map(), d.name);
  }
  return out.join('\n').trimEnd() + '\n';
}
