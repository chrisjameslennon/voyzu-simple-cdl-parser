import { sqlError } from './validator.ts';

export function databaseName(name: string): string { return name.replaceAll('.', '_').replaceAll('::', '_'); }
export function identifier(name: string): string {
  if (name.includes('\0')) sqlError('Identifiers cannot contain NUL', name);
  if (new TextEncoder().encode(name).length > 63) sqlError('PostgreSQL identifiers must fit within 63 bytes', name);
  return '"' + name.replaceAll('"', '""') + '"';
}
export function identifierKey(name: string): string { return name; }

// PostgreSQL keywords that cannot be emitted as ordinary identifiers.
// The SAP plain renderer lowercases identifiers requiring quotes.
const reserved = new Set('all analyse analyze and any array as asc asymmetric both case cast check collate collation column concurrently constraint create cross current_catalog current_date current_role current_schema current_time current_timestamp current_user default deferrable desc distinct do else end except false fetch for foreign freeze from full grant group having ilike in initially inner intersect into is isnull join lateral leading left like limit localtime localtimestamp natural not notnull null offset on only or order outer overlaps placing primary references returning right select session_user similar some symmetric table tablesample then to trailing true union unique user using variadic verbose when where window with'.split(' '));
export function sapIdentifier(name: string): string {
  if (name.includes('\0')) sqlError('Identifiers cannot contain NUL', name);
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(name) && !reserved.has(name.toLowerCase())
    ? name : '"' + name.toLowerCase().replaceAll('"', '""') + '"';
}
export function identifierRenderer(sapCompatibility = false): (name: string) => string {
  return sapCompatibility ? sapIdentifier : identifier;
}
