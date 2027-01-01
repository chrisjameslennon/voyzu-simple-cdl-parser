import { FlowGenerationError, SqlGenerationError, TypeScriptGenerationError, TypeBoxGenerationError } from '../errors.ts';
import {downstreamNames} from '../csn/downstream-names.ts';
import type {CSN,CsnNode} from '../csn/types.ts';
import {entityScope} from '../csn/scope.ts';
import {buildContractModel,members,object,type Shape,type ContractOptions} from '../contracts/model.ts';
import {localContracts,transportModel} from '../contracts/transport.ts';
import {entityTransportFlags} from '../contracts/annotations.ts';
import {emitMarkdown} from './markdown.ts';
import {emitTypeScript} from '../typescript/emitter.ts';
import {emitTypeBox} from '../typebox/emitter.ts';
import {transform} from '../sql/transform.ts';
import {SqlResolver} from '../sql/resolver.ts';
import {renderTable,renderView,renderForeignKeys} from '../sql/postgres.ts';
import type {SqlOptions,Relation} from '../sql/types.ts';

export interface FlowEntityData {
 cdl?:string; sourceFile?:string;
 markdown:string; relationshipsMarkdown:string; sql:string; typescript:string; typebox:string;
 typeboxContracts?:Partial<Record<'read'|'create'|'update',{code:string}>>;
}
export interface FlowRelationshipData {
 markdown:string; relationshipType:'association'|'composition'; fromField:string; toField:string;
 fromFields:string[]; toFields:string[]; fkSql:string;
}
export interface FlowNode {id:string;type:'entity';data:FlowEntityData}
export interface FlowEdge {id:string;source:string;target:string;type:'association'|'composition';data:FlowRelationshipData}
export interface FlowDocument {nodes:FlowNode[];edges:FlowEdge[]}
const code=(s:string)=>'`'+s.replaceAll('`','\\`')+'`';

