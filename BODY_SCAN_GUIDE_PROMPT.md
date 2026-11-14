# FINAL SPRINT PROMPT: Body Page, Scan Effect, Guide Cards

Deadline: submission tonight at 12:00 am. Work in the priority order below and stop after each priority so I can check it.
This prompt overrides sections 8 and 9 (body scanner and scan sequence) of UI_PROMPT.md for the Body page.
AGENTS.md still applies: presentation changes only, engine, thresholds and tests stay untouched, changes are additive,
offline-first (no CDN, no external assets), and you report real command results (lint, typecheck, test, build).

------------------------------------------------------------------
## STEP 0 (done by me before you start): the body image asset

Reference: docs/design-refs/body-scanner-reference.png (a hologram body with cyan anatomy, floating status chips,
radar rings and a glowing platform). Match this look.

The figure must be saved as `public/body/hologram.webp` (plus `hologram.png` fallback): portrait, full body head to
feet, near-black or transparent background, no text, no labels, no watermark, under 400 KB.

Image-generation prompt (for Gemini or any image tool):
"Front view of a full-body human hologram standing on a glowing circular platform, translucent cyan wireframe anatomy
with skeleton and internal organs, all organs the same cyan tone with no red or orange highlights, soft glow,
plain solid very dark navy background (#070d1a), centered, whole body visible with margin, portrait 3:4,
no text, no labels, no UI elements, no watermark, no logo."

Why neutral colors: status colors (red, amber, green) must come from the real data and be drawn by the app as
overlay glows. A picture with a baked red brain would show the wrong status whenever the data changes.

Fallback if I can only supply the current reference picture: crop the figure only (about x 585 to 865 and
y 55 to 725 of the 1423x736 image), paint over the leftover leader-line pixels near the head with the background
color, remove the bottom-right sparkle watermark, and neutralize the baked red and orange with a CSS filter on the
image, for example `filter: grayscale(1) sepia(1) hue-rotate(160deg) saturate(3)`. Then tune until organs look
uniformly cyan.

------------------------------------------------------------------
## PRIORITY 1: Make the scan effect actually work (do this first)

Symptom: clicking the scan button shows no scan effect on the body.

1. Diagnose before changing anything, in this order, and tell me the root cause in one line:
   a. Does the click handler fire? (temporary console.log, remove afterwards)
   b. Does the scan state go idle -> scanning -> complete, or jump straight to complete (for example because data
      already exists, or because a reduced-motion branch finishes instantly)?
   c. Reduced motion: on Windows, "Show animations in Windows" turned off, or battery saver, makes the browser
      report `prefers-reduced-motion: reduce`. Check for blanket CSS such as
      `@media (prefers-reduced-motion: reduce){ *{animation:none!important;transition:none!important} }`
      which would also kill the scan. The in-app "Motion: on/off" toggle must be the source of truth: if the user set
      Motion on, play the scan even when the OS prefers reduced motion. Only ambient effects (radar rotation,
      starfield) follow the OS setting by default.
   d. Are the beam and overlay elements in the DOM with a non-zero size, above the image (z-index), not clipped by
      `overflow:hidden`, and not stuck at opacity 0 (a class like `off` never removed)?
   e. Do SVG elements animated with CSS transform lack `transform-box: fill-box`?
2. Fix the root cause. Drive the scan from JavaScript, not only from CSS keyframes: a requestAnimationFrame loop
   sets a CSS variable `--scan` (0 to 1) on the stage element, and the visuals read it. This stays reliable across
   browsers.
3. Expose `data-scan-state="idle|scanning|complete"` and `data-scan-progress` on the stage element, so a test (and
   I) can see what is happening.
4. Add one automated test: clicking Start scan moves the state to scanning, then to complete within 6 seconds
   (use fake timers or a mocked rAF).

Gate: I open the Body page, press Start scan, and visibly see the beam sweep the figure.

------------------------------------------------------------------
## PRIORITY 2: Dedicated Body page with the hologram figure and the scan

Navigation
- The "Body" item in the left sidebar opens a full page (route /body). This page is the only place with the
  scanner. The Dashboard shows a small static preview card (same image, no animation) with "Open body scanner",
  and its "Begin daily scan" button navigates to /body and starts the scan automatically.
- The Body page auto-plays the scan once when opened from "Begin daily scan", and always offers
  Start scan, Skip (also Escape) and Replay buttons.

Layout (match the reference picture)
- Page header: "BODY SCANNER", overall status chip, scan progress text
  (SCAN READY / SCANNING 42% / SCAN COMPLETE hh:mm), Start scan and Replay buttons.
- A large stage filling the page (at least 560 px tall; the figure about 80 percent of the stage height).
- Background: dark navy with concentric radar rings and faint radial grid lines (CSS radial and conic gradients,
  no images), one ring slowly rotating, a glowing ellipse platform under the feet.
- The figure `<img src="/body/hologram.webp" alt="Human body scanner figure">`, centered.
  Use `mix-blend-mode: screen` so a dark background disappears into the page.
- Floating label chips in left and right gutters with thin leader lines to the body, like the reference:
  pill shape, small status icon, status word, region name and key value.
    ACT = red, WATCH = amber, NO DATA = grey with a dash, NORMAL = green. Never color alone: icon + word always.
  Regions: Brain (left, top), Heart (right), Immune (left, middle), Metabolic (right, lower),
  Bones and muscles (left, bottom). Same data and status logic as the dashboard.
- Hotspot overlays on the figure: a soft radial glow in the region's status color (screen blend), pulsing slowly
  only for WATCH and ACT, plus a small ring marker. NO DATA regions get a dim cyan ring, never green.
- Click or Enter on a chip or hotspot opens the existing detail drawer for that region.
- Hotspot positions live in one config file `src/config/bodyHotspots.ts` as percentages of the figure box, so they
  can be tuned in one place. Starting estimates for the cropped reference figure (x%, y% from top-left):
  Brain 47/8, Heart 50/26, Immune 40/21, Metabolic 50/40, Bones 49/52. Check them visually against the final
  image and adjust.
- Responsive: under 900 px, chips move into a list below the figure.

Scan sequence on the image (4 to 5 seconds, all offline)
Layers, stacked inside the stage:
  1. Base figure: the image dimmed (opacity about 0.25, brightness 0.6) = "not scanned yet".
  2. Lit figure: the same image at full brightness with a cyan glow
     (`filter: drop-shadow(0 0 12px rgba(56,214,255,.5))`), revealed from top to bottom with
     `clip-path: inset(0 0 calc(100% - var(--y)) 0)` where `--y` follows the beam.
  3. Beam: a horizontal gradient line (about 3 px, bright cyan-white, glow) at `top: var(--y)`, with a soft trail
     gradient above it, wider than the figure.
  4. Overlays: hotspot glows and chips, hidden until locked.
Timeline:
  0.0 to 0.5 s  status "SCAN INITIALIZING", radar rings fade in, chips hidden, base figure dim.
  0.5 to 3.3 s  beam sweeps head to toe (ease-in-out), lit figure revealed behind it, progress text counts up.
                When the beam crosses a hotspot's y: lock-on ring contracts onto it with a quick ping, its status
                glow fades in, its chip pops in, and its real value counts up (about 400 ms).
  3.3 to 4.3 s  platform ring pulses once, status "SCAN COMPLETE hh:mm", live region announces
                "Scan complete. Overall status: Act." If any ACT exists, the status chip pulses once (not continuously).
Rules:
  - Presentation only. All values and statuses come from the real engine and data. Never randomize or fake values.
    Decorative marks must not look like readings.
  - Skippable (button and Escape). Pause when the tab is hidden. Animate transform, opacity and clip-path only.
  - The in-app Motion toggle decides; when Motion is off, show the final state instantly.
  - The image file is local and must be included in the PWA precache (vite-plugin-pwa globPatterns include
    png and webp) so the scan works offline. Verify with the network disabled.

Gate: Body page looks like the reference, the scan plays with lock-ons, works offline.

------------------------------------------------------------------
## PRIORITY 3: Guide page measurement cards

Current bug: under "How to take each measurement" the headings (Heart rate, Systolic blood pressure, and so on)
show no content, only empty space. Replace that list with a grid of cards.

Each card (2 columns on desktop, 1 on mobile), one per measurement:
  Heart rate, Blood pressure (systolic and diastolic together), Fasting glucose, Body temperature, Sleep, Mood,
  Exercise, Blood oxygen (SpO2).
- Card content: icon tile, measurement name and unit, one line saying what it tells you, and a button-styled
  label "Show instructions" at the bottom.
- The WHOLE card is clickable: click, Enter or Space toggles the instructions. Implement the card as a single
  `<button>` (or role="button" with tabindex=0) with `aria-expanded` and `aria-controls`. The "Show instructions"
  label is a styled `<span>` inside it, not a nested button.
- When open: instructions expand inline (smooth height animation, instant under reduced motion) showing
  3 to 5 numbered steps, a "Why it matters in space" line, and the normal range labeled "illustrative Earth
  reference". The label switches to "Hide instructions". Allow several cards open at once.
- Theme: use the theme tokens (card background, text, border, accent), so the cards look right in BOTH themes.
  In the light theme they are light cards with a soft shadow and dark text; in the dark theme they are dark glass
  cards. Hover state, visible focus ring, text contrast AA.
- Content: use the existing explanation content (src/content) when it exists. If it is missing, add it there with a
  `source` and `reviewStatus` field. Fallback steps:
    Heart rate: 1 Sit quietly for 5 minutes. 2 Use your wearable or sensor, or find your pulse at the wrist.
      3 Read the beats per minute. 4 Enter the resting value (not right after exercise).
    Blood pressure: 1 Sit quietly for 5 minutes. 2 Put the cuff on your upper arm at heart level.
      3 Stay still and do not talk while it measures. 4 Enter both numbers. 5 Repeat once after a minute if unsure.
    Fasting glucose: 1 Measure before eating or drinking anything but water. 2 Wash and dry your hands.
      3 Follow your meter's instructions for the test strip. 4 Enter the number.
    Body temperature: 1 Wait 15 minutes after exercise or a hot drink. 2 Use the thermometer as its instructions say.
      3 Use the same method each day. 4 Enter the number.
    Sleep: 1 Note when you went to bed and woke up. 2 Subtract time awake during the night.
      3 Enter total hours, for example 6.5. 4 If you wear a tracker, check its estimate.
    Mood: 1 Pause and think about how you felt today. 2 Pick a number from 1 (very low) to 10 (very good).
      3 Be honest: reporting how you feel is never penalized.
    Exercise: 1 Add up minutes of exercise today, including resistive exercise. 2 Enter the total minutes.
    Blood oxygen (SpO2): 1 Warm your hands and sit still. 2 Clip the fingertip sensor on. 3 Wait for a steady
      reading. 4 Enter the percentage.

Gate: Guide page shows the cards in dark and light themes, each opens and closes by clicking anywhere on it.

------------------------------------------------------------------
## PRIORITY 4: Fixes seen in my screenshots (only if time remains)

- At 1366x768 the right column of the Dashboard is squeezed: the Trend chart is cut off, the Guidance card is
  empty and Today's Actions shows one line. Let the main area scroll, give cards a minimum height, and make sure
  Guidance renders its content.
- Light theme: check every page (Dashboard, Body, Guide) for unreadable text.
- Do not add new features.

------------------------------------------------------------------
## PRIORITY 5: Submission readiness (last 45 minutes)

- README has a screenshot or GIF of the scan, the disclaimer (decision support, not a medical device, synthetic
  data, illustrative thresholds, not endorsed by NASA or CSA), quick start and limitations.
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` all pass, and the offline test passes with the
  network disabled.
- Report anything not verified. Do not claim a pass you did not run.

------------------------------------------------------------------
## ACCEPTANCE CHECKS (report each as pass / fail / not verified)

[ ] Root cause of the missing scan found and stated in one line
[ ] Start scan on /body shows the beam, the top-to-bottom reveal, lock-ons, chip pop-ins and count-ups
[ ] Scan values equal the engine values; no fake numbers
[ ] Scan works when OS reduced motion is on but the in-app Motion toggle is on
[ ] Skip and Escape work; Replay works; Motion off shows the final state instantly
[ ] Body page matches the reference look; NO DATA regions are grey, never green
[ ] Hotspot glows come from status data (change the data and the colors change)
[ ] Dashboard shows only a static preview and links to /body
[ ] Image is precached; scan works with the network disabled
[ ] Guide: cards open and close from a click anywhere, Enter and Space; aria-expanded is set
[ ] Guide cards look correct in dark and light themes with AA contrast
[ ] Lint, typecheck, tests and build pass (real output shown)