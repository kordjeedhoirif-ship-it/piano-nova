# Piano Nova · Interactive piano learning with MIDI and sheet music

**[Play Piano Nova in your browser →](https://kordjeedhoirif-ship-it.github.io/piano-nova/)** · No installation required

Learn piano in your browser with **falling notes**, synchronized **sheet music** and real-time note feedback. Guided practice waits for the correct keys before advancing. Use the virtual piano on your phone, connect a digital keyboard with **Web MIDI** or try **microphone pitch detection** with an acoustic piano.

**213 built-in pieces and studies** · **English and French** · **Desktop and mobile** · **Offline practice**

![Piano Nova showing Pachelbel's Canon with a two-hand score, falling notes and a virtual keyboard](docs/screenshots/studio17.jpg)

## Try your first eight bars

1. Open **Library**, choose *Canon de Pachelbel* and select **Guided**.
2. Keep the blue left hand active and switch off the orange right hand. Try half speed.
3. Play the highlighted key. If you miss, the score waits. Use **Hint** to hear the target.
4. Loop the tricky bars, then add the second hand. Rotate your phone and tap the full-screen icon for more space.

Use the language switch or Settings to change the interface. On browsers without native full screen, the studio hides its surrounding menus. Browser controls may remain visible.

## Piano songs, MIDI files and MusicXML scores

Filter by genre or difficulty, save favorites and bring your own MIDI or MusicXML scores. The latest 13 accompaniment studies include *Billie Jean*, *Smooth Operator*, *Purple Rain* and *Yesterday*.

![English song library filtered to recent additions, with genre and level controls](docs/screenshots/catalog17.jpg)

Popular titles are short educational accompaniments. Official scores and original recordings are not included. External sheet music editions may require purchase.

## Run the piano app locally

Serve the static app with Python 3. No package installation or build step is required.

```sh
python3 -m http.server 8080 --directory dist
```

Open [localhost:8080](http://localhost:8080). Use HTTPS for a hosted installation. Load the app online before practicing offline. Local progress and imports depend on browser storage.

- **Microphone** works best with clear, isolated notes. Room noise, sustain and overlapping notes can affect recognition. For precise chord input use Web MIDI in a supported browser.
- **Audio and scanned scores** may need manual corrections. Prefer MusicXML or MIDI when available.

## Development

After editing the app, refresh the offline cache manifest and check the library with Node.js.

```sh
node test/build-offline.mjs
node test/offline.mjs
node test/check.mjs
node test/catalog.mjs
```

Found a problem? Open an issue with your device, browser, input method, piece and bar number. For pitch detection issues, include the expected and detected notes. If Piano Nova helped you learn a piece, **star this repository** to help other pianists find it.

## Credits

[TimGM6mb](dist/media/TimGM6mb.txt) · [GPL v2](dist/media/GPL-2.txt) · [DM Sans](dist/media/DM-Sans-OFL.txt) · [Noto Music](dist/media/NotoMusic-OFL.txt) · [PDF.js](dist/vendor/pdfjs-LICENSE.txt). Third-party materials retain their respective licenses.
