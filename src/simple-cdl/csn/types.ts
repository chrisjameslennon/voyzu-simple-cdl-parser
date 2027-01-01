export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
export interface CsnNode { [key: string]: Json }
export interface CSN<D extends CsnNode = CsnNode> {
  namespace?: string;
  definitions: Record<string, D>;
  meta: { creator: string; compilerCsnFlavor: string };
  $version: string;
}

/** Typed views of canonical CSN constructs. Inference may use CsnNode as a mutable intermediate. */
export type DefinitionKind = import('./supported.ts').DefinitionKind;
export type CsnBuiltinType = `cds.${import('./supported.ts').SupportedBuiltinType}`;
export type CsnReference = CsnNode & { ref: string[] };
export type CsnExpression = CsnNode & ({ ref: string[] } | { val: string | number | boolean | null } | { xpr: Json[] } | { '#': string } | { func: string });
export type CsnScalarElement = CsnNode & { type: string | CsnReference; key?: boolean; notNull?: boolean; length?: number; default?: CsnExpression; value?: CsnExpression };
export type CsnStructuredElement = CsnNode & { elements: Record<string, CsnElement> };
export type CsnArrayElement = CsnNode & { items: CsnElement };
export type CsnAssociation = CsnNode & { type: 'cds.Association'; target: string; keys?: CsnReference[]; on?: Json[] };
export type CsnComposition = CsnNode & { type: 'cds.Composition'; target?: string; targetAspect?: string | CsnStructuredElement; on?: Json[] };
export type CsnElement = CsnScalarElement | CsnStructuredElement | CsnArrayElement | CsnAssociation | CsnComposition;
export type CsnProjection = CsnNode & { from: CsnReference; columns?: (CsnReference | '*')[]; excluding?: string[] };
export type CsnEntity = CsnNode & { kind: 'entity'; elements: Record<string,CsnElement>; projection?: CsnProjection };
export type CsnType = CsnNode & { kind: 'type' };
export type CsnAspect = CsnNode & { kind: 'aspect'; elements: Record<string,CsnElement> };
export type CsnAction = CsnNode & { kind: 'action'; params?: Record<string,CsnElement>; returns?: CsnElement };
export type CsnFunction = CsnNode & { kind: 'function'; params?: Record<string,CsnElement>; returns?: CsnElement };
export type CsnEvent = CsnNode & { kind: 'event' };
export type CsnDefinition = CsnEntity | CsnType | CsnAspect | CsnAction | CsnFunction | CsnEvent;

/** Compiler output, as distinct from unvalidated imported CSN. */
export type InferredCSN = CSN<CsnDefinition>;
