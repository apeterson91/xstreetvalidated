# Data for "Housing Economics - Part II"

This folder holds the data behind `../housing-economics-2.Rmd`, a replication
and review of Glaeser & Gyourko (2018), "The Economic Implications of Housing
Supply" (*Journal of Economic Perspectives* 32(1): 3-30).

The raw data is several gigabytes, so only the small files needed to **render
the post** are tracked in git. Everything else is ignored by `.gitignore` and
archived in the author's personal Google Drive (see below).

## What is in git (about 2 MB)

| File | Created from | Used for |
|---|---|---|
| `ahs_extract.rds` | Five raw AHS national files (see "How the extract is built") | Price-to-cost (q-ratio) tables and charts, 1985-2013 |
| `nhgis_1980_block_shapefile_coverage.xlsx` | NHGIS, 1980 block boundaries page (below) | Decodes 1980-definition SMSA codes in the AHS to metro names |
| `Wharton Data/WHARTON LAND REGULATION DATA_1_24_2008.dta` | Wharton Land Use Survey page (below) | Land-use regulation dot plot (2005 survey) |

With these three files in place, the post knits without any other data. At the
start of the post, `check_data_files()` (in `../R/housing_helpers.R`) verifies
they exist and stops with instructions if not.

## How the extract is built

`ahs_extract.rds` is a cached, filtered version of five raw AHS national
public-use files so that knitting never has to read the multi-GB SAS files.
Rebuild it from the post directory with:

```
Rscript R/build_ahs_extract.R
```

This needs the raw files below, laid out exactly like this under `data/`:

```
AHS_yearly/1985/ahs1985n.sas7bdat
AHS_yearly/1999/ahs1999n.sas7bdat
AHS_yearly/2005/ahs2005n.sas7bdat
AHS_sas_snapshot/ahs2007n.sas7bdat
AHS_yearly/2013/ahs2013n.sas7bdat
```

For each year, `load_ahs()` in `R/housing_helpers.R`:

1. Reads only the columns `VALUE`, `UNITSF`, `NUNIT2`, `TENURE`, `SMSA` and the
   survey weight (`WEIGHT` for 1985 and 1999, `WGT90GEO` for 2005 onward).
2. Keeps single-family detached (`NUNIT2 == 1`), owner-occupied (`TENURE == 1`)
   units with positive value and square footage, a non-missing weight, and a
   real metro code (drops blank SMSAs and the `999*` suppressed/non-metro codes).
3. Snaps each unit's square footage down to the R.S. Means size grid used in the
   paper (600-4,000 sq ft).
4. Computes the paper's minimum profitable production cost (MPPC) for that size
   and year, and the ratio `value / MPPC` (the "q-ratio"), binned as
   <= 0.75, 0.75-1.25, 1.25-2, > 2.

The resulting columns are `year, smsa, value, sqft, sqft_grid, weight, mppc,
ratio, qbin`. The cost model's inputs (CPI-U annual averages and the
construction-cost anchor points quoted in the paper) are hard-coded and commented
in `R/housing_helpers.R`; they are not read from files.

Table 3 / the 1970-2023 tract shares near the end of the post are typed into the
Rmd from Glaeser & Gyourko (2025) and are not read from any data file.

## Where the full data is stored

The complete contents of this `data/` folder, including the large raw files not
tracked in git, are archived in the author's **personal Google Drive** under
`XSV/PostData/`. That folder is private. If you do not have access, re-download
the files from the original sources below.

Restore by copying the Drive folder's contents into this `data/` folder, keeping
subfolder names (`AHS_yearly/`, `AHS_sas_snapshot/`, `Wharton Data/`, ...).

## Original sources

- **American Housing Survey (AHS) national public-use files** (US Census Bureau
  and HUD): <https://www2.census.gov/programs-surveys/ahs/>. Downloaded
  2025-10-26 (see also `AHS_yearly/README.md` in the Drive archive). Years used:
  1985, 1999, 2005, 2007, 2013.
- **IPUMS NHGIS, 1980 block boundaries**: <https://www.nhgis.org/1980-block-boundaries>
  (free account required). The coverage spreadsheet lists the 1980 SMSAs, with
  codes and names, that the 1980 block shapefiles cover.
- **Wharton Residential Land Use Regulatory Index (WRLURI)**, 2005 survey,
  <https://real-faculty.wharton.upenn.edu/gyourko/land-use-survey/>.
  Gyourko, J., Saiz, A., & Summers, A. (2008). A new measure of the local
  regulatory environment for housing markets: The Wharton Residential Land Use
  Regulatory Index. *Urban Studies* 45(3): 693-729.
- Glaeser, E. L., & Gyourko, J. (2018). The economic implications of housing
  supply. *Journal of Economic Perspectives* 32(1): 3-30.
- Glaeser, E. L., & Gyourko, J. (2025). *America's Housing Supply Problem: The
  Closing of the Suburban Frontier?* NBER.

## Archived in Drive but not used by the post

These were downloaded while working on the post but nothing in the code reads
them: AHS 2019 and 2023 files; the AHS 1985 metropolitan file; the 1980 block
shapefiles (`US_block_1980*`, from NHGIS); the 2020 Wharton index file
(`WRLURI_01_15_2020.dta`, from Gyourko, Hartley & Krimmel, NBER w26573);
the 2018 Census county cartographic boundary file (`cb_2018_us_county_500k`);
and two Zillow Home Value Index (ZHVI) CSVs from
<https://www.zillow.com/research/data/>.
