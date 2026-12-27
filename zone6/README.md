# Zone 6: ATL Trenches

A 3D open-world crime story set in a fictional Atlanta, built with Three.js and React. It has a twelve-chapter story, free roam, driving, police, prison, shops and a character creator. It runs as a Windows app or in a desktop browser.

## Play on Windows

[Download the Windows version](https://github.com/c32627940-ux/bs-game/archive/refs/heads/windows-download.zip) (.zip, 127 MB), extract it, and open `Zone 6 ATL Trenches.exe`. Keep the `data` folder next to it. The first run unpacks the game into your user folder. The app isn't signed, so Windows may show an "unknown publisher" warning.

F11 switches between fullscreen and a window.

## Run from source

Run these from this `zone6` folder. You need Node.js 22 or later and a Bash shell.

```bash
npm ci --prefix tools
tools/build.sh
cp build/index-iWL-9J1p.js site/assets/
npx serve site
```

Then open the address it prints.

## What's where

| Folder | Contents |
| --- | --- |
| `src/game.js` | The main game. It was recovered from a bundled build, so many names are short. |
| `src/mods/` | Newer features: hands, prison, shops, city, guns, clothing fit, jewelry |
| `site/` | The web page, styles, textures and navigation library |
| `desktop/` | The Windows app and its packaging scripts ([steps](desktop/README.md)) |
| `tools/` | Build and test scripts |

## Known gaps

- The recorded voice files (three .mp3s) are not in this repository. Without them the game shows subtitles only.
- Frame rate has not been measured on a range of PCs.
