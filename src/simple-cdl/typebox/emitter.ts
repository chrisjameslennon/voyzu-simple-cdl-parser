import { TypeBoxGenerationError } from '../errors.ts';
import type { CSN, CsnNode } from '../csn/types.ts';
import { buildContractModel, docComment, hasNullEnum, object, property, visitShape, type ContractModel, type ContractOptions, type Shape } from '../contracts/model.ts';

function metadata(node: CsnNode): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  if (typeof node.doc === 'string') result.description = node.doc;
  const value = object(node.default);
  if (Object.hasOwn(value, 'val')) result.default = value.val;
  else if (node.default) result['x-cds-default'] = node.default;
  return result;
}
function scalarOptions(shape: Shape & { kind: 'scalar' }): Record<string, unknown> {
  const { type, node } = shape;
  const options = metadata(node);
  if (type === 'Unsupported') return {...options, minLength: 1, pattern: '\\S'};
  if (type === 'String' || type === 'LargeString') {
    options.minLength = 1;
    options.pattern = "\\S";
    if (typeof node['@assert.format'] === 'string') options.allOf = [{type: 'string', pattern: node['@assert.format']}];
  } else if (typeof node['@assert.format'] === 'string') options.pattern = node['@assert.format'];
  if (type === 'String') options.maxLength = node.length ?? 255;
  if (type === 'LargeString' && node.length !== undefined) options.maxLength = node.length;
  if (type === 'UUID') options.format = 'uuid';
  if (type === 'Date') options.format = 'date';
  if (type === 'Time') options.format = 'time';
  if (type === 'Timestamp') options.format = 'date-time';
  if (node['@simplecdl.transport.format'] === 'email') options.format = 'email';
  if (type === 'Integer') { options.minimum = -2147483648; options.maximum = 2147483647; }
  const range = node['@assert.range'];
  if (Array.isArray(range) && range.length === 2) {
    if (['Integer','Double'].includes(type)) {
      if (typeof range[0] === 'number') options.minimum = Math.max(Number(options.minimum ?? -Infinity), range[0]);
      if (typeof range[1] === 'number') options.maximum = Math.min(Number(options.maximum ?? Infinity), range[1]);
    } else if (['Date','Time','Timestamp','String','LargeString'].includes(type)) {
      // A registered format handles comparable strings without nonstandard schema keywords.
      options.format = `voyzu-range-${type}-${JSON.stringify(range)}`;
    }
  }
  return options;
}
export function emitTypeBox(model: ContractModel, included?: ReadonlySet<string>): string {
  const declarations = model.declarations.filter(d => !included || included.has(d.name));
  const formats = new Map<string, { type: string; node: CsnNode }>();
  for (const declaration of declarations) visitShape(declaration.shape, s => {
    if (s.kind !== 'scalar') return;
    const format = scalarOptions(s).format;
    if (typeof format === 'string' && format.startsWith('voyzu-')) formats.set(format, { type: s.type, node: s.node });
  });
  function expression(shape: Shape): string {
    const options = metadata(shape.node);
    switch (shape.kind) {
      case 'void': return 'Type.Void()';
      case 'ref': {
        const name = model.declarations.find(d => d.name === shape.name)!.symbol;
        const ref = `Type.Ref(${JSON.stringify(name)})`;
        // Apply options after module reference resolution. Local annotations override
        // inherited annotations; intersecting both would incorrectly keep the old constraint.
        if (shape.constraint) {
          const overrides = shape.constraint.kind === 'scalar' ? JSON.stringify(scalarOptions(shape.constraint)) : expression(shape.constraint);
          return `Type.With(${ref}, ${overrides})`;
        }
        return Object.keys(options).length ? `Type.With(${ref}, ${JSON.stringify(options)})` : ref;
      }
      case 'object': {
        const fields = shape.fields.map(field => {
          let schema = expression(field.shape);
          if (!field.nullable && hasNullEnum(field.node)) schema = `Type.Exclude(${schema}, Type.Null())`;
          if (field.nullable) schema = `Type.Union([${schema}, Type.Null()])`;
          if (!field.required) schema = `Type.Optional(${schema})`;
          if (field.readonly) schema = `Type.Readonly(${schema})`;
          return `${docComment(field.node.doc, '    ')}    ${property(field.name)}: ${schema}`;
        });
        return `Type.Object({\n${fields.join(',\n')}\n  }, ${JSON.stringify({ ...options, additionalProperties: model.options.additionalProperties ?? false })})`;
      }
      case 'array': {
        const c = object(shape.node.cardinality);
        if (typeof c.min === 'number') options.minItems = c.min;
        if (typeof c.max === 'number') options.maxItems = c.max;
        return `Type.Array(${expression(shape.item)}, ${JSON.stringify(options)})`;
      }
      case 'enum': {
        const values = shape.values.map(value => value === null ? 'Type.Null()' : `Type.Literal(${JSON.stringify(value)})`);
        const enumOptions = scalarOptions({kind: 'scalar', type: String(shape.node.type).replace(/^cds\./, ''), node: shape.node});
        return `Type.Union([${values.join(', ')}], ${JSON.stringify(enumOptions)})`;
      }
      case 'scalar': {
        const scalar = scalarOptions(shape);
        if (shape.type === 'Map') return `Type.Record(Type.String(), Type.Unknown(), ${JSON.stringify(scalar)})`;
        const builder = shape.type === 'Boolean' ? 'Boolean' : shape.type === 'Integer' ? 'Integer' : shape.type === 'Double' ? 'Number' : 'String';
        return `Type.${builder}(${JSON.stringify(scalar)})`;
      }
    }
  }
  const output = ['// Generated by Voyzu Simple CDL. Do not edit by hand.', 'import Type from "typebox";'];
  if (formats.size) {
    output.push('import Format from "typebox/format";', '', '// Register local value formats; importing this file does not mutate validated data.');
    for (const [name, { type, node }] of formats) {
      const range = node['@assert.range'];
      const format = node['@simplecdl.transport.format'] === 'email' ? 'email' : type === 'Date' ? 'date' : type === 'Time' ? 'time' : type === 'Timestamp' ? 'date-time' : undefined;
      const base = format ? `Format.Test(${JSON.stringify(format)}, value)` : 'true';
      const compare = Array.isArray(range) ? (type === 'Timestamp' ? ` && Date.parse(value) >= Date.parse(${JSON.stringify(range[0])}) && Date.parse(value) <= Date.parse(${JSON.stringify(range[1])})` : ` && value >= ${JSON.stringify(range[0])} && value <= ${JSON.stringify(range[1])}`) : '';
      const check = `return ${base}${compare};`;
      output.push(`Format.Set(${JSON.stringify(name)}, (value: string) => { ${check} });`);
    }
  }
  output.push('', 'export const ModelSchemas = Type.Module({');
  for (const declaration of declarations) {
    const doc = docComment(declaration.node.doc, '  ');
    if (doc) output.push(doc.trimEnd());
    output.push(`  ${property(declaration.symbol)}: ${expression(declaration.shape)},`);
  }
  output.push('});', '');
  for (const declaration of declarations) {
    output.push(`export const ${declaration.symbol}Schema = ModelSchemas[${JSON.stringify(declaration.symbol)}];`);
    output.push(`export type ${declaration.symbol} = Type.Static<typeof ${declaration.symbol}Schema>;`);
  }
  return output.join('\n') + '\n';
}
export function toTypeBox(csn: CSN, options: ContractOptions = {}): string { return emitTypeBox(buildContractModel(csn, options, TypeBoxGenerationError)); }
