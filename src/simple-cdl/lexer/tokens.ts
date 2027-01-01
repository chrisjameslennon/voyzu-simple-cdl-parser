import { createToken, Lexer } from 'chevrotain';

export const Atom = createToken({ name: 'Atom', pattern: Lexer.NA });
export const Name = createToken({ name: 'Name', pattern: Lexer.NA });
const atom = (name: string, pattern: RegExp) => createToken({ name, pattern, categories: Atom });
export const Whitespace = createToken({ name: 'Whitespace', pattern: /\s+/, group: Lexer.SKIPPED });
export const LineComment = createToken({ name: 'LineComment', pattern: /\/\/[^\r\n]*/, group: Lexer.SKIPPED });
export const DocComment = atom('DocComment', /\/\*\*[\s\S]*?\*\//);
export const BlockComment = createToken({ name: 'BlockComment', pattern: /\/\*[\s\S]*?\*\//, group: Lexer.SKIPPED });
export const StringLiteral = atom('StringLiteral', /'(?:''|[^'])*'/);
export const BacktickLiteral = atom('BacktickLiteral', /`(?:\\[\s\S]|[^`\\])*`/);
export const QuotedIdentifier = createToken({ name: 'QuotedIdentifier', pattern: /!\[(?:\]\]|[^\]])*\]|"(?:""|[^"])*"/, categories: [Atom, Name] });
export const NumberLiteral = atom('NumberLiteral', /\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);
export const Identifier = createToken({ name: 'Identifier', pattern: /[$A-Za-z_][$\w]*/, categories: [Atom, Name] });
export const keywords = Object.fromEntries('namespace using from as entity type aspect action function event extend annotate with projection on many one array of enum key virtual not null default returns stored context view excluding'.split(' ').map(word => [word,
  createToken({ name: `Keyword_${word}`, pattern: new RegExp(word + '\\b', 'i'), longer_alt: Identifier, categories: [Atom, Name] }),
]));
export const Operator = atom('Operator', /\|\||<=|>=|==|!=|<>|\.\.\.|[+\-*/%=<>!?]/);
export const Punctuation = atom('Punctuation', /[@#.:,;]/);
export const At = atom('At', /@/);
export const Colon = atom('Colon', /:/);
export const Semicolon = atom('Semicolon', /;/);
export const Comma = atom('Comma', /,/);
export const Dot = atom('Dot', /\./);
export const LBrace = createToken({ name: 'LBrace', pattern: /\{/ });
export const RBrace = createToken({ name: 'RBrace', pattern: /\}/ });
export const LParen = createToken({ name: 'LParen', pattern: /\(/ });
export const RParen = createToken({ name: 'RParen', pattern: /\)/ });
export const LBracket = createToken({ name: 'LBracket', pattern: /\[/ });
export const RBracket = createToken({ name: 'RBracket', pattern: /\]/ });
export const tokens = [Whitespace, LineComment, DocComment, BlockComment, StringLiteral, BacktickLiteral, QuotedIdentifier,
  NumberLiteral, ...Object.values(keywords), Identifier, Operator, At, Colon, Semicolon, Comma, Dot, Punctuation,
  LBrace, RBrace, LParen, RParen, LBracket, RBracket, Atom, Name];
