# Keyline

A world news app for Android and iPhone: the important stories from every continent, in plain words, with the key line highlighted, plus news and weather for the reader's own town.

This repository has what is needed to run and build the app. The tests, the store texts and pictures, and the demo edition are not in it. The newsroom makes a new edition every three hours by itself: Actions, Newsroom. GitHub's own timer leaves out many runs, so every edition also sets a clock that starts the next one. The clock needs one setting: Settings, Environments, clock, Wait timer, 60 minutes. GitHub stops the timer of a project after 60 days without a change to it; then press Enable workflow there.

| Folder | What is in it |
|---|---|
| `App.tsx`, `src/` | The app (Expo, React Native, TypeScript) |
| `newsroom/` | Made to run every three hours: reads about 1,500 feeds, chooses, gives every country its own story, writes, checks, reads the stories aloud, publishes one file |
| `newsroom/src/prompts.ts` | What Claude is asked to do. Change the tone here |
| `newsroom/src/check.ts` | The checks every story has to pass |
| `newsroom/src/background.ts` | The context under a story when there is no key for Claude: the first lines of the Wikipedia article that fits |
| `newsroom/src/good.ts` | The page with good news only. What has death, war, crime, accidents or illness in it stays out |
| `newsroom/voice/` | Records every story with four natural voices, and the few words that the radio says between them |
| `newsroom/web/` | The app for the browser, ready made |
| `assets/` | Icons and the start screen |
| `tools/` | Builds the source list, the local news list, the maps and the icons. Some of them need the full project |
| `site.json` | The publisher's name, the web address, and whether the radio plays on with the screen off |
| `settings.json` | The address for readers. It stands only on the support page |

```
npm install
npm start               run the app on your phone with a development build
npm run check           check the types
npm run newsroom:build  after a change in newsroom/src or src/lib
npx esbuild newsroom/src/translate.ts --bundle --platform=node --format=esm --target=node22 --outfile=newsroom/translate.mjs
                        the translator, after a change in it or in src/lib
npm run feeds           which news sites answer right now
```

A test app for Android: Actions, Android test app, Run workflow. The file then appears under Releases.

How it works: the newsroom writes `edition.json`. Phones download that one file, so news sites are read once for everybody and not by every phone. Next to it are the recordings for “Read aloud”. For "Near you" the newsroom writes one small file for every local news site (`near/`), and a phone reads a site by itself only when that file is missing. If the newsroom cannot be reached for six hours, the app reads about 120 feeds itself and shows the outlets' own words.

Who writes: a small free model (Gemma 4) runs inside the newsroom's own run on GitHub and tells every story in easy words, from the text of one paper. It costs nothing, and it cannot reach the internet. Then it is asked about every sentence of its own whether the paper says this too, and a set of checks looks for wrong numbers, names and days and for copied sentences. A story that does not pass keeps the words of its paper. The list button of a story and the page “How it works” say that an AI tells the stories. With a key for Claude in the secrets (`ANTHROPIC_API_KEY`), Claude Haiku tells the main stories and writes why they matter, for at most $0.25 a day (`DAILY_BUDGET_USD`), and the free model goes on when that or the credit is used up. `CLAUDE_MODE` = `full` lets Claude make the whole edition, which costs more. To switch the free writer off: Settings, Secrets and variables, Actions, Variables, New variable, name `PEN`, value `off`.

The radio with the screen off: the website and the test app can do it. For the app in the stores, write `"screenOff": true` in `site.json` and `"enableBackgroundPlayback": true` in `app.json`, and build it again. Google Play then asks about a service for playing sound (App content, Foreground service permissions) and wants a link to a short film of the radio on the lock screen.

What protects the app against attacks, and what its owner has to do: [SECURITY.md](.github/SECURITY.md).

## Credits

News feed list: based on [Kite](https://github.com/kagisearch/kite-public) by Kagi (MIT). Typefaces: Schibsted Grotesk and Newsreader (SIL Open Font License). Icons: Lucide (ISC). Countries: [countries database](https://github.com/mledoze/countries) (ODbL). Maps: Natural Earth (public domain). Towns: GeoNames (CC BY 4.0). Earthquakes: US Geological Survey. Storms, volcanoes, floods and fires: GDACS and NASA EONET. Weather: Open-Meteo, MET Norway and the US National Weather Service. Photos: Wikimedia Commons, with name and licence on each photo. Context: Wikipedia (CC BY-SA 4.0), with a link under each text. Voices: [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0). Writer: [Gemma 4](https://huggingface.co/google/gemma-4-E4B-it) (Apache 2.0).

The full notices are in [LICENSES.md](LICENSES.md).
