# The minute-long lap

I compared seven games using public source code and in-game guides. These are observations about mechanics, not hands-on rankings or claims about retention. The performance measurements below are for BNB Dash. The design question was how to make two choices feel like driving while leaving enough time to read.

## Seven references

| Game and evidence | Control and pace | Feedback, stakes and reason to return |
| --- | --- | --- |
| [Chromium Dino](https://github.com/chromium/chromium/blob/main/components/neterror/resources/dino_game/offline.ts#L856-L916) | A tap or key jumps immediately. Down ducks or speeds descent. Speed rises to a cap, with a gentler start on small screens. | A milestone cue rewards distance. A [hit sound and vibration](https://github.com/chromium/chromium/blob/main/components/neterror/resources/dino_game/offline.ts#L1365-L1407) mark the end of a run. Enter restarts against a local high score. One error ends the attempt, too harsh for eight questions. |
| [JavaScript Racer](https://github.com/jakesgordon/javascript-racer/blob/master/v4.final.html#L126-L240) | Arrow keys or WASD drive. The [road](https://github.com/jakesgordon/javascript-racer/blob/master/v4.final.html#L438-L454) opens straight and eases into turns. Reaching full speed takes five seconds. | Parallax and the speedometer make acceleration legible. Cornering at speed risks drifting off-road. Traffic hits cost speed. The next lap starts automatically and the fastest lap is highlighted and saved. |
| [SuperTuxKart](https://github.com/supertuxkart/stk-code/blob/master/data/gui/screens/help/help1.stkgui#L45-L75) | Steer through a skid or spend nitro for a burst. Holding a skid longer trades control for a stronger exit boost. | A visible gauge makes potential speed tangible. The [replay menu](https://github.com/supertuxkart/stk-code/blob/master/data/gui/dialogs/ghost_replay_info_dialog.stkgui#L26-L53) makes racing a recorded ghost a distinct reason to repeat a track. |
| [Hextris](https://github.com/Hextris/hextris/blob/master/js/input.js) | Left and right rotate the board. [Waves](https://github.com/Hextris/hextris/blob/master/js/wavegen.js) arrive faster as difficulty rises. | [Impact shake](https://github.com/Hextris/hextris/blob/master/js/Hex.js) locates contact. Chasing a [timed combo](https://github.com/Hextris/hextris/blob/master/js/checking.js#L68-L80) earns a floating multiplier but risks stacking too high. A broken chain gives the next run a target. |
| [ClassQuiz](https://github.com/mawoka-myblock/ClassQuiz/blob/master/frontend/src/lib/play/question.svelte#L174-L225) | Big colored answer targets sit alongside a countdown. Each round restores the reading budget. | [Speed awards points on correct answers](https://github.com/mawoka-myblock/ClassQuiz/blob/master/classquiz/socket_server/player.py#L143-L157). The [result](https://github.com/mawoka-myblock/ClassQuiz/blob/master/frontend/src/lib/play/results_kahoot.svelte#L36-L47) separates points earned from total points. A [QR code or PIN](https://github.com/mawoka-myblock/ClassQuiz/blob/master/frontend/src/lib/play/admin/game_not_started.svelte#L66-L84) makes inviting others easy. |
| [2048](https://github.com/gabrielecirulli/2048/blob/master/js/keyboard_input_manager.js) | Arrow keys and dominant-axis swipes agree on direction. The player sets the tempo. Each [valid move](https://github.com/gabrielecirulli/2048/blob/master/js/game_manager.js) adds a tile, increasing board pressure. | Merging clears space and awards points. A score increment, a saved best and a dedicated retry make a small improvement worth another try. |
| [Hello Wordl](https://github.com/lynn/hello-wordl/blob/main/src/Game.tsx#L105-L227) | Physical and on-screen keys work alike. Six guesses replace a timer. An exploratory guess spends one chance. | Color and spoken clues reward each guess. [Seeded links and a spoiler-free result grid](https://github.com/lynn/hello-wordl/blob/main/src/Game.tsx#L318-L360) make scores comparable. Native sharing, clipboard and a visible link cover different devices. |

## What we steal

1. **Respond on contact.** Use both halves of the screen and respond before the finger lifts. Keep swiping and physical keys equivalent. Teach once, then let retries jump straight in.
2. **Accelerate the scenery, protect the question.** Give the opening ten seconds room. Increase road speed, camera response and peripheral streaks as the lap unfolds. Reserve stronger effects for the moment the car crosses a gate. Keep text still.
3. **Pay for precision.** Reward a clean chain with a stronger boost. Let a driver risk a late switch just before a gate closes for extra points. A miss costs time and breaks the chain. The next gate gets its full reading window.
4. **Give tomorrow and the next minute different hooks.** Save a personal best, let friends race a ghost, and use one UTC seed per day. Put the score, Shanghai outline and a way to replay on the PNG without giving away the answers.

## Before and after the first arcade update

I compared local production builds of merged main (`3f2bbc0`) and this branch in the same headless Chromium environment. I used a local static server with the Vercel security headers. The hosted site returned HTTP 403 from this workspace.

| Measure | Main | Revised |
| --- | --- | --- |
| Touch input | Commit on release | Steer on contact and reverse during the swipe |
| Time to move 90% of a lane at 60 Hz | 11 frames, 183 ms | 7 frames, 117 ms |
| Start delay on a retry | 3 seconds | None |
| Gate reading time | 5.1 seconds | 5.1 seconds |
| Mean lap time over all 256 answer patterns | 61.41 seconds | 61.41 seconds |
| First visit at 390 × 844 | 288 KB | 302 KB |
| First visit at 1366 × 768 | 377 KB | 392 KB |
| Frame callbacks per second at 390 × 844 | 52.7 | 59.3 |
| Frame callbacks per second at 1366 × 768 | 58.7 | 59.7 |

The transfer budget counts compressed HTTP response bodies on a fresh visit, including fonts, one responsive WebP and service worker installation. HTML, CSS, SVG and JavaScript used gzip level 6. KB uses 1,000 bytes. Game state timings come from stepping the simulation at 60 Hz. Lane travel begins at the steering command, so it excludes the previous wait for a finger to lift.

The frame figures are medians of three 3-second samples per build and viewport using seed 7234 after the first question appears. They measure browser animation callbacks in headless Chromium 156. Device performance, touch hardware and physical vibration can vary. The road canvas lowers its internal pixel count when the measured rate falls below 52 callbacks per second. The HTML overlay stays at full resolution. I used a touch-enabled phone viewport, exercised steering before finger release and confirmed the vibration requests with a test double.

The individual samples varied with machine load. Each trial ran main followed by this branch.

| Viewport | Main samples | Revised samples |
| --- | --- | --- |
| 390 × 844 | 58.0, 52.7, 52.4 | 59.3, 59.3, 59.7 |
| 1366 × 768 | 58.7, 57.0, 59.3 | 48.7, 60.0, 59.7 |

## How the bonus feels

At gate four, the driver waits in the right lane until the timer turns blue. Moving left before the gate closes earns 160 points for a fourth consecutive hit plus 50 for the late switch. Staying on the correct side throughout earns 160 and the regular speed boost.

The follow-up tuning adds a short kick to the late switch. In a [seed 42 race](../test/arcade.test.mjs), hitting gates three through six with late switches moves the driver from third to second with the same four correct answers. The final three reading windows now shrink to 4.78, 4.50 and 4.25 seconds. Ghost links from the first update preserve the original timing for both cars.

<p>
  <img src="late-switch.png" width="280" alt="The timer turns blue at the fourth gate with the car in the right lane">
  <img src="near-miss.png" width="280" alt="The car switches left, gets the fourth hit and earns 210 points">
</p>
