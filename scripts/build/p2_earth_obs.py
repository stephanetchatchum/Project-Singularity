"""Project 2 (Earth Observation Pipeline): hand-written build guide.

Every number below is computed here. Run: python scripts/build/p2_earth_obs.py
"""

import math

from common import experiment, paper, primer, step, write

NDVI1 = (0.5 - 0.1) / (0.5 + 0.1)
NDVI_WATER = (0.02 - 0.04) / (0.02 + 0.04)
PIXELS = 1000 * 1000
MB = PIXELS * 2 / 1e6
VALID_30 = int(PIXELS * 0.7)
LAT = -1.95  # Kigali
DEG_LAT = 10 / 111.0
DEG_LON = 10 / (111.32 * math.cos(math.radians(LAT)))
BBOX = [30.01, -1.99, 30.10, -1.90]
EARTH_SEARCH = "https://earth-search.aws.element84.com/v1"

S = {}

S["1"] = {
    "steps": [
        paper("paper-area", "Paper: the area in degrees",
              "One degree of latitude is about 111 km. How many degrees is 10 km north to south? (Hand-check 5.)",
              f"10 ÷ 111 = {DEG_LAT:.3f}°. East to west near Kigali (latitude {LAT}°) it is almost the same: "
              f"10 ÷ (111.32 × cos {abs(LAT)}°) = {DEG_LON:.4f}°. So the box {BBOX} is about 10 km × 10 km.",
              round(DEG_LAT, 3), 0.0005, "Degrees of latitude in 10 km"),
        step("install", "Install the libraries",
             "With (.venv) on, install the stack from Stage 1 and record it.",
             "Successfully installed … (rasterio and geopandas bring large wheels; wait.)",
             commands=["pip install pystac-client odc-stac rasterio xarray rioxarray matplotlib geopandas dask",
                       "pip freeze > requirements.txt"], minutes=6),
        step("search-one", "Find one image",
             f"In scripts/first_look.py open the Earth Search catalogue ({EARTH_SEARCH}), search collection "
             f"sentinel-2-l2a over the box {BBOX} for one dry-season month (for example 2025-07-01/2025-07-31), "
             "sort by cloud, and print the first item's id, date and eo:cloud_cover.",
             "One id like S2B_35MRU_2025…, a date, and a cloud percent.",
             commands=["python scripts/first_look.py"],
             rungs=["Which object opens a STAC catalogue in pystac-client?",
                    "Client.open(url), then .search(collections=[...], bbox=..., datetime=...).",
                    "items = list(search.items()); pick the one with the smallest item.properties['eo:cloud_cover'].",
                    "from pystac_client import Client\ncat = Client.open(URL)\nitems = list(cat.search(collections=['sentinel-2-l2a'], bbox=BBOX, datetime=DATES).items())"],
             minutes=10),
        step("true-colour", "Plot it in true colour",
             "Load red, green and blue for that one item with odc.stac.load (bands 'red', 'green', 'blue', bbox=BBOX, resolution=10). "
             "Divide by 10,000, clip to 0–0.3, stack as RGB and show it with imshow.",
             "A real picture of Kigali: hills, roads, red-brown soil, green valleys. That is the Done-when.",
             commands=["python scripts/first_look.py"],
             rungs=["Why does the picture look black or white if you plot the raw numbers?",
                    "They are integers up to about 10,000. Reflectance is the number ÷ 10,000, mostly under 0.3.",
                    "rgb = np.stack([r, g, b], axis=-1) / 10000; plt.imshow(np.clip(rgb / 0.3, 0, 1))."],
             minutes=10),
    ]
}

S["2"] = {
    "steps": [
        step("test-search", "Test the search before writing it",
             "Write tests/test_search.py: search_images(bbox, start, end, max_cloud=20) returns a list of dates, "
             "sorted, and every item has eo:cloud_cover < 20. Run pytest; it fails.",
             "1 failed (ImportError).", commands=["pytest"], red=True, minutes=6),
        step("search", "Write search_images()",
             "In src/eopipe/search.py write it with pystac-client, using query={'eo:cloud_cover': {'lt': max_cloud}}. "
             "Return the items; a second function returns their dates.",
             "The test passes. It needs the internet for now; Stage 10 replaces it with a saved sample.",
             commands=["pytest"], pytest=2,
             rungs=["Which search argument filters on a property?",
                    "query={'eo:cloud_cover': {'lt': 20}}.",
                    "items = list(client.search(..., query=...).items()); dates = sorted(i.datetime.date() for i in items)."],
             minutes=10),
        step("count", "Compare with the website",
             "Search one year (2024-01-01 to 2024-12-31). Print the count and the dates. Then search the same box and "
             "dates on the Earth Search browser (or Copernicus Browser) and compare.",
             "The two counts differ by 0, 1 or 2. That is the Done-when.",
             commands=["python -m eopipe.search"], minutes=8),
    ]
}

