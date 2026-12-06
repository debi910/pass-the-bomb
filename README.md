# Pass the Bomb

A one-button party game where phones throw a ticking bomb to each other **by sound**. No internet, no Bluetooth pairing, no install: one offline HTML file.

> Work in progress for Minimalist Hack (One-Button Wonder track). Whole game: one HTML file, ~34 KB, works offline.

**Play:** open `index.html` on 2+ phones in the same room. Alone? Hold the button in the lobby to practise against 2 computer players through your own speaker and mic.

## Try the sound link test
Open `linktest.html` on two devices (phone + laptop works). Pick different colours, set the other device as the target, press **Run 20 throws**.

## Develop
```
node build.js          # inline the modem into standalone HTML files
node test/sim.js 20    # SIMULATED noisy-room decode test
node test/e2e.js wav   # headless Chrome + fake mic end-to-end test (needs playwright)
```

## Prior art
Data-over-sound is not new: see [ggwave](https://github.com/ggerganov/ggwave) (MIT) and Chirp (acquired by Sonos). This project uses its own ~5 KB modem written for this game.
