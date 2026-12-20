# FTV

Old TV around the clock: 125 channels with recordings, cartoons, anime and films. Everyone sees the same show at the same time.

- **Website:** https://polyduckdev.github.io/ftv/
- **Watch in the browser:** https://polyduckdev.github.io/ftv/tv/
- **Android, tablet and Fire TV app:** https://polyduckdev.github.io/ftv/FTV.apk

## How it works

The program is calculated from the clock and the channel list, so no server is needed. Videos stream straight from the Internet Archive and YouTube. Nothing is hosted here.

| Folder | What’s in it |
| --- | --- |
| `docs/` | The published website, the web app (`docs/tv/`), the APK and the channel list |
| `docs/list.json`, `docs/version.json` | Channel list. Installed apps check `version.json` after every start and load the new list when the number is higher |
| `src/` | Source of the app (HTML, CSS, JavaScript, no framework) |
| `android/` | The Android shell around it |
| `site/` | Source of the landing page |
| `tools/` | Build scripts, logo and flag renders |

## Change the program

1. Edit `docs/list.json`. Each video is `[id, file, seconds, title, year, hasSound, language, kind]`.
2. Raise `v` in `docs/list.json` and `docs/version.json` to the same higher number.

The apps pick it up on the next start. The web app in `docs/tv/` has the list built in and needs a rebuild.

## Liability

FTV hosts no videos. They play directly from the Internet Archive, from YouTube or from websites users add themselves. The creator is not liable for their content, legality or availability. Rights holders can [open an issue](https://github.com/polyduckdev/ftv/issues) with channel and title, and the link will be removed.

## Credits

Emojis: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft, MIT license. Fonts: Hanken Grotesk, Istok Web, Alegreya Sans, Grenze Gotisch and Fredoka, SIL Open Font License. All titles and brands belong to their owners. FTV is not connected to any broadcaster.
