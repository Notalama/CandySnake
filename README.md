# Candy Snake

A quiet, touch-first 3D toy for young children. It starts directly on the play mat, with a stationary snake, six sweets, no music, no score and no loss condition. All geometry, materials, illustrations, sounds and icons are local. The app uses Three.js, TypeScript and Vite, with no backend, accounts or analytics.

## Run locally

Use Node.js 22.12+ or 24 LTS and npm. From this directory:

```sh
npm install
npm run dev
```

Open the URL Vite prints (normally `http://localhost:5173`). Hold a finger or the primary mouse button anywhere on the mat. On a distant press the snake approaches at 2.8 short screen lengths per second. Once it catches up it follows the drag directly, even when automatic movement is enabled. Lift to stop or resume automatic movement. Additional touches are ignored, and a palm left resting on the glass does not block the next finger. In Free Play the snake sits slightly above a fingertip so its face stays visible. The snake can turn all the way around.

```sh
npm run test       # deterministic logic tests, no browser required
npm run check      # strict TypeScript checking
npm run build      # checks types, builds dist/ and generates the offline worker
npm run preview    # serve dist/ locally, normally at http://localhost:4173
```

For a reproducible install from `package-lock.json`, use `npm ci` instead of `npm install`.

## Parent settings

Hold the small, pale flower stitched into the mat at the **upper right for 2.5 seconds**, without dragging. On a keyboard press **S** (the same physical key on a Ukrainian layout). The drawer pauses play. X, Escape, S or tapping outside dismisses it without applying changes. **Save Changes** applies the draft. **Restore Defaults** resets the draft; save to keep it. **Restart Game** immediately restarts the active mode/level, discarding unsaved edits. If automatic movement is enabled it resumes when the drawer closes.

The default language is Ukrainian; switch to English under **Мова**. Settings, mode and level are stored locally on this device. Storage failures leave the game usable for the current session. A reload starts the selected level anew, not a saved drawing.

- **Вільна гра / Free Play:** Collect sweets to grow. Touching a distant part of the body trims the tail by default; the loose piece softly melts away. Choose Overlap to cross freely. Walls slide and stop safely. With walls off, hold near the edge to cross to the opposite side. Automatic Movement continues after release, turns away from walls and has four speeds, from Very Slow to Fast. The default is off, with Slow selected.
- **Замалюй поле / Color the Playground:** Paint six different silhouettes with a growing, anchored snake. Only newly covered area counts. Filling about 81% of the reachable area completes the picture.
- **Малюй цукерками / Candy Drawing:** Follow the dotted sweets through 102 unique outlines (basic shapes, nature, fruits, treats, objects, vehicles and animals). The closest sweet is slightly larger as a wordless hint. Order doesn't matter. The starting tail already counts as traced; sweep the head over every sweet and close the outline back to the tail. A coral ring marks any remaining uncovered gap after the last sweet. Once completed, a cartoon illustration of the shape fills the finished outline for about three seconds before the next level starts.

The guided modes use precise manual movement, safe edges and overlap without changing the Free Play controls. **Choose Level** shows all unlocked shapes for the selected drawing mode. Progress cycles back to the first shape. Short synthesized sound effects are on by default and can be turned off under **Звуки / Sound Effects**.

### Snake turns

Open **Повороти змійки / Snake Turns** and save to switch without restarting.

- **Вільні / Direct**. The head follows the drag directly. The body keeps its width even when the finger reverses.
- **Плавні / Rounded** is available in Free Play. It filters small pointer movements and limits curvature during both dragging and automatic movement. The tightest U-turn puts the two centre lines one body width apart, so the inner edges meet. A tiny circle can bring the head to rest against the neck. Drag away to continue. The head can lag behind the finger or stop short of an unreachable target. Distant crossings still use the selected self-collision rule.
- **Секційні / Segmented** is the default in all modes and uses direct steering with round 3D sections spaced along the trail.

### Graphics

Under **Графіка / Graphics**, choose **Покращена / Enhanced** (default) for stronger studio lighting, glossy highlights and a woven mat, or **Класична / Classic** for the lighter shading. Both use the same touch controls, rounded body and crossing shadows. Switching profiles preserves the current drawing.

### Letters

In **Вивчай літери / Learn Letters**, choose **Абетка / Alphabet** to trace 33 Ukrainian capitals (А–Я, default) or 26 Latin capitals (A–Z). Each letter has a picture and a Ukrainian or English example word with the letter highlighted. The menu language is independent of the alphabet. Switching alphabets starts at the first letter unless you choose a different one before saving. Follow the sweets on the highlighted stroke. When a stroke turns green, lift your finger and start again at the snake's new position. Other strokes stay visible as pale guides. A coral ring indicates a missed section. Letters advance after every stroke has been traced, then cycle from Я to А or Z to A.

