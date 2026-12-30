# Sydney 2027 (built 2026-12-29)
A live 3D countdown to New Year 2027 at the Sydney Opera House, with fireworks at midnight, several views and a comparison with a real photo.
Public page: https://lipskyj.github.io/sydney-2027/ (branch `gh-pages`, local folder `pages`). This branch (`main`) holds the source.
Midnight in Sydney = 31 Dec 2026 13:00 UTC (15:00 in Israel).
No writing on the building; the 2027 and the last-seconds numbers were taken off on purpose.

How it was made: plan and coastline from OpenStreetMap; heights from three real photos solved together (average miss 5.4 px in 1,920 px wide photos); every sail fitted to one ball of 75 m radius.
Slip to remember: three bays came out as land until known water points were tested. Keep random boats off the line of the photo view.

Folders: `site` the page (index.html, main.js, data.js, photo.jpg); `tools` the scripts (`prep.py` makes data.js, `shells.py` the sails, `solve.py` the cameras, `shot.cjs` pictures, `clicks.cjs` button and date checks, `film.cjs` the film); `ref` map data and photos; `video` the 31-second film (no sound).
`tools/e1.py` to `e8.py` are one-time edits already applied: do not run them again.
Checked: 16 of 16 button and date checks on the live page, 48 to 61 frames a second on one PC. Not checked: Chromebook, sound by ear.
Estimates: heights on the smaller hall, glass walls, bridge details, trees, boats, some city buildings.
