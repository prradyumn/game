# Snake and Ladder — Integer Version

Open `index.html` in Chrome/Edge/Safari (double-click works; no server needed).

## Rules in this draft
- Board runs from **−50** (seafloor) to **+50** (summit). **0** is the wooden boardwalk along the shoreline, with a gold 0 tile in the first column between +1 and −1; both explorers start there.
- Each turn: roll the **sign die** (4 plus faces, 2 minus faces) and the **number die** (1–6). Move = position + (±n).
- After the roll, the player **picks the square** where the explorer will land: tap any square (or drag the explorer onto one, or use the arrow keys) — picking is the answer, there is no Go button. Nothing is restricted; they work out the sum themselves.
  - Every pick stays for 3 seconds first (a countdown bar shows it), so a slip or an overshoot can be fixed by tapping another square.
  - Then it's judged. Right: green square, chime, and the explorer is placed on that square (narrator: "You land on …. Good job."). Wrong: counts as a try.
  - Wrong: gentle feedback and a hint aimed at the specific mistake (`js/answer.js` → `diagnose`): wrong direction, didn't move, counted the starting square, skipped 0, close, far off, or past ±50. The 2nd wrong answer also lights up the path (no extra words); the 3rd switches to **counting together** (tap to hop, one tap per square).
  - Stars: 3 for the first try, 2 for the second, 1 for the third — shown on the player card and the win screen.
  - The computer still moves on its own. No equations are shown on screen; the roll is shown on the dice and the round chip on the tray.
- Ladders add (+), snakes subtract (−). Values are on the tags. The big python at +43 slides you all the way down to −40.
- Reach or pass +50 to win. You can't go below −50.
- Student vs computer; the computer rolls automatically.

## Files
- `index.html` – markup for all screens
- `css/style.css` – look + static screen layouts
- `js/layout.js` – **single source of truth** for every HUD rectangle (landscape 1920×1080 and portrait 1080×1920 stages)
- `js/board.js` – board numbering, ladder/snake placement (`LADDERS`, `SNAKES`), canvas drawing, layout validation
- `js/game.js` – tokens and the turn state machine
- `js/ui.js` – 3D dice, Roll/Hop button and nudges, hop bubble, banner, cards, toast
- `js/cinema.js` – camera zoom/follow during moves
- `js/fx.js` – splashes, sand puffs, bubbles, sparkles, confetti, ambient clouds/birds/fish
- `js/audio.js` – sound hooks (placeholder synth now; add files to `audio/` and list them in `AVAILABLE`)
- `js/asset-sizes.js` – auto-generated logical (original) sizes of every shipped image
- `assets/` – the shipped art as WebP: only the images the game uses, downscaled to about 2× their largest on-screen size
- `_source-art/` (git-ignored, local only) – full-resolution PNG/JPG originals, including unused kit parts.
  After changing art there, run `node tools/optimize-assets.js` (needs Playwright). The shipped list is `tools/used-assets.json`

## Handy URL flags
- `?play` – skip the start screen and tutorial
- `?tutorial` – jump straight into the live tutorial
- `?fast=4` – speed everything up 4×
- `?debug` – show every token anchor and HUD rectangle
- Console: `ISL.game.force([1,6],[-1,3])` queues dice results; `ISL.board.validate()` checks the board layout.

## Move camera
After the dice land, the camera (`js/cinema.js`) zooms in so the character fills the view, and follows every hop, snake slide and ladder climb.
Each hop plays a note that climbs for + moves and falls for − moves, and a running count (+1, +2, …) pops over the token. With *reduce motion* turned on, the camera stays still.

## Dice
The dice are CSS 3D cubes built in `js/ui.js` from the face art (`dice/sign-kit/plus-face`, `minus-face`, `dice/digits/digit-01…06`): four plus faces and two minus faces on the sign die, and 1–6 on the number die (opposite faces add to 7). A roll tumbles each cube to its result face. To restyle them, replace those images.

## Screen transitions
Every screen change runs under the wave wipe (`transition()` in `js/main.js`): Play, How to play, Skip tutorial, the end of the tutorial, Play again, Restart, and Home.
The swap happens while the wave fully covers the stage, so resets never show, and modal fades are switched off under the wave. Extra clicks are ignored mid-transition, and Pause, Help and Esc wait until the wave has passed.

