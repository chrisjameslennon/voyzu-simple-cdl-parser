import { CdlSyntaxError, UnsupportedFeatureError, UnsupportedDefinitionError } from '../errors.ts';
import { recognisedDefinitionKinds, isSupportedDefinition } from '../csn/supported.ts';
import type { IToken } from 'chevrotain';
import { syntaxTree, orderedTokens } from '../parser/parser.ts';
import { fail, type Span } from '../diagnostics.ts';
import type { Annotation, AnnotationValue, Declaration, Expression, SourceFileAst, TypeExpression } from './nodes.ts';

export class AstReader {
  tokens: IToken[]; filename: string; index = 0;
  constructor(tokens: IToken[], filename: string) { this.tokens = tokens; this.filename = filename; }
  peek(n = 0): string { return this.tokens[this.index + n]?.image ?? ''; }
  span(): Span { const t = this.tokens[this.index] ?? this.tokens.at(-1); return { file: this.filename, offset: t?.startOffset ?? 0, line: t?.startLine ?? 1, column: t?.startColumn ?? 1 }; }
  take(): string { if (!this.peek()) this.error('Unexpected end of source'); return this.tokens[this.index++].image; }
  eat(s: string): boolean { if (this.peek().toLowerCase() !== s.toLowerCase()) return false; this.index++; return true; }
  expect(s: string): void { if (!this.eat(s)) this.error(`Expected ${JSON.stringify(s)}, found ${JSON.stringify(this.peek())}`); }
  error(message: string): never { return fail(CdlSyntaxError, message, this.span()); }
  unsupported(feature: string): never { return fail(UnsupportedFeatureError, `Simple CDL does not support ${feature}`, this.span()); }
  identifier(): string {
    const s = this.peek();
    if (s.startsWith('![')) { this.take(); return s.slice(2, -1).replaceAll(']]', ']'); }
    if (s.startsWith('"')) { this.take(); return s.slice(1, -1).replaceAll('""', '"'); }
    if (!/^[$A-Za-z_][$\w]*$/.test(s)) this.error(`Expected identifier, found ${JSON.stringify(s)}`);
    return this.take();
  }
  name(): string { let name = this.identifier(); while (this.eat('.')) name += '.' + this.identifier(); return name; }
  string(): string {
    const s = this.take();
    if (s.startsWith("'")) return s.slice(1, -1).replaceAll("''", "'");
    if (s.startsWith('`')) return s.slice(1, -1).replace(/\\(u\{[\da-f]+\}|u[\da-f]{4}|x[\da-f]{2}|[\s\S])/gi, (_, e: string) => {
      if (e.startsWith('u{')) return String.fromCodePoint(parseInt(e.slice(2, -1), 16));
      if (/^[ux]/.test(e)) return String.fromCodePoint(parseInt(e.slice(1), 16));
      return ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', '0': '\0' } as Record<string, string>)[e] ?? e;
    });
    return this.error('Expected string literal');
  }
  literal(): Expression {
    if (this.peek().startsWith("'") || this.peek().startsWith('`')) return { kind: 'literal', value: this.string() };
    if (this.eat('#')) return { kind: 'symbol', name: this.identifier() };
    for (const [word, value] of [['true', true], ['false', false], ['null', null]] as const) if (this.eat(word)) return { kind: 'literal', value };
    let sign = ''; if (this.peek() === '-' || this.peek() === '+') sign = this.take();
    if (/^\d/.test(this.peek())) { const raw = sign + this.take(); return { kind: 'literal', value: Number(raw), raw }; }
    return this.error('Expected literal');
  }
  annotationValue(allowReference = false): AnnotationValue {
    if (this.eat('[')) { const values: AnnotationValue[] = []; while (!this.eat(']')) { values.push(this.annotationValue(allowReference)); if (!this.eat(',')) { this.expect(']'); break; } } return values; }
    if (this.eat('{')) { const value: Record<string, AnnotationValue> = Object.create(null); while (!this.eat('}')) { const name = this.name(); this.expect(':'); value[name] = this.annotationValue(); if (!this.eat(',')) { this.expect('}'); break; } } return value; }
    if (this.peek() === '(' || this.peek() === '_' || this.peek() === '...') this.unsupported('annotation expressions');
    if (allowReference && /^[$A-Za-z_]/.test(this.peek()) && !['true','false','null'].includes(this.peek().toLowerCase())) return { '=': this.name() };
    const value = this.literal();
    if (value.kind === 'literal') return value.value;
    if (value.kind === 'symbol') return { '#': value.name };
    return this.error('Invalid annotation value');
  }
  decorations(): { annotations: Annotation[]; doc?: string } {
    const annotations: Annotation[] = []; let doc: string | undefined;
    while (this.peek() === '@' || this.peek().startsWith('/**')) {
      if (this.peek().startsWith('/**')) {
        const raw = this.take().slice(3, -2).split(/\r?\n/).map(s => s.replace(/^\s*\* ?/, '')).join('\n').trim();
        doc = raw; continue;
      }
      this.expect('@'); const grouped = this.eat('(');
      do { const name = this.name(); const value = this.eat(':') ? this.annotationValue(name.startsWith('assert.unique.')) : true; annotations.push({ name, value }); } while (grouped && this.eat(','));
      if (grouped) this.expect(')');
    }
    return { annotations, ...(doc === undefined ? {} : { doc }) };
  }
  decorate(node: Declaration): void { const extra = this.decorations(); node.annotations.push(...extra.annotations); if (extra.doc !== undefined) node.doc = extra.doc; }
  members(end = '}'): Declaration[] {
    const members: Declaration[] = [];
    while (!this.eat(end)) {
      const span = this.span(), decorations = this.decorations(); const key = this.eat('key');
      const virtual = this.eat('virtual');
      const member: Declaration = { kind: 'element', name: this.identifier(), span, ...decorations, ...(key ? { key } : {}), ...(virtual ? { virtual } : {}) };
      this.decorate(member); this.expect(':'); member.type = this.type(); this.decorate(member);
      if (this.eat('=')) { member.value = this.expression(new Set([';', end, 'stored', ','])); member.stored = this.eat('stored'); }
      this.decorate(member); members.push(member);
      if (end === ')') { if (!this.eat(',')) { this.expect(')'); break; } }
      else this.expect(';');
    }
    return members;
  }
  type(): TypeExpression {
    let type: TypeExpression;
    if (this.eat('many') || (this.eat('array') && (this.expect('of'), true))) type = { items: this.type() };
    else if (this.eat('{')) type = { elements: this.members() };
    else if (['association', 'composition'].includes(this.peek().toLowerCase())) {
      const relationship = this.take().toLowerCase() === 'association' ? 'Association' : 'Composition'; this.expect(relationship === 'Association' ? 'to' : 'of');
      const many = this.eat('many'); if (!many) this.eat('one');
      type = { relationship, many };
      if (this.eat('{')) type.targetElements = this.members(); else type.target = this.name();
      if (this.eat('on')) type.on = this.expression(new Set([';', '@', ',', ')']), true);
    } else if (this.eat('type')) {
      this.expect('of'); type = { elementPath: this.name().split('.'), localTypeOf: true };
      if (this.eat(':')) { type.name = type.elementPath!.join('.'); type.elementPath = this.name().split('.'); type.localTypeOf = false; }
    } else {
      type = { name: this.name() };
      if (this.eat(':')) { type.elementPath = this.name().split('.'); }
      if (this.eat('(')) { type.facets = []; do { const value = this.literal(); if (value.kind !== 'literal' || typeof value.value !== 'number') this.error('Expected numeric type facet'); type.facets.push(value.value); } while (this.eat(',')); this.expect(')'); }
    }
    if (this.eat('enum')) {
      this.expect('{'); type.enum = [];
      while (!this.eat('}')) { const span = this.span(), deco = this.decorations(); const entry: Declaration = { kind: 'enum', name: this.identifier(), span, ...deco }; if (this.eat('=')) entry.value = this.literal(); this.decorate(entry); this.expect(';'); type.enum.push(entry); }
    }
    if (this.eat('not')) { this.expect('null'); type.notNull = true; }
    else if (this.eat('null')) type.notNull = false;
    if (this.eat('default')) {
      if (this.peek() === '$now') type.default = { kind: 'reference', path: [this.take()] };
      else if (this.eat('current_timestamp')) type.default = { kind: 'reference', path: ['current_timestamp'] };
      else type.default = this.literal();
    }
    return type;
  }
  expression(stops: Set<string>, trailingNotNull = false): Expression {
    const parts: (Expression | string)[] = [];
    const keywords = new Set(['case','when','then','else','end','and','or','not','is','like','between','in','exists']);
    while (this.peek() && !stops.has(this.peek())) {
      // A relationship's trailing NOT NULL belongs to the element, not its ON
      // condition. Keep IS NOT NULL inside the condition and nested expressions.
      if (trailingNotNull && parts.length && parts.at(-1) !== 'is' &&
          this.peek().toLowerCase() === 'not' && this.peek(1).toLowerCase() === 'null' &&
          (stops.has(this.peek(2)) || this.peek(2).toLowerCase() === 'default')) break;
      if (this.eat('(')) { const inner = this.expression(new Set([')'])); this.expect(')'); parts.push({ kind: 'expression', parts: inner.kind === 'expression' ? inner.parts : [inner] }); }
      else if (/^['`\d]/.test(this.peek()) || ['true','false','null','#'].includes(this.peek()) || (['-','+'].includes(this.peek()) && /^\d/.test(this.peek(1)) && (parts.length === 0 || typeof parts.at(-1) === 'string'))) parts.push(this.literal());
      else if (keywords.has(this.peek().toLowerCase())) parts.push(this.take().toLowerCase());
      else if (/^[$A-Za-z_]/.test(this.peek())) parts.push({ kind: 'reference', path: this.name().split('.') });
      else if (/^(\|\||[+*/%=?<>!:-]|<=|>=|==|!=|<>)$/.test(this.peek())) parts.push(this.take());
      else this.error(`Unexpected expression token ${this.peek()}`);
    }
    if (!parts.length) this.error('Expected expression');
    return parts.length === 1 && typeof parts[0] !== 'string' ? parts[0] : { kind: 'expression', parts };
  }
  declaration(): Declaration {
    const span = this.span(), deco = this.decorations(); const kind = this.take().toLowerCase() as Declaration['kind'];
    if ((recognisedDefinitionKinds as readonly string[]).includes(kind) && !isSupportedDefinition(kind)) fail(UnsupportedDefinitionError, `Definition kind '${kind}' is not supported by Simple CDL.`, span);
    if (!isSupportedDefinition(kind) && !['extend','annotate'].includes(kind)) this.error(`Expected definition, found ${kind}`);
    const extensionKind = kind === 'extend' && ['entity', 'type', 'aspect', 'projection'].includes(this.peek()) ? this.take() : undefined;
    const node: Declaration = { kind, name: this.name(), span, ...deco }; this.decorate(node);
    if (kind === 'extend' || kind === 'annotate') {
      if (kind === 'extend') this.expect('with'); else this.eat('with');
      this.decorate(node);
      if (this.eat('columns') || extensionKind === 'projection') {
        this.expect('{'); node.projection = { source: node.name, columns: [] };
        while (!this.eat('}')) { node.projection.columns!.push(this.name()); if (!this.eat(',')) { this.expect('}'); break; } }
      } else if (this.eat('{')) node.declarations = kind === 'annotate' ? this.annotatedMembers() : this.members();
      else if (kind === 'extend') { node.includes = [this.name()]; while (this.eat(',')) node.includes.push(this.name()); }
      this.eat(';'); return node;
    }
    if (kind === 'action' || kind === 'function') { this.expect('('); node.parameters = this.members(')'); if (this.eat('returns')) node.returns = this.type(); this.expect(';'); return node; }
    const colon = this.eat(':');
    if (this.eat('as') || (colon && this.peek() === 'projection')) {
      if (this.peek() === 'select') this.unsupported('views');
      this.expect('projection'); this.expect('on'); node.projection = { source: this.name() };
      if (this.eat('{')) { node.projection.columns = []; while (!this.eat('}')) { node.projection.columns.push(this.eat('*') ? '*' : this.name()); if (!this.eat(',')) { if (this.peek() !== '}') this.unsupported('projection aliases or expressions'); this.expect('}'); break; } } }
      if (this.eat('excluding')) { this.expect('{'); node.projection.excluding = []; while (!this.eat('}')) { node.projection.excluding.push(this.identifier()); if (!this.eat(',')) { this.expect('}'); break; } } }
      this.expect(';'); return node;
    }
    if (colon && (kind === 'entity' || kind === 'aspect' || kind === 'type' && this.hasIncludesBody())) {
      node.includes = [this.name()]; while (this.eat(',')) node.includes.push(this.name());
      this.expect('{'); node.type = { elements: this.members() }; this.eat(';');
    } else if (colon) {
      node.type = this.type();
      if (node.type.enum || node.type.elements || node.type.items?.elements) this.eat(';');
      else { this.decorate(node); this.expect(';'); }
    }
    else if (this.eat('{')) { node.type = { elements: this.members() }; this.eat(';'); }
    else this.error('Expected type or definition body');
    return node;
  }
  annotatedMembers(): Declaration[] {
    const declarations: Declaration[] = [];
    while (!this.eat('}')) {
      const span = this.span(), deco = this.decorations();
      const declaration: Declaration = { kind: 'element', name: this.identifier(), span, ...deco };
      this.decorate(declaration);
      if (this.eat('{')) declaration.declarations = this.annotatedMembers();
      this.eat(';'); declarations.push(declaration);
    }
    return declarations;
  }
  hasIncludesBody(): boolean {
    if (['many', 'array'].includes(this.peek().toLowerCase())) return false;
    let i = this.index + 1;
    while (['.', ','].includes(this.tokens[i]?.image)) i += 2;
    return this.tokens[i]?.image === '{';
  }
  source(): SourceFileAst {
    const source: SourceFileAst = { kind: 'source', filename: this.filename, simpleCdl: false, imports: [], declarations: [] };
    while (this.peek()) {
      // Discard documentation preceding source directives, not definitions.
      let i = 0;
      while (this.peek(i).startsWith('/**')) i++;
      if (['namespace', 'using'].includes(this.peek(i).toLowerCase())) this.index += i;
      if (this.eat('namespace')) { source.namespace = this.name(); this.expect(';'); }
      else if (this.eat('using')) {
        const span = this.span(); const grouped = this.eat('{'); const bindings: { name: string; alias: string }[] = [];
        do { const name = this.name(); const alias = this.eat('as') ? this.identifier() : name.split('.').at(-1)!; bindings.push({ name, alias }); } while (grouped && this.eat(','));
        if (grouped) this.expect('}'); this.expect('from'); const from = this.string(); this.expect(';'); source.imports.push({ span, from, bindings });
      } else { const d = this.declaration(); source.declarations.push(d); if (d.annotations.some(a => a.name === 'voyzu.simplecdl')) source.simpleCdl = true; }
    }
    return source;
  }
}
export function parse(source: string, filename = '<input>.cds'): SourceFileAst {
  return new AstReader(orderedTokens(syntaxTree(source, filename)), filename).source();
}
