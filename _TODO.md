# TODO: data and reproducibility

Notes for getting this repo fully rebuildable on a new machine. The leading
underscore in this filename keeps the site build from publishing it.

## Hardcoded paths to local data (`~/Documents/CityData/`)

Nine older posts read data from a folder outside this repo, using hardcoded
`~/Documents/CityData/...` paths. It is not tracked or backed up anywhere yet.

Posts and the data they read:

- Philadelphia: `cleanup-vs-crime`, `cleanup-vs-crime-methods-of-analysis`,
  `cleanup-vs-crime-causal-inference`, `an-introduction-to-car-and-besag-york-mollie-models`,
  `causal-inference-in-the-built-environment`
  - `Philly/Crime/shootings_2015_2020.csv`
  - `Philly/geo-data/Neighborhoods_Philadelphia/Neighborhoods_Philadelphia.shp`
  - `Philly/CompleteStreets-shp/CompleteStreets.shp`
  - `Philly/vacant_lot_cleanups/vacant_lot_cleanups.shp`
  - `Philly/DVPRC Traffic/table.csv`
- Pittsburgh / Allegheny County: `Shadyside-Connector`,
  `shadyside-connector-background-information` (draft), `spatial-models`,
  `betterwaytozonereview`
  - `Burgh/Neighborhoods/Neighborhoods_.shp`
  - `Burgh/alleghenycounty_streetcenterlines202107/AlleghenyCounty_StreetCenterlines202107.shp`
  - `Burgh/Crash Data/alleghenycrashdata.csv`
  - `Burgh/Traffic Count/traffic_count.csv`
  - `Burgh/Traffic Signs/trafficsign_dataset.csv`
  - `Burgh/311/311_data.csv`
  - `Burgh/AirPollution/ad_viz_plotval_data.csv`
  - `Burgh/Zoning/Zoning.shp`

Shapefiles have sidecar files (`.dbf`, `.shx`, `.prj`, ...); back up whole folders.

- [ ] Confirm the folder exists and check its size.
- [ ] Back up the whole `CityData/` folder to Google Drive (e.g. `XSV/CityData/`),
      keeping the subfolder layout.
- [ ] Record the original source and download date of each dataset (likely
      OpenDataPhilly, the Western Pennsylvania Regional Data Center, EPA AirData
      and DVRPC; confirm), and check licenses before putting any in git.
- [ ] Decide how to handle the hardcoded paths:
  - leave as is and document the expected `~/Documents/CityData/` layout, or
  - switch to a configurable data root (for example an `XSV_CITYDATA`
    environment variable defaulting to `~/Documents/CityData`) and add a
    `check_data_files()` like the one in `_posts/2025-09-07-housing-economics-2/R/housing_helpers.R`.
- [ ] Add a `data/README.md` to each of these posts (see the housing-economics-2
      one for the pattern). Not worth the effort if these posts will never be
      re-rendered, since the published HTML in `docs/` is already committed.

## Other data gaps

- [ ] `bowling-alone` reads `data/ATUS_data/atus_00005.xml`, an IPUMS time-use
      extract that is not on disk. Recreate it at https://timeuse.ipums.org/
      (free account) and document the extract definition.
- [ ] housing-economics-2 raw data is archived in Google Drive at
      `XSV/PostData/`. Confirm the folder name and subfolder layout.
- [ ] `_posts/2025-08-09-housing-economics/data/` (Wharton files) is not
      referenced by that post's Rmd; likely a leftover.

## Reproducibility

- [ ] Add `renv.lock` (pin R package versions) from the machine that built the
      current site.
- [ ] Note API keys that live outside the repo and must be recreated on a new
      machine: `CENSUS_API_KEY` for tidycensus (`~/.Renviron`), IPUMS, FRED.
- [ ] Test clone into a fresh folder, restore packages and data, render one post.