S["3"] = {
    "primer": primer(
        "xarray is NumPy with names: each axis has a name (time, y, x) and coordinates (dates, metres).",
        "da.sel(time='2024-07-14') picks a date by its value, like a dictionary, instead of by index.",
        "An array has dims (time, y, x) and shape (12, 1000, 1000). What does da.isel(time=0) return?",
        ["A 1000 × 1000 image", "12 numbers", "A list of dates"], 0,
        "isel picks by position along one axis; the other two axes stay."),
    "steps": [
        paper("paper-size", "Paper: how big is it?",
              "Hand-check 3: a 10 km × 10 km box at 10 m pixels, 2 bytes per pixel. How many MB per band per date?",
              f"1,000 × 1,000 = {PIXELS:,} pixels × 2 bytes = {MB:.0f} MB. Four bands × 30 dates = {4 * 30 * MB:.0f} MB: load lazily.",
              MB, 0.05, "MB per band per date"),
        step("test-shape", "Test the shape first",
             "Write a test: load_bands(items, bbox) returns an xarray Dataset with variables red, green, blue, nir, "
             "each with dims ('time', 'y', 'x'). Run pytest; it fails.",
             "1 failed.", commands=["pytest"], red=True, minutes=5),
        step("load", "Write load_bands() with odc-stac",
             "Use odc.stac.load(items, bands=[...], bbox=bbox, resolution=10, chunks={}) so nothing downloads until needed. "
             "Print ds and ds.nbytes / 1e6.",
             "dims time, y, x with y and x close to 1000. Dask chunks, not loaded data.",
             commands=["pytest"], pytest=3,
             rungs=["What does chunks={} change?",
                    "It returns dask arrays: only the parts you compute get downloaded.",
                    "ds = odc.stac.load(items, bands=['red','green','blue','nir'], bbox=bbox, resolution=10, chunks={})."],
             minutes=10),
        step("plot-band", "Plot one band",
             "ds.nir.isel(time=0).plot() and save the picture.",
             "A grey image: plants bright, water dark. That is the Done-when.", minutes=4),
    ]
}

S["4"] = {
    "experiment": experiment(
        "The near-infrared value of one pixel.",
        "In a tiny script, compute NDVI for Red = 0.1 and NIR = 0.1, 0.3, 0.5, 0.7.",
        "Before running: what is NDVI when NIR = 0.1, the same as Red?",
        "NDVI when NIR = Red", 0.0, 0.0005,
        "Equal light in both colours means no plant signal: 0. More NIR pushes NDVI toward 1.",
        commands=["python ndvi_table.py"],
        tries=["Make NIR smaller than Red. What sign comes out?"]),
    "steps": [
        paper("paper-ndvi", "Paper: NDVI by hand",
              "Hand-check 1: NIR = 0.5, Red = 0.1. NDVI = (NIR − Red) ÷ (NIR + Red).",
              f"0.4 ÷ 0.6 = {NDVI1:.3f}.", round(NDVI1, 3), 0.0005, "NDVI"),
        paper("paper-water", "Paper: NDVI of water",
              "Hand-check 2: NIR = 0.02, Red = 0.04. Work out NDVI and its sign.",
              f"−0.02 ÷ 0.06 = {NDVI_WATER:.3f}. Negative: water.", round(NDVI_WATER, 3), 0.0005, "NDVI of water"),
        step("test-ndvi", "Test ndvi() first",
             "tests/test_ndvi.py: ndvi(0.5, 0.1) ≈ 0.667, ndvi(0.02, 0.04) < 0, and ndvi(0, 0) is NaN, not an error. "
             "Run pytest; it fails.", "Failures for the missing function.", commands=["pytest"], red=True, minutes=5),
        step("ndvi", "Write ndvi()",
             "src/eopipe/ndvi.py, with NumPy. Handle NIR + Red = 0 (the division-by-zero trap).",
             "All tests pass.", commands=["pytest"], pytest=6,
             rungs=["What should a pixel with NIR + Red = 0 become?",
                    "NaN: no information. np.where(denominator == 0, np.nan, ...) or np.errstate.",
                    "den = nir + red; return np.where(den == 0, np.nan, (nir - red) / den)."],
             minutes=8),
        step("map", "The NDVI map",
             "Scale the bands (÷ 10,000, and check the offset trap), compute NDVI for one date, plot with cmap='RdYlGn', vmin=−0.2, vmax=0.9.",
             "Green forest and wetlands, yellow fields, brown-red town, dark water. That is the Done-when.",
             why="Wrong scaling changes NDVI: newer Sentinel-2 data needs the offset (−0.1 after ÷ 10,000) from the item's raster:bands.",
             minutes=8),
    ]
}

