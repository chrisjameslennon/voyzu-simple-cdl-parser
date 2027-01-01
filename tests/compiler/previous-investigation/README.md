# Further investigation

Independent, minimal CDL probes for unresolved SAP PostgreSQL SQL-generation questions. Each file has a JSDoc comment describing the comparison. These are exploratory models, not assertions of SAP behaviour. Some probes intentionally test rejection or unsupported syntax.

Compile each file independently (not as a combined model: entity names repeat). Use documentation capture in both compilers. Save canonical CSN before SQL generation and compare the same SAP CSN through both SQL generators, then repeat with Voyzu CSN to isolate resolver differences.

The repository already pins @sap/cds-compiler 7.1.1. Its existing reference generator uses `sap.compileSync([file], root, {docComment: true})` followed by `sap.to.sql(csn, {sqlDialect: 'postgres', sqlMapping: 'plain'})`. The latter accepts a CSN object, including one loaded from a saved JSON file. Run ordinary integrity defaults first, then explicitly enable database constraints in both generators for relationship probes; verify the SAP option against the installed compiler before doing that second pass.

Suggested outputs alongside each probe: `.sap.csn`, `.csn`, `.sap.sql`, `.sql`, and optionally `.voyzu-from-sap.sql`. Record compilation errors separately by stage. Do not overwrite the input or existing reference suite.

These probes cover the unresolved investigation section, not the established compatibility differences or exclusions. No automatic integration with the existing fixture manifest is intended.
