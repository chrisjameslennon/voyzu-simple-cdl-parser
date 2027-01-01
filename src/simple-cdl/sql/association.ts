import type {CSN,CsnNode,Json} from '../csn/types.ts';
import {SqlResolver} from './resolver.ts';
import {dictionary,node,reference,sqlError} from './validator.ts';

/** Resolve explicit scalar-column joins without inventing managed FK columns. */
export function associationPairs(csn:CSN,owner:string,path:string[],association:CsnNode):{local:string;target:string}[]{
 const resolver=new SqlResolver(csn),location=owner+'.'+path.join('.');
 if(typeof association.target!=='string')sqlError('Expected an entity target',location);
 const target=resolver.definition(association.target);
 if(target.kind!=='entity')sqlError('Expected an entity target',location);
 const scalar=(definition:CsnNode,parts:string[])=>{
  let value=definition;
  for(const part of parts){value=dictionary(resolver.effective(value,location).elements)[part];if(!value)sqlError('Unknown field '+parts.join('.'),location);}
  value=resolver.effective(value,location);
  if(value.elements||value.items||value.target||value.value||value.virtual)sqlError('ON joins must reference persisted scalar fields',location);
  return value;
 };
 const pairs:{local:string;target:string}[]=[];
 function expression(tokens:Json[]){
  if(tokens.length===1&&Array.isArray(node(tokens[0]).xpr)){expression(node(tokens[0]).xpr as Json[]);return;}
  const and=tokens.indexOf('and');if(and!==-1){expression(tokens.slice(0,and));expression(tokens.slice(and+1));return;}
  if(tokens.length!==3||tokens[1]!=='=')sqlError('ON supports scalar equalities joined with AND only',location);
  const left=reference(tokens[0],location),right=reference(tokens[2],location);
  const isTarget=(ref:string[])=>ref[0]===path.at(-1);
  if(isTarget(left)===isTarget(right))sqlError('ON must join the association target to a local scalar field',location);
  const remote=(isTarget(left)?left:right).slice(1),localRef=isTarget(left)?right:left;
  const local=localRef[0]==='$self'?localRef.slice(1):[...path.slice(0,-1),...localRef];
  const a=scalar(resolver.definition(owner),local),b=scalar(target,remote);
  const normalize=(type:Json|undefined)=>type==='cds.Int32'?'cds.Integer':type;
  if(normalize(a.type)!==normalize(b.type))sqlError('ON fields must have compatible scalar types',location);
  pairs.push({local:local.join('_'),target:remote.join('_')});
 }
 if(!Array.isArray(association.on))sqlError('Expected an ON condition',location);
 expression(association.on);
 // To-one navigation must identify one target, not match an arbitrary row set.
 const keys=Object.entries(dictionary(target.elements)).filter(([,v])=>v.key===true).map(([name])=>name);
 if(!keys.length||keys.some(key=>!pairs.some(pair=>pair.target===key)))sqlError('ON must match all scalar target key fields',location);
 return pairs;
}
