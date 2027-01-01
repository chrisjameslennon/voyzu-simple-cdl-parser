/** Recognised definition keywords, separate from the supported subset. */
export const definitionKinds = ['entity','type','aspect','action','function','event'] as const;
export type DefinitionKind = typeof definitionKinds[number];
export const recognisedDefinitionKinds = [...definitionKinds, 'service', 'context', 'view'] as const;
export function isSupportedDefinition(kind: string): kind is DefinitionKind {
  return (definitionKinds as readonly string[]).includes(kind);
}

/** The documented Simple CDL scalar subset. */
export const supportedBuiltinTypes = ['String','LargeString','Boolean','Integer','Double','Date','Time','Timestamp','UUID','Map'] as const;
export type SupportedBuiltinType = typeof supportedBuiltinTypes[number];
export const recognisedBuiltinTypes = [...supportedBuiltinTypes,'Binary','LargeBinary','Int16','Int32','Int64','Integer16','Integer32','Integer64','UInt8','Decimal','DecimalFloat','DateTime','Vector'] as const;
export function isSupportedBuiltinType(name: string): name is SupportedBuiltinType {
  return (supportedBuiltinTypes as readonly string[]).includes(name);
}