## Controls feedback
- On your move the dice box and Roll glow and a yellow arrow bounces over Roll straight away; tapping the dice box rolls too. During the computer's turn Roll is dimmed ("Wait…"). After 3.5 s idle it also nudges: a wiggle, the dice hop and a soft chime (repeats every 5 s). While hopping, the button reads **Hop!**, and if the player stalls for 3 s the hop bubble bounces (the "Now tap to hop!" line is spoken once, at the start).
- The token whose turn it is gets a glowing ring, and the active player card glows. There is no turn banner or ribbon text.
- **Space** rolls or hops. **Enter** does too, unless another button has focus. **Esc** pauses, or closes the rules sheet if it was opened from the pause menu.
- Corner buttons: **Back** (opens the menu) and **Pause**. The pause menu holds Resume, Restart, Home, **Rules** and **How to play**. There is no sound button; closing Rules returns to the pause menu. The game pauses itself when the tab or window loses focus.
- The right column shows a **Goal: reach +50** progress bar (both explorers) The board itself is kept clean: snakes and ladders are flat (no number tags, no shadows) and only the two counters have a little 3-D look (lit edge, round base, contact shadow). A tapping hand nudges the next action (Tap to start, Play, Next, Roll, the explorer when a pick stalls).

## Opening cinematic
Every load opens with a ~7 s intro: you rise from the deep sea, a ladder bursts out of the water, snakes appear, the title slams in, both explorers land on the jetty, and an integer ticker counts −50 → +50. Then an SVG wave sweeps you to the start screen. **Skip ›** (or `?nointro`) jumps past it. Code: `js/intro.js`.

## Live tutorial
**Play** shows the **Rules of the Game** (four slides, each read aloud, with Back / Next; mandatory), then the **live tutorial** (it has a Skip button) before every new game, including Restart and Play again. **How to play** in the pause menu opens the rules and then the tutorial again.

## Voiceover
- All lines live in `js/voice-lines.js`: numbers −50…+50 spoken as "minus three" / "plus four", the gameplay prompts, and the tutorial script.
- Narration currently uses the browser's built-in voice for every line, spoken straight from `js/voice-lines.js` (which matches the dialogue sheet). There are no recorded clips; add them with the generator below.
- Generated clips (`audio/voice/*.ogg`, Opus 32 kbps) use `gemini-2.5-pro-preview-tts`, voice **Puck**, directed as a friendly explorer guide (numbers and the words "plus" and "equals" are read evenly so they splice into equations).
- To regenerate from the command line: `GEMINI_API_KEY=... node tools/generate-voice.js` (`--force` remakes everything, `--only id,id` remakes chosen lines, `--voice` and `--model` override). It needs ffmpeg. Keep the key in the environment and never commit it.
- Use a TTS model that follows spoken style direction. `gemini-3.8-flash-tts` reads the direction (and `[tags]`) aloud, so it isn't suitable.
- Browser alternative: open `tools/voice-generator.html` in Chrome or Edge, paste your key, press **Choose the game folder & generate**, then pick this `game` folder.

## Sound and music
- **Tap to start:** browsers keep audio locked until the first tap, so the game opens on a short *Tap to start* screen; that tap unlocks sound and the intro plays with full audio.
- **Sound effects** (`audio/sfx/*.ogg`): generated with ElevenLabs Sound Effects (`eleven_text_to_sound_v2`). Each was picked from 2–4 variations, trimmed, level-matched and encoded as Ogg Opus 64 kbps. `intro_*` files are the intro's cue sheet (deep-sea bed, bubbles, surface splash, water burst, ladder creak, hiss, whoosh, title boom, shimmer, dice pops, dock landings, +50 bell, the wave); the rest are gameplay (dice, dice landing, hop boing, sand step, water plip, splash, camera whoosh, nudge, ladder climb, snake slide, turn, win, lose, click).
- **Music** (`audio/music/`): made with Gemini Lyria 3. `intro.ogg` is a 12 s cue whose big hit is lined up with the title slam (2.75 s into the intro); `loop.ogg` is a calm 3-minute island loop, crossfaded end-to-start so it loops seamlessly. The loop starts on the start screen and plays through the game.
- **Mixing** (`js/audio.js`): effects and music run on separate Web Audio buses; big effects and the voiceover briefly lower the music. Pause suspends all audio. The pause menu has **Sound** (everything) and **Music** (music only, remembered) switches.
- Hop pitch rises for + moves and falls for − moves (the boing sample is re-pitched per hop).
- Over http(s) every file is decoded up front for instant, overlapping playback; opened from `file://` it falls back to `<audio>` elements. A missing file falls back to a small synth sound.
- Intro timing lives in `js/intro.js` (search for "sound design"); per-event volumes are `EVENTS` in `js/audio.js`.
