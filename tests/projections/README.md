# Simple CDL — Views & Projections fixtures

This pack follows the simplified Simple CDL profile supplied by the user.

## Supported here

Only `as projection on` is tested, in four structural forms:

1. Project everything implicitly.
2. Project everything with an explicit `*`.
3. Project explicitly named elements.
4. Project `*` while excluding named elements.

Views (`as select from`) are intentionally not included. Field aliases and projection expressions are also intentionally excluded.

Every `.cds` file is self-contained and contains its own source entity; none uses `using` or another import.

The two project-everything `.csn.json` files are captured SAP compiler output, including compiler/version metadata. The remaining outputs are normalized expected CSN. All include inferred projection element signatures.

Source references:
- https://cap.cloud.sap/docs/cds/cdl#views--projections
- https://cap.cloud.sap/docs/cds/csn#projections