S["5"] = {
    "steps": [
        paper("paper-valid", "Paper: valid pixels",
              "Hand-check 4: 1,000,000 pixels and 30% are cloud. How many valid pixels remain?",
              f"{VALID_30:,}.", VALID_30, 0.5, "Valid pixels"),
        step("classes", "Pick the SCL classes",
             "Write the list of SCL classes to remove.",
             "Remove 0 no data, 1 saturated, 3 cloud shadow, 8 cloud medium, 9 cloud high, 10 thin cirrus, 11 snow. "
             "Keep 4 vegetation, 5 bare soil, 6 water (and decide about 7 unclassified).",
             lst=["0 no data", "1 saturated", "2 dark area", "3 cloud shadow", "4 vegetation", "5 bare soil",
                  "6 water", "7 unclassified", "8 cloud medium", "9 cloud high", "10 thin cirrus", "11 snow"],
             minutes=4),
        step("test-mask", "Test the mask first",
             "A 2 × 2 SCL array [[4, 8], [3, 6]] must give the mask [[True, False], [False, True]] (True = keep). Run pytest; it fails.",
             "1 failed.", commands=["pytest"], red=True, minutes=5),
        step("mask", "Write cloud_mask()",
             "np.isin(scl, BAD, invert=True). SCL is 20 m: load it with resolution=10 so it lands on the same grid.",
             "All tests pass.", commands=["pytest"], pytest=7, minutes=8),
        step("apply", "Blank the clouds and count",
             "ndvi.where(mask). Plot one cloudy date. Print the percent of valid pixels for every date.",
             "White gaps where clouds were, and a line per date such as 2024-03-04: 61.2% valid. That is the Done-when.",
             minutes=8),
    ]
}

S["6"] = {
    "steps": [
        step("mean", "Average NDVI per date",
             "ndvi.mean(dim=('y', 'x'), skipna=True) gives one number per date. Drop dates with less than 50% valid pixels.",
             "A short list of dates with numbers between about 0.3 and 0.7.", minutes=8),
        step("plot", "Plot the time series",
             "Two or three years of dates, as a line with dots.",
             "A wave: higher in the wet seasons (about March–May and October–December), lower in the dry season (June–August). "
             "That is the Done-when.",
             why="If there is no wave, look at the dates you dropped, or at a farmed area rather than the city.",
             minutes=8),
        step("median", "Median composite",
             "Take the median over time of each band for one season, then make a true-colour picture and an NDVI map from it.",
             "One clean, cloud-free picture.", minutes=8),
    ]
}

S["7"] = {
    "steps": [
        step("pick", "Pick two dates",
             "One dry-season composite and one wet-season composite (or the same month one year apart).",
             "Two NDVI arrays on the same grid (same shape).", minutes=5),
        step("diff", "Difference map",
             "wet − dry. Plot with a diverging colormap centred on 0 (cmap='BrBG', vmin=−0.5, vmax=0.5), a colour bar labelled 'NDVI change', and a title with both dates.",
             "Green where it got greener, brown where it got browner. That is the Done-when.",
             rungs=["Why must the colour scale be symmetric?",
                    "So 0 (no change) sits in the middle colour.",
                    "Use vmin = −vmax, and TwoSlopeNorm if you want a wider range."],
             minutes=10),
    ]
}

