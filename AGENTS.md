# AGENTS.md

## Documentation

### Writing style

- Write for a competent developer who is unfamiliar with this project.
- Use natural, plain English and established technical terminology.
- Prefer concrete descriptions over abstract language.
- Avoid invented terminology, unnecessary formality and legalistic prose.
- Be concise. Include only information that serves the purpose of the document.
- Avoid repetition, redundant explanations and unnecessary qualifiers.
- Do not achieve conciseness by compressing multiple complex ideas into a single sentence.
- Use examples where they explain something more effectively than prose.
- Aim for the clarity and economy of well-written Go, Stripe and PostgreSQL documentation.

The objective is to minimise the reader's effort, not simply to minimise the word count.

### Document balance

Treat each document as a coherent whole, not a historical record of incremental changes.

- Give topics a level of detail proportionate to their importance.
- Do not give recently implemented features disproportionate attention.
- Integrate new information into the existing structure rather than automatically adding new sections.
- Match the level of detail, tone and structure of surrounding content.
- Consolidate related information and remove superseded content.
- Avoid documenting every implementation decision, edge case or historical discussion unless it is relevant to the document's purpose.

After making changes, review the entire document for balance, consistency and unnecessary length.

### Document responsibilities

Each document has a distinct purpose.

- **README.md:** Introduce the library and explain how to use it. Follow the conventions of a good npm package README.
- **docs/spec.md:** Define the supported CDL language and canonical CSN representation.
- **docs/parser-specs.md:** Define parser and output generation behaviour.
- **AGENTS.md:** Provide instructions and conventions for AI agents.

Do not duplicate information unnecessarily across documents. Reference the authoritative document where appropriate.

### Technical specifications

Specifications define what the software does or must do, rather than explaining its development history.

- State rules directly and unambiguously.
- Distinguish supported behaviour from limitations and proposed changes.
- Avoid implementation details unless they are necessary to define behaviour.
- Use tables and structured examples where they improve clarity or conciseness.
- Do not assume that technical precision requires dense prose.
- Maintain a single authoritative specification for both human and AI readers.

### Documentation changes

When creating or updating documentation, review technical accuracy and editorial quality separately.

Check that:

- Technical meaning is accurate and preserved.
- The content belongs in the document.
- The level of detail is justified.
- The document remains balanced as a whole.
- The same information is not repeated elsewhere.
- The wording is as simple and concise as reasonably possible.

Do not add documentation merely because a change has been made. Document the resulting behaviour, not the process of arriving at it.
