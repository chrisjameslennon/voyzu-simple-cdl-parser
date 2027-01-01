import { TypeBoxGenerationError, TypeScriptGenerationError } from './errors.ts';
import type { SourceFile } from './ast/nodes.ts';
import { entityScope } from './csn/scope.ts';
import { sourceIdentity } from './model/loader.ts';
import { assemble } from './model/loader.ts';
import { resolve } from './model/resolver.ts';
import { toCsn } from './csn/emitter.ts';
import { validateSources } from './model/validator.ts';
import { toSql } from './sql/emitter.ts';
import type { SqlOptions } from './sql/types.ts';
import type { CSN } from './csn/types.ts';
import { buildContractModel, type ContractOptions } from './contracts/model.ts';
import { transportModel, localContracts } from './contracts/transport.ts';
import { emitTypeScript } from './typescript/emitter.ts';
import { emitTypeBox } from './typebox/emitter.ts';
import { toFlow } from './flow/emitter.ts';
export { toFlow } from './flow/emitter.ts';
export type {FlowDocument,FlowNode,FlowEdge,FlowEntityData,FlowRelationshipData} from './flow/emitter.ts';

export { parse } from './ast/builder.ts';
export { toCsn } from './csn/emitter.ts';
export { loadSources } from './model/loader.ts';
export * from './errors.ts';
export type { SourceFile, SourceFileAst } from './ast/nodes.ts';
export type { Model } from './model/model.ts';
export type { CSN, InferredCSN, CsnDefinition, CsnElement, CsnEntity, CsnType, CsnAspect, CsnAction, CsnFunction, CsnEvent, CsnAssociation, CsnComposition, CsnExpression, CsnProjection, CsnBuiltinType } from './csn/types.ts';
export { toSql } from './sql/emitter.ts';
export type { SqlOptions, SqlResult } from './sql/types.ts';
export { toTypeScript } from './typescript/emitter.ts';
export { toTypeBox } from './typebox/emitter.ts';
export type { ContractOptions } from './contracts/model.ts';
export interface CompileOptions { entryFiles?: string[]; entities?: string[]; noSql?: boolean; noTs?: boolean; noTypebox?: boolean; noFlow?:boolean; sql?: SqlOptions; contracts?: ContractOptions }
export function compile(sources: SourceFile[]) {
  const ast = assemble(sources);
  validateSources(ast);
  return resolve(ast);
}
export function compileToCsn(sources: SourceFile[]) { return toCsn(compile(sources)); }
export function compileArtifacts(sources: SourceFile[], options: CompileOptions = {}) {
  const model = compile(sources);
  return artifactsFromModel(model, sources, options);
}
export function artifactsFromModel(model: ReturnType<typeof compile>, sources: SourceFile[], options: CompileOptions = {}) {
  const csn = toCsn(model);
  const entries = new Set((options.entryFiles ?? sources.slice(0, 1).map(source => source.filename)).map(sourceIdentity));
  const entities = options.entities ?? [...model.definitions].filter(([, definition]) => !definition.generated && definition.effective.kind === 'entity' && entries.has(sourceIdentity(definition.declaration.span.file))).map(([name]) => name);
  const artifacts = artifactsFromCsn(csn, { ...options, entities });
  const sourceFiles = new Map(sources.map(source=>[sourceIdentity(source.filename),source]));
  for (const node of artifacts.flow?.nodes ?? []) {
    const definition = model.definitions.get(node.id);
    const source = definition && sourceFiles.get(sourceIdentity(definition.declaration.span.file));
    if (source) { node.data.cdl = source.text; node.data.sourceFile = source.filename; }
  }
  return { ...artifacts, diagnostics: [...model.diagnostics, ...artifacts.diagnostics] };
}
export function artifactsFromCsn(csn: CSN, options: CompileOptions = {}) {
  const scoped = entityScope(csn, options.entities);
  const hasEntities = Object.values(scoped.definitions).some(definition => definition.kind === 'entity');
  const sql = !hasEntities || options.noSql ? undefined : toSql(scoped, { ...options.sql, entities: options.entities });
  const contracts = !hasEntities || (options.noTs && options.noTypebox) ? undefined : localContracts(buildContractModel(scoped, options.contracts, options.noTs ? TypeBoxGenerationError : TypeScriptGenerationError), options.entities);
  const read = contracts && !(options.noTs && options.noTypebox) ? transportModel(contracts, 'read') : undefined;
  const create = contracts && !(options.noTs && options.noTypebox) ? transportModel(contracts, 'create') : undefined;
  const update = contracts && !(options.noTs && options.noTypebox) ? transportModel(contracts, 'update') : undefined;
  return {
    csn, hasEntities, diagnostics: [...sql?.diagnostics ?? [], ...contracts?.diagnostics ?? []],
    ...(hasEntities && !options.noFlow ? {flow:toFlow(scoped,{sql:options.sql,contracts:options.contracts})} : {}),
    ...(sql ? { sql: sql.statements } : {}),
    ...(!options.noTs && contracts ? { typescript: emitTypeScript(contracts) } : {}),
    ...(!options.noTypebox && contracts ? { typebox: emitTypeBox(contracts) } : {}),
    ...(!options.noTs && read ? { typescriptRead: emitTypeScript(read) } : {}),
    ...(!options.noTypebox && read ? { typeboxRead: emitTypeBox(read) } : {}),
    ...(!options.noTs && create?.declarations.length ? { typescriptCreate: emitTypeScript(create) } : {}),
    ...(!options.noTs && update?.declarations.length ? { typescriptUpdate: emitTypeScript(update) } : {}),
    ...(!options.noTypebox && create?.declarations.length ? { typeboxCreate: emitTypeBox(create) } : {}),
    ...(!options.noTypebox && update?.declarations.length ? { typeboxUpdate: emitTypeBox(update) } : {}),
  };
}
