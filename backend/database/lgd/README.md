# Official South India LGD Datasets (`backend/database/lgd/`)

These compact datasets contain authentic administrative hierarchies derived directly from the **Government of India Local Government Directory (`https://lgdirectory.gov.in`)**, via the open archive `planemad/india-local-government-directory` (snapshot commit `6d3d8399813406a0dca398de6298ecfb6001836b`, Dec 2022).

No location names, codes, or parent-child relationships were invented or manually fabricated.

## Included Files

| File | Records | Size | Coverage |
|---|---|---|---|
| `south_india_taluks_lgd.csv` | **1,896** taluks / mandals | ~100 KB | TN (313), KA (230), AP (678), TS (589), KL (78), PY (8) |
| `south_india_villages_lgd.csv.gz` | **80,166** villages / towns | ~642 KB | KA (30,715), TN (18,482), AP (17,950), TS (11,226), KL (1,666), PY (127) |

## Madurai Verification Reference (Tamil Nadu)
- **Taluks (11):** Kalligudi, Madurai East, Madurai North, Madurai South, Madurai West, Melur, Peraiyur, Thirumangalam, Thirupparankundram, Usilampatti, Vadipatti.
- **Villages:** 687 official LGD village records (0 orphaned parent references).

## Known Boundary Limitation
- **Andhra Pradesh post-2022 districts:** The Dec 2022 open snapshot maps AP's 678 mandals and 17,950 villages to the **13 pre-reorganization parent districts** (e.g., Ananthapuramu, Chittoor, East Godavari, Guntur, Krishna, Kurnool, Prakasam, SPSR Nellore, Srikakulam, Visakhapatnam, Vizianagaram, West Godavari, YSR Kadapa). Newer bifurcated districts (including Markapuram & Polavaram) intentionally remain without guessed mandal assignments until an admin imports an updated CSV exported directly from `https://lgdirectory.gov.in/downloadDirectory.do`.
- **PIN codes:** Raw LGD village directory exports do not include India Post 6-digit PIN codes; PIN search works for any village rows updated later via CSV import containing a `pin_code` column.

## Admin Import Instructions (CLI & API)

### Dry-run validation (zero DB writes)
```bash
node backend/server/scripts/importLgdLocations.js --file backend/database/lgd/south_india_taluks_lgd.csv --type taluks --dry-run
node backend/server/scripts/importLgdLocations.js --file backend/database/lgd/south_india_villages_lgd.csv.gz --type villages --dry-run
```

### Commit import (idempotent upsert, preserves existing records)
```bash
node backend/server/scripts/importLgdLocations.js --file backend/database/lgd/south_india_taluks_lgd.csv --type taluks
node backend/server/scripts/importLgdLocations.js --file backend/database/lgd/south_india_villages_lgd.csv.gz --type villages
```

### Future Nationwide Expansion
Add `--all-states` (or `"allowAllStates": true` in `POST /api/admin/locations/import`, restricted to `admin` role).