S["8"] = {
    "steps": [
        step("tif", "Save GeoTIFF and time it",
             "Save the NDVI stack with rioxarray (one file per date or a multi-band file). Measure the folder size and how long it takes to reload.",
             "Two numbers: MB and seconds.", minutes=8),
        step("zarr", "Save Zarr and time it",
             "pip install zarr. ds.to_zarr('out/ndvi.zarr', mode='w') with chunks like {'time': 1, 'y': 512, 'x': 512}. "
             "Measure size (du -sh) and reload time with xr.open_zarr(...).load().",
             "Two more numbers.", commands=["pip install zarr", "du -sh out/ndvi.zarr"], minutes=10),
        step("table", "The table",
             "In the README: format, size (MB), load time (s), for GeoTIFF and Zarr.",
             "A small table. That is the Done-when.", minutes=4),
    ]
}

S["9"] = {
    "steps": [
        step("main", "Make the package runnable",
             "src/eopipe/__main__.py with argparse: a subcommand run with --lat, --lon, --start, --end, --out.",
             "python -m eopipe run --help prints the options.",
             commands=["python -m eopipe run --help"], minutes=8),
        step("wire", "Wire the stages",
             "run() builds the bbox (±0.045° around the point, from Stage 1), then search, load, mask, NDVI, time series, change map, saving every picture to --out.",
             "One command makes all the pictures. That is the Done-when.",
             commands=["python -m eopipe run --lat -1.95 --lon 30.06 --start 2024-01-01 --end 2024-12-31 --out out"],
             minutes=12),
    ]
}

S["10"] = {
    "steps": [
        step("sample", "Save an offline sample",
             "Save one search result to tests/data/items.json (item_collection.save_object) and a small 50 × 50 crop of bands to tests/data/sample.nc.",
             "Two small files, under 1 MB together.", minutes=8),
        step("offline", "Make the tests offline",
             "Change the search and mask tests to read the saved files. Unplug the internet (or turn on airplane mode) and run pytest.",
             "All tests pass offline; the NDVI test still gives 0.667. That is the Done-when.",
             commands=["pytest"], pytest=7, minutes=10),
    ]
}

S["11"] = {
    "steps": [
        step("dockerfile", "Write the Dockerfile",
             "FROM python:3.12-slim, copy requirements.txt, pip install, copy the code, ENTRYPOINT ['python', '-m', 'eopipe'].",
             "A Dockerfile of about 8 lines.", minutes=8),
        step("build", "Build and run",
             "Build the image, then run it with the output folder mounted.",
             "The same pictures appear in out/. That is the Done-when.",
             commands=["docker build -t eopipe .",
                       "docker run --rm -v \"$(pwd)/out:/app/out\" eopipe run --lat -1.95 --lon 30.06 --start 2024-01-01 --end 2024-12-31 --out out"],
             why="On Git Bash, if the -v path fails, prefix the command with MSYS_NO_PATHCONV=1.",
             minutes=10),
    ]
}

S["12"] = {
    "steps": [
        step("workflow", "Write the workflow",
             ".github/workflows/ci.yml: on pull_request, set up Python 3.12, pip install -r requirements.txt ruff, run ruff check . and pytest.",
             "A YAML file of about 20 lines.", minutes=10),
        step("pr", "Open a pull request",
             "Push a branch and open a PR.",
             "A green check on the PR. That is the Done-when. Add the badge to the README.",
             commands=["git switch -c ci", "git add .", 'git commit -m "ci: run ruff and pytest"', "git push -u origin ci"],
             minutes=6),
    ]
}

S["13"] = {
    "steps": [
        step("folium", "One layer on a map",
             "pip install folium. Save one NDVI map as a PNG with a transparent background and add it as an ImageOverlay at the bbox. Save map.html.",
             "Open map.html: the NDVI picture sits on Kigali in the right place.",
             commands=["pip install folium"], minutes=10),
        step("slider", "Slide between dates",
             "One overlay per date, each in its own layer, plus LayerControl; or use leafmap's split map for two dates.",
             "You can switch dates in the browser. That is the Done-when.", minutes=10),
    ]
}

S["14"] = {
    "steps": [
        step("readme", "Write the README",
             "Hero change map, the time-series chart, the interactive map (link), the hand-check 0.667 next to your result, "
             "the Zarr/GeoTIFF table, the badge, and what is simplified.",
             "Every finish-checklist line is covered.", minutes=12),
        step("fresh", "The friend test",
             "Clone into a new folder and follow only the README (including the Docker command).",
             "It works without help. That is the Done-when.",
             commands=["cd ~ && git clone <your repo URL> eo-test"], minutes=10),
    ]
}

write("p8-earth-obs", S)
