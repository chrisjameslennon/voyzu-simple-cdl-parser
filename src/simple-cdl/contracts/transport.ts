import { referencedContracts, type ContractModel, type Shape } from './model.ts';
import { entityTransportFlags, transportFlags } from './annotations.ts';

/** Derive transport contracts without changing the full model or its references. */
export function transportModel(model: ContractModel, mode: 'read' | 'create' | 'update'): ContractModel {
  const roots = model.declarations.filter(declaration => {
    if (declaration.node.kind !== 'entity') return false;
    const flags = entityTransportFlags(declaration.node, declaration.name);
    return mode === 'read' || !(mode === 'create' ? flags.denyCreate : flags.denyUpdate);
  }).map(declaration => declaration.name);
  function shape(source: Shape): Shape {
    switch (source.kind) {
      case 'object': return {
        ...source,
        fields: source.fields
          .filter(field => {
            const flags = transportFlags(field.node, field.name);
            return mode === 'read' || !(mode === 'create' ? flags.denyCreate : flags.denyUpdate);
          })
          .map(field => {
            const flags = transportFlags(field.node, field.name);
            return {...field, required: mode === 'create' ? flags.mandatoryCreate : mode === 'update' ? flags.mandatoryUpdate : false,
              nullable: field.nullable && flags.nullable, shape: shape(field.shape)};
          }),
      };
      case 'array': return { ...source, item: shape(source.item) };
      case 'ref': return source.constraint ? { ...source, constraint: shape(source.constraint) } : source;
      default: return source;
    }
  }
  const declarations = model.declarations.map(declaration => ({ ...declaration, shape: shape(declaration.shape) }));
  const byName = new Map(declarations.map(declaration => [declaration.name, declaration]));
  return referencedContracts({
    ...model,
    declarations,
    operations: model.operations.filter(operation => !operation.owner || roots.includes(operation.owner)).map(operation => ({
      ...operation,
      ...(operation.params ? { params: byName.get(operation.params.name)! } : {}),
      returns: byName.get(operation.returns.name)!,
    })),
  }, roots);
}

/** Individual artifacts do not embed records reached through external navigation. */
export function localContracts(model: ContractModel, roots?: readonly string[]): ContractModel {
  if (!roots) return model;
  const local = new Set(roots);
  // Include generated descendants in the selected contract scope.
  let changed = true;
  while (changed) {
    changed = false;
    for (const declaration of model.declarations) {
      if (!local.has(declaration.name) || declaration.shape.kind !== 'object') continue;
      for (const field of declaration.shape.fields) {
        if (field.node.targetAspect && typeof field.node.target === 'string' && !local.has(field.node.target)) {
          local.add(field.node.target); changed = true;
        }
      }
    }
  }
  function shape(source: Shape): Shape {
    if (source.kind === 'object') return {...source, fields: source.fields
      .filter(field => !(typeof field.node.target === 'string' && !field.node.targetAspect && !local.has(field.node.target)))
      .map(field => ({...field, shape: shape(field.shape)}))};
    if (source.kind === 'array') return {...source, item: shape(source.item)};
    if (source.kind === 'ref' && source.constraint) return {...source, constraint: shape(source.constraint)};
    return source;
  }
  return referencedContracts({...model, declarations:model.declarations.map(d=>({...d,shape:shape(d.shape)})),
    operations:model.operations.filter(op=>!op.owner||local.has(op.owner))}, roots);
}