/** Semantic graph only. Coordinates, sizes and React dependencies belong to the viewer. */
export function toFlow(input:CSN,options:{sql?:SqlOptions;noSql?:boolean;contracts?:ContractOptions}={}):FlowDocument {
 try { return buildFlow(input,options); } catch(error) {
  if(error instanceof SqlGenerationError || error instanceof TypeScriptGenerationError || error instanceof TypeBoxGenerationError) throw new FlowGenerationError(error.message,error.span,error.related);
  throw error;
 }
}
function buildFlow(input:CSN,options:{sql?:SqlOptions;noSql?:boolean;contracts?:ContractOptions}):FlowDocument {
 const csn=downstreamNames(entityScope(input)),resolver=new SqlResolver(csn);
 const entities=Object.entries(csn.definitions).filter(([,d])=>d.kind==='entity');
 // Contract previews use the same generated child entities as emitted contracts.
 const contractCsn=structuredClone(csn);
 const contracts=buildContractModel(contractCsn,options.contracts,FlowGenerationError);
 const relational=options.noSql?undefined:transform(csn,options.sql??{});
 // Derive physical field mappings even when integrity is disabled for a relation.
 // These candidates are never included in SQL metadata or installed in a database.
 const mappingCsn=structuredClone(csn);
 function enableMapping(n:CsnNode){delete n['@assert.integrity'];for(const child of Object.values(members(n.elements)))enableMapping(child);}
 Object.values(mappingCsn.definitions).forEach(enableMapping);
 const candidates=options.noSql?undefined:transform(mappingCsn,{...options.sql,integrity:'database'});
 const edges:FlowEdge[]=[];
 function fkFor(relation:Relation|undefined,field:string){return relation?.foreignKeys.find(f=>f.name===`c__${relation.name}_${field}`);}
 for(const [name,definition] of entities){
  function walk(value:CsnNode,prefix:string[]=[],seen=new Set<CsnNode>()){
   if(seen.has(value))return;const next=new Set(seen).add(value);
   for(const [field,raw] of Object.entries(members(value.elements))){
    const e=resolver.effective(raw,name),path=[...prefix,field],fieldName=path.join('.');
    if(typeof e.target==='string'&&csn.definitions[e.target]?.kind==='entity'){
     const composition=e.type==='cds.Composition',type=composition?'composition':'association';
     let owner=name,fkField=path.join('_'),reverse=false;
     if(composition&&Array.isArray(e.on)){
      const refs=e.on.map(part=>object(part).ref).filter(Array.isArray);
      const ref=refs.find(ref=>ref[0]===field&&typeof ref[1]==='string');
      if(ref){owner=e.target;fkField=ref.slice(1).join('_');reverse=true;}
     }
     const candidate=fkFor(candidates?.relations.get(owner),fkField);
     const actual=fkFor(relational?.relations.get(owner),fkField);
     const keys=Array.isArray(e.keys)?e.keys.map(k=>object(k)).filter(k=>Array.isArray(k.ref)):[];
     const fromFields=candidate?(reverse?candidate.targetColumns:candidate.columns):keys.map(k=>path.join('_')+'_'+(typeof k.as==='string'?k.as:(k.ref as string[]).join('_')));
     const toFields=candidate?(reverse?candidate.columns:candidate.targetColumns):keys.map(k=>(k.ref as string[]).join('.'));
     const relation=relational?.relations.get(owner);
     const fkSql=actual&&relation?renderForeignKeys({...relation,foreignKeys:[actual]},options.sql?.sapCompatibility).join('\n\n'):'';
     const markdown=`### ${code(name+'.'+fieldName)}\n\n**${composition?'Composition':'Association'}**\n\n${code(name)} → ${code(e.target)}\n\n`+
      (fromFields.length?fromFields.map((f,i)=>code(name+'.'+f)+' → '+code(e.target+'.'+toFields[i])).join('\n\n'):`${code(name+'.'+fieldName)} → ${code(e.target)}`);
     edges.push({id:name+'.'+fieldName,source:name,target:e.target,type,data:{markdown,relationshipType:type,fromField:fieldName,toField:toFields.join(', '),fromFields,toFields,fkSql}});
    }else if(e.elements)walk(e,path,next);
   }
  }
  walk(definition);
 }
 const nodes:FlowNode[]=entities.map(([name])=>{
  const included=new Set<string>();
  function include(key:string){if(included.has(key))return;included.add(key);const declaration=contracts.declarations.find(d=>d.name===key);if(declaration)visit(declaration.shape);}
  function visit(shape:Shape){if(shape.kind==='ref'){include(shape.name);if(shape.constraint)visit(shape.constraint);}else if(shape.kind==='array')visit(shape.item);else if(shape.kind==='object')shape.fields.forEach(f=>visit(f.shape));}
  include(name);
  const model={...contracts,declarations:contracts.declarations.filter(d=>included.has(d.name)),operations:[]};
  // Scope declarations, not fields: relationships retain references to other entities.
  const entityDeclarations=new Set(localContracts(contracts,[name]).declarations.map(d=>d.name));
  function sqlFor(model:typeof relational){const relation=model?.relations.get(name);return relation?[relation.projection?renderView(relation,model!.relations.get(relation.projection.source)!,model!.relations,options.sql?.sapCompatibility):renderTable(relation,options.sql?.sapCompatibility),...renderForeignKeys(relation,options.sql?.sapCompatibility)].join('\n\n'):'';}
  const flags=entityTransportFlags(csn.definitions[name],name);
  const typeboxContracts:NonNullable<FlowEntityData['typeboxContracts']>={};
  for(const mode of ['read','create','update'] as const){
   if(mode==='create'&&flags.denyCreate||mode==='update'&&flags.denyUpdate)continue;
   typeboxContracts[mode]={code:emitTypeBox(transportModel(model,mode),entityDeclarations)};
  }
  const related=edges.filter(e=>e.source===name||e.target===name);
  return {id:name,type:'entity',data:{
   markdown:emitMarkdown(contractCsn,model,{entityFragment:true,selectedEntity:name}),
   relationshipsMarkdown:'## Relationships\n\n'+(related.length?related.map(e=>e.data.markdown).join('\n\n'):'No explicit associations or compositions.'),
   sql:sqlFor(relational),
   typescript:emitTypeScript(model,entityDeclarations),
   typebox:emitTypeBox(model,entityDeclarations),typeboxContracts,
  }};
 });
 return {nodes,edges};
}