## Static hosting and iPad

1. Run `npm run build`. Upload **the contents of `dist/` together**, including `sw.js`, `icons/`, `manifest.webmanifest` and `assets/`, to a static HTTPS host. A subdirectory works; open its URL with a trailing slash. Serve JS as JavaScript and the manifest as `application/manifest+json`. Allow `index.html` and `sw.js` to revalidate; hashed assets can use immutable caching. Do not open `index.html` via `file:`.
2. In Safari on the iPad, visit the HTTPS address online. Let the first load finish and the service worker install. Tap **Share → Add to Home Screen → Add** (enable **Open as Web App** if offered). Launch from the icon online once before testing offline; browser and installed-app storage can be separate.
3. For temporary LAN testing only, run `npm run dev -- --host 0.0.0.0` on a trusted network and open Vite's Network URL on the iPad. Plain HTTP on a LAN does **not** enable service workers. Offline caching is enabled only in production builds and needs HTTPS or localhost.

Updates install as a new versioned cache and activate after old tabs close. Safari can evict site data or restrict persistence in private browsing. Reopen online if the cache has been removed.

## Browser tests

After building, install the desired Playwright browsers and run:

```sh
npx playwright install chromium webkit
npm run test:browser
ENGINE=webkit npm run test:browser
```

Alternatively, use `CHROME=/path/to/chrome npm run test:browser` for an existing Chromium installation. The tests start their own local Vite servers. They exercise the real drawer and pointer surface, replay longer simulation paths, capture PNGs under `screenshots/`, and reload the production build offline. The six viewports range from 768 × 1024 portrait to 1366 × 1024 landscape. The test server alone exposes the simulation to Playwright. The PNG icons are already included; to regenerate them from the 3D face, run `node scripts/icons.mjs` with Chromium installed.

## Implementation and limits

- `src/game.ts`, `free.ts`, `trail.ts` and `levels.ts` contain the WebGL-independent simulation. A capped 120 Hz fixed step drives steering, distance samples, a spatial index, unique coverage and level progression. The short screen dimension is 1,000 world units. Drawing coordinates stay square across rotations; Free Play reorients the active path with the board.
- `src/render/` contains the orthographic scene, swept tube, instanced sections, vinyl character, procedural candy models, contact shadows and painted mat. The tube follows the tangents of the rendered path and fans out at sharp bends. Rounded steering supplies its own arcs and skips positional smoothing. A shader orders crossings and contact shadows by path distance. Free Play caps the live length at 12,000 units. Very long drawings bake older stationary tube sections into a fixed 1,536² layer, keeping a CPU copy for context restoration. Overlapping shadows keep only the strongest value, so retraced lines never darken. Pixel ratio is capped at 2 with a total pixel budget and reduces on sustained slow frames; if that does not help (for example, Low Power Mode caps the display at 30 FPS), full sharpness returns. Idle rendering is throttled. Reduced-motion preferences suppress decorative movement and particles.
- `src/input.ts`, `drawer.ts`, `settings.ts` and `localization.ts` handle input, the modal draft, versioned preferences and translations. Backgrounding or losing WebGL clears the pointer and pauses simulation.
- Use a modern browser with WebGL 2, Pointer Events and native dialogs (target Safari 16+). System edge gestures, Home indicator gestures and browser chrome are controlled by iPadOS. A browser emulator cannot validate real-device palm rejection, Safari toolbar changes, standalone installation, GPU memory pressure, thermal performance or sustained frame rate. Check these on the intended iPad in both orientations and Split View.

### Adding levels

- Add a closed outline to `outlines` or a filled shape to `playgrounds` in `src/levels.ts`. The shape closes automatically. Keep it within ±360 units of the centre and make sure the starting position fits. Recheck the coverage test for new filled shapes.
- For printed characters, `src/alphabet.ts` maps each label to an ordered list of separate strokes. Use `line(x1, y1, x2, y2, ...)` for corners and `arc(cx, cy, rx, ry, startDegrees, endDegrees)` for curves. Positive y goes down. Each new stroke lifts the pen. Only close a loop by explicitly returning to its starting point.
- Counts and picker previews derive from these lists. Keep the order stable for saved level indices. A new task with different win conditions still needs its own simulation rules, menu entry, translations and tests.
