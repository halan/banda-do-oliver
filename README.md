# Banda do Oliver

A piano and drum kit for children to explore music, play with sounds, and invent their own melodies and beats. It works offline on Android and in a browser.

| Drums | Piano |
|:---:|:---:|
| ![A capybara wearing headphones at a drum kit above an eight-step beat](docs/screenshots/bateria.jpg) | ![Two-octave piano with controls for sounds, songs, and scales](docs/screenshots/piano.jpg) |

## Run in a browser

Use Node.js 20 or newer with npm. No external packages are required.

1. Run `npm run dev` in the project folder.
2. Open [http://127.0.0.1:4173](http://127.0.0.1:4173).
3. After editing files in `dist/`, run `npm run build` and `npm test`.

To play without a server, open `dist/Banda-do-Oliver.html` directly. The build script, `build-offline.mjs`, bundles the code, images and sounds in this file.

## How to play

- Tap the drums or drag across the squares to build a beat. The green button starts and stops playback.
- Switch instruments while the beat keeps playing. Play chords or slide across the piano keys. The small circles show the recording loops.
- Tap the red button to record over the current song. Tap again to loop the result. Recording ends automatically after four loops. The drums repeat every eight or sixteen steps. Piano notes can be shorter than a drum step.
- Tap the app name to toggle full screen. Open the star folder to save songs or adjust the tempo. Songs stay in local storage on each device. Storage availability varies by browser, especially when opening a local HTML file.
- In a browser, press **1–4** for the drums and **B** or **P** to switch instruments. Play white keys with **A S D F G H J K** and black keys with **W E T Y U**. Hold **Shift** for the second octave. Press **R** to start or finish recording and **Esc** to stop playback.

## Drum beats

- **Beats** opens twelve patterns made with four local samples. Each style is a simplified introduction to a rhythm. Tap a card to preview the drums alone, tap again to stop, or close with **×** to cancel. **Use beat** applies the pattern and tempo while keeping your piano notes.
- **Shuffle** plays a different beat. The undo arrow restores your previous composition.
- **+ B** copies the eight steps of part A. Tap A or B to stop and edit that part. The grid follows both parts during playback. Open the star folder to keep only A.
- **Fill** cycles through four endings for the last four steps of B, creating B if needed. If playback is stopped, it starts at B. During playback, the fill joins in without restarting the beat.

## Sound and privacy

The app plays local samples through the Web Audio API. The kick, snare, and first beat loop came from the original Banda do Oliver preview generated with Sound. Sound also generated individual cymbal, tom, and piano samples. Playback speed sets the pitch of each piano key. The red button records the notes and drum hits you play. The app does not access the microphone.

## Sound check

In the star folder, **Test sound** plays a single note and lets you switch between the Web Audio API and the browser’s media player. The default test measures the compressor output. The alternative checks the media player’s playback event. Neither can measure the physical speaker volume. The app remembers your choice locally. The alternative may add latency or limit simultaneous notes, depending on your browser.

## Android

[Download the APK from the latest release](https://github.com/halan/banda-do-oliver/releases/latest) and open it on a device running Android 8 or later with an up-to-date WebView.

Production signing began with version 1.12.1. Android cannot install a production build over an earlier test build. **Uninstalling deletes local songs.** Keep the test installation if you need those songs.

To build the APK, set `JAVA_HOME` to JDK 17 and `ANDROID_HOME` to an SDK with Android Platform 35 and Build Tools 35.0.0. You also need Bash, zip, and unzip.

- `npm run android` builds the test APK.
- `npm run android:release` builds the production APK in `android/build/`. Provide a PKCS12 keystore at `.android-signing/release.p12` with the alias `oliver` and the password in `.android-signing/keystore.pass`. The key and keystore must share a password. Keep a secure backup of both files outside the repository to sign future updates.

## Keyboard sounds

Tap **Sounds** on the piano and try the cards. Each tap selects a sound and plays a sample note. Tap **Play** to return. The button shows the selected sound’s icon and name. In guided play, the same icon appears below the note sequence on the right.

Changing the sound affects every piano note in the current song, including recorded notes. The drums keep playing. Opening the picker while recording ends the take. Older songs use the original piano. The undo arrow restores the previous sound.

Bass, Robot, Bells, Arcade, Flute, Marimba, and Galaxy each use a single synthesized note. To regenerate these WAV files, run `node scripts/timbres.mjs` before rebuilding the offline HTML. Bass sounds two octaves below the piano.

## Piano and songbook

The piano has 25 keys from C4 to C6. Open **Songs**, choose a melody, and follow the star or tap **Listen**. The turtle slows down playback. Tap a block to hear its note and practice from there. Longer lines at the bottom of each block indicate longer notes. **Play** restarts the guide. **×** returns to free play. The red button leaves the guide and records into your current song.

In **Scales**, follow the star up and down or improvise on the colored keys. The gray keys still play. Start with C pentatonic, then compare F in C major with F sharp in G major.

The melodies in `dist/lessons.js` are simplified single-voice arrangements for learning, played with local samples. Historical public-domain sources include the following works.

- [Twinkle, Twinkle, Little Star](https://imslp.org/wiki/12_Variations_on_%27Ah%2C_vous_dirai-je_maman%27%2C_K.265/300e_%28Mozart%2C_Wolfgang_Amadeus%29) uses the French theme from Mozart’s variations K. 265, Breitkopf & Härtel, 1878, plate W.A.M. 265.
- [Brother John](https://imslp.org/wiki/Rondes_avec_jeux_et_petites_chansons_traditionnelles_%28Lebouc%2C_Charles%29) uses Frère Jacques from Charles Lebouc’s collection, Augener, circa 1885, transposed to F major.
- [Ode to Joy](https://imslp.org/wiki/Symphony_No.9_-_An_die_Freude_%28Beethoven%2C_Ludwig_van%29) uses the first eight bars of the theme from the fourth movement of Beethoven’s Symphony No. 9, Breitkopf & Härtel, 1864, transposed to C major.
- [Minuet in G](https://imslp.org/wiki/Bach-anh-114_%28Bach%2C_Johann_Sebastian%29) uses the first eight bars of Christian Petzold’s BWV Anh. 114 from the Notebook for Anna Magdalena Bach, manuscript Mus.ms. Bach P 225, p. 44, circa 1725–1740.
