# SAP CDL comment fixtures

These fixtures test the three comment forms documented by SAP CDL.

Compile with doc-comment capture enabled:

```sh
cds compile <file>.cds --docs
```

or programmatically with `docs: true`.

Expected behavior:

- `// ...` line comments are discarded and do not appear in CSN.
- `/* ... */` ordinary block comments are discarded and do not appear in CSN.
- `/** ... */` doc comments are retained as the CSN `doc` property when docs are enabled.

Each fixture uses the same minimal string type plus `default 'hello'` so that the only intended difference between the three outputs is the presence of `doc` on the doc-comment fixture.
