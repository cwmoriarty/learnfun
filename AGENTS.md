# learnfun Production Compatibility Contract

`learnfun` (`https://learnfun.cwmoriarty.com` and iOS/iPadOS `com.cwmoriarty.learnfun`) is in **production**. Every account created now must remain valid, sign-in-capable, and lossless in all future versions.

## Immutable Production Contracts (Never Break)

1. **Cloudflare D1 (`learnfun-db`, `21a2885f-190d-48ba-9bed-2d3b2a4c7924`)**
   - Never drop tables, truncate rows, or reset migrations in production.
   - All future SQL migrations in `migrations/` must be strictly additive (new tables or `ALTER TABLE ... ADD COLUMN` with safe defaults).
2. **Passcode IDs, Order & Hashing (`src/engine/pictureAuth.ts`, `worker/index.ts`)**
   - Never rename, remove, or reorder any of the 80 items in `PASSCODE_CATEGORIES` (`an_*`, `fd_*`, `vh_*`, `lt_*`, `cl_*`) or any of the 16 legacy items in `PASSWORD_PICTURES` — both D1 hashes and written-down 7-digit Passcode Numbers depend on exact IDs and indices `0..15`.
   - Never change `PASSCODE_DOMAIN_PEPPER` (`learnfun-global-passcode-v1`), `hashSequence` (`${familySalt}::${sequence.join('>')}`), or `SYNC_CODE_ALPHABET` (`23456789ABCDEFGHJKLMNPQRSTUVWXYZ`).
   - If a future version introduces a v3 passcode format, keep v1 (4-picture) and v2 (5-picture + 7-digit number) login and storage paths working alongside it.
3. **FamilySpace JSON Schema (`src/engine/familyCodec.ts`, `src/types/models.ts`)**
   - `importFamilyJson` must always accept snapshots exported or stored by any earlier version (filling defaults for any newly added optional fields and ignoring unknown fields gracefully).
   - Never make an existing optional field required without a default fallback in `importFamilyJson`.
4. **Regression Guard**
   - Golden compatibility tests in `src/engine/engine.test.ts` freeze all 80 v2 IDs, 16 v1 IDs, hash formats, and 7-digit number encodings. Never weaken or delete these tests.
