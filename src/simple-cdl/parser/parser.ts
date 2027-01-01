import { CdlSyntaxError } from '../errors.ts';
import { recognisedDefinitionKinds, isSupportedDefinition } from '../csn/supported.ts';
import { CstParser, type IToken, type CstNode } from 'chevrotain';
import { tokens, Atom, Name, keywords as K, At, Colon, Semicolon, Comma, Dot, DocComment,
  StringLiteral, LBrace, RBrace, LParen, RParen, LBracket, RBracket } from '../lexer/tokens.ts';
import { tokenize } from '../lexer/lexer.ts';
import { fail } from '../diagnostics.ts';

class SyntaxParser extends CstParser {
  constructor() { super(tokens, { maxLookahead: 1 }); this.performSelfAnalysis(); }
  is(...words: string[]): boolean { return words.includes(this.LA(1).image.toLowerCase()); }
  includesAhead(): boolean {
    if (this.is('many', 'array')) return false;
    let i = 2;
    while (['.', ','].includes(this.LA(i).image)) i += 2;
    return this.LA(i).image === '{';
  }
  directiveAhead(): boolean {
    let i = 1;
    while (this.LA(i).tokenType === DocComment) i++;
    return ['namespace', 'using'].includes(this.LA(i).image.toLowerCase());
  }
  source = this.RULE('source', () => {
    this.MANY(() => this.OR([
      { GATE: () => this.directiveAhead(), ALT: () => {
        // Source directives do not carry declaration documentation.
        this.MANY2(() => this.CONSUME(DocComment));
        this.OR2([
          { ALT: () => this.SUBRULE(this.namespace) },
          { ALT: () => this.SUBRULE(this.importDeclaration) },
        ]);
      } },
      { ALT: () => this.SUBRULE(this.declaration) },
    ]));
  });
  namespace = this.RULE('namespace', () => { this.CONSUME(K.namespace); this.SUBRULE(this.name); this.CONSUME(Semicolon); });
  name = this.RULE('name', () => { this.CONSUME(Name); this.MANY(() => { this.CONSUME(Dot); this.CONSUME2(Name); }); });
  importBinding = this.RULE('importBinding', () => { this.SUBRULE(this.name); this.OPTION(() => { this.CONSUME(K.as); this.CONSUME(Name); }); });
  importDeclaration = this.RULE('importDeclaration', () => {
    this.CONSUME(K.using);
    this.OR([
      { ALT: () => { this.CONSUME(LBrace); this.SUBRULE(this.importBinding); this.MANY(() => { this.CONSUME(Comma); this.SUBRULE2(this.importBinding); }); this.CONSUME(RBrace); } },
      { ALT: () => this.SUBRULE3(this.importBinding) },
    ]);
    this.CONSUME(K.from); this.CONSUME(StringLiteral); this.CONSUME(Semicolon);
  });
  decorations = this.RULE('decorations', () => this.MANY(() => this.OR([
    { ALT: () => this.CONSUME(DocComment) },
    { ALT: () => { this.CONSUME(At); this.OR2([
      { ALT: () => { this.CONSUME(LParen); this.SUBRULE(this.annotation); this.MANY2(() => { this.CONSUME(Comma); this.SUBRULE2(this.annotation); }); this.CONSUME(RParen); } },
      { ALT: () => this.SUBRULE3(this.annotation) },
    ]); } },
  ])));
  annotation = this.RULE('annotation', () => { this.SUBRULE(this.name); this.OPTION(() => { this.CONSUME(Colon); this.SUBRULE(this.annotationValue); }); });
  annotationValue = this.RULE('annotationValue', () => this.OR([
    { ALT: () => { this.CONSUME(LBracket); this.OPTION(() => { this.SUBRULE(this.annotationValue); this.MANY(() => { this.CONSUME(Comma); this.OPTION2(() => this.SUBRULE2(this.annotationValue)); }); }); this.CONSUME(RBracket); } },
    { ALT: () => { this.CONSUME(LBrace); this.OPTION3(() => { this.SUBRULE(this.annotation); this.MANY2(() => { this.CONSUME2(Comma); this.OPTION4(() => this.SUBRULE2(this.annotation)); }); }); this.CONSUME(RBrace); } },
    { ALT: () => this.SUBRULE(this.parentheses) },
    { GATE: () => /^[$A-Za-z_]/.test(this.LA(1).image), ALT: () => this.SUBRULE(this.name) },
    { ALT: () => this.SUBRULE(this.literal) },
  ]));
  literal = this.RULE('literal', () => {
    this.OPTION({ GATE: () => this.is('+', '-', '#'), DEF: () => this.CONSUME(Atom) });
    this.CONSUME2(Atom);
  });
  declaration = this.RULE('declaration', () => {
    this.SUBRULE(this.decorations);
    this.OR([
      { GATE: () => this.is('action', 'function'), ALT: () => this.SUBRULE(this.operation) },
      { GATE: () => this.is('extend', 'annotate'), ALT: () => this.SUBRULE(this.extension) },
      { GATE: () => (recognisedDefinitionKinds as readonly string[]).includes(this.LA(1).image.toLowerCase()) && !isSupportedDefinition(this.LA(1).image.toLowerCase()), ALT: () => this.SUBRULE(this.excludedDeclaration) },
      { ALT: () => this.SUBRULE(this.dataDefinition) },
    ]);
  });
  dataDefinition = this.RULE('dataDefinition', () => {
    this.OR([
      { ALT: () => this.CONSUME(K.entity) }, { ALT: () => this.CONSUME(K.type) },
      { ALT: () => this.CONSUME(K.aspect) }, { ALT: () => this.CONSUME(K.event) },
    ]);
    this.SUBRULE(this.name); this.SUBRULE(this.decorations);
    this.OR2([
      { ALT: () => { this.CONSUME(Colon); this.OR3([
        { GATE: () => this.is('projection'), ALT: () => this.SUBRULE(this.projection) },
        { GATE: () => this.includesAhead(), ALT: () => { this.SUBRULE2(this.name); this.MANY(() => { this.CONSUME(Comma); this.SUBRULE3(this.name); }); this.SUBRULE(this.structure); } },
        { ALT: () => this.SUBRULE(this.typeExpression) },
      ]); } },
      { ALT: () => { this.CONSUME(K.as); this.OR4([
        { GATE: () => this.is('projection'), ALT: () => this.SUBRULE2(this.projection) },
        { ALT: () => this.SUBRULE(this.expression) },
      ]); } },
      { ALT: () => this.SUBRULE2(this.structure) },
    ]);
    this.OPTION(() => this.CONSUME(Semicolon));
  });
  operation = this.RULE('operation', () => {
    this.OR([{ ALT: () => this.CONSUME(K.action) }, { ALT: () => this.CONSUME(K.function) }]);
    this.SUBRULE(this.name); this.CONSUME(LParen);
    this.OPTION(() => { this.SUBRULE(this.member); this.MANY(() => { this.CONSUME(Comma); this.SUBRULE2(this.member); }); });
    this.CONSUME(RParen); this.OPTION2(() => { this.CONSUME(K.returns); this.SUBRULE(this.typeExpression); }); this.CONSUME(Semicolon);
  });
  structure = this.RULE('structure', () => {
    this.CONSUME(LBrace); this.MANY(() => { this.SUBRULE(this.member); this.CONSUME(Semicolon); }); this.CONSUME(RBrace);
  });
  member = this.RULE('member', () => {
    this.SUBRULE(this.decorations);
    this.OPTION({ GATE: () => this.is('key', 'virtual'), DEF: () => this.CONSUME(Atom) });
    this.CONSUME(Name); this.SUBRULE2(this.decorations); this.CONSUME(Colon); this.SUBRULE(this.typeExpression);
    this.SUBRULE3(this.decorations);
    this.OPTION2({ GATE: () => this.is('='), DEF: () => { this.CONSUME2(Atom); this.SUBRULE(this.expression); this.OPTION3(() => this.CONSUME(K.stored)); } });
    this.SUBRULE4(this.decorations);
  });
  typeExpression = this.RULE('typeExpression', () => {
    this.OR([
      { GATE: () => this.is('many', 'array'), ALT: () => {
        this.OR2([{ ALT: () => this.CONSUME(K.many) }, { ALT: () => { this.CONSUME(K.array); this.CONSUME(K.of); } }]);
        this.SUBRULE(this.typeExpression);
      } },
      { ALT: () => this.SUBRULE(this.structure) },
      { GATE: () => this.is('association', 'composition'), ALT: () => this.SUBRULE(this.relationship) },
      { GATE: () => this.is('type') && this.LA(2).image.toLowerCase() === 'of', ALT: () => {
        this.CONSUME(K.type); this.CONSUME2(K.of); this.SUBRULE(this.name);
        this.OPTION8(() => { this.CONSUME2(Colon); this.SUBRULE4(this.name); });
      } },
      { ALT: () => { this.SUBRULE2(this.name); this.OPTION(() => { this.CONSUME(Colon); this.SUBRULE3(this.name); }); this.OPTION2(() => this.SUBRULE(this.parentheses)); } },
    ]);
    this.OPTION3(() => { this.CONSUME(K.enum); this.CONSUME(LBrace); this.MANY(() => {
      this.SUBRULE(this.decorations); this.CONSUME(Name);
      this.OPTION4({ GATE: () => this.is('='), DEF: () => { this.CONSUME(Atom); this.SUBRULE(this.literal); } });
      this.SUBRULE2(this.decorations); this.CONSUME(Semicolon);
    }); this.CONSUME(RBrace); });
    this.OPTION5(() => { this.OPTION6(() => this.CONSUME(K.not)); this.CONSUME(K.null); });
    this.OPTION7(() => { this.CONSUME(K.default); this.SUBRULE2(this.literal); });
  });
  relationship = this.RULE('relationship', () => {
    this.CONSUME(Name); this.CONSUME2(Name);
    this.OPTION({ GATE: () => this.is('one', 'many'), DEF: () => this.CONSUME3(Name) });
    this.OR([{ ALT: () => this.SUBRULE(this.structure) }, { ALT: () => this.SUBRULE(this.name) }]);
    this.OPTION2(() => { this.CONSUME(K.on); this.SUBRULE(this.expression); });
  });
  projection = this.RULE('projection', () => {
    this.CONSUME(K.projection); this.CONSUME(K.on); this.SUBRULE(this.name);
    this.OPTION(() => this.SUBRULE(this.braces));
    this.OPTION2(() => { this.CONSUME(K.excluding); this.SUBRULE2(this.braces); });
  });
  extension = this.RULE('extension', () => {
    this.OR([{ ALT: () => this.CONSUME(K.extend) }, { ALT: () => this.CONSUME(K.annotate) }]);
    this.MANY({ GATE: () => !this.is('{', ';') && this.LA(1).image !== '', DEF: () => this.SUBRULE(this.item) });
    this.OPTION(() => this.SUBRULE(this.braces)); this.OPTION2(() => this.CONSUME(Semicolon));
  });
  excludedDeclaration = this.RULE('excludedDeclaration', () => {
    this.CONSUME(Name); this.SUBRULE(this.name);
    this.OPTION(() => this.SUBRULE(this.braces)); this.OPTION2(() => this.CONSUME(Semicolon));
  });
  expression = this.RULE('expression', () => this.AT_LEAST_ONE({
    GATE: () => !this.is(';', '}', ')', ',', '@', 'stored') && this.LA(1).image !== '',
    DEF: () => this.SUBRULE(this.item),
  }));
  braces = this.RULE('braces', () => { this.CONSUME(LBrace); this.MANY(() => this.SUBRULE(this.item)); this.CONSUME(RBrace); });
  parentheses = this.RULE('parentheses', () => { this.CONSUME(LParen); this.MANY(() => this.SUBRULE(this.item)); this.CONSUME(RParen); });
  brackets = this.RULE('brackets', () => { this.CONSUME(LBracket); this.MANY(() => this.SUBRULE(this.item)); this.CONSUME(RBracket); });
  item = this.RULE('item', () => this.OR([
    { ALT: () => this.CONSUME(Atom) }, { ALT: () => this.SUBRULE(this.braces) },
    { ALT: () => this.SUBRULE(this.parentheses) }, { ALT: () => this.SUBRULE(this.brackets) },
  ]));
}
const parser = new SyntaxParser();
export function syntaxTree(source: string, filename: string): CstNode {
  parser.input = tokenize(source, filename);
  const tree = parser.source();
  const error = parser.errors[0];
  if (error) fail(CdlSyntaxError, error.message, {
    file: filename, offset: Number.isFinite(error.token.startOffset) ? error.token.startOffset : source.length,
    line: Number.isFinite(error.token.startLine) ? error.token.startLine! : source.split('\n').length,
    column: Number.isFinite(error.token.startColumn) ? error.token.startColumn! : (source.split('\n').at(-1)?.length ?? 0) + 1,
  });
  return tree;
}
export function orderedTokens(tree: CstNode): IToken[] {
  const result: IToken[] = [];
  for (const children of Object.values(tree.children)) for (const child of children) {
    if ('tokenType' in child) result.push(child); else result.push(...orderedTokens(child));
  }
  return result.sort((a, b) => a.startOffset - b.startOffset);
}
