Windows build. In a scratch folder (default ~/exe): `npm i electron @electron/packager @fontsource/dm-sans @fontsource/jetbrains-mono @fontsource/oswald`; `apt-get install nsis`.
1. `tools/build.sh`, then `desktop/stage.sh` (copies the game in, local fonts).
2. Bump `version` in app/package.json, then `cd desktop && node pack.mjs` (about 6 minutes of compression) -> `out/Zone 6 ATL Trenches.exe`.
The recorded voices (3 mp3s) are too big to read from the artifact in the cloud. Put them in `desktop/voices/` under their artifact names if you ever get them; otherwise the launcher picks up `zone6-voices.mp3` (crew+story+street joined) from beside the exe.
Launcher logic test: `makensis -DFAST ...` and 64-bit wine with a clean environment (`env -i`). Wine can't draw the game.
Delivery: the full exe is too big to attach or to write to a PC in one file (25 MB limit), and artifacts refuse programs. `./split.sh <build id>` makes `out/pieces` (small launcher + data/). Copy it to /mnt/project-files/windows/pieces and write it to a connected folder. The build id must equal the one given to makensis as BUILD (pack.mjs makes a dated one).
GitHub download: branch `windows-download` of the repository holds only out/pieces plus a README.txt, so its archive link is the shareable .zip. Replace its files when a new build ships.
