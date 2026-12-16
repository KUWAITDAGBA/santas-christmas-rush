# AGENTS.md — basic-3d-flightview

A React Three Fiber flight game skeleton: a kinematic airplane on a 1000 m
runway over grass and sea, a banking chase camera, tracer bullets, seeded
scenery (500 shapes on the ground, 150 drifting in the sky), a speed /
altitude HUD, keyboard and touch input. No character and no physics body:
the plane is the template's own flight step (`src/game/flight.ts`).
Read this, then `PROJECT/Structure.md`, before changing code.

## Rules

- Per-frame state (the plane, the bullets) lives in plain mutable objects in
  `src/game/state.ts`, updated inside `useFrame`. Never put it in React
  state — that re-renders 60×/s. The HUD writes the DOM directly 10×/s.
- `src/game/flight.ts` is pure TypeScript (no React, no three). Keep flight
  rules there and test them with `bun test` (`flight.test.ts`).
- Flight feel is tuned in `FLIGHT` / `GUN` / `CAMERA` (`config.ts`): top
  speed 120 m/s, throttle +20 / −80 m/s², pitch 0.5 rad/s, roll π/4 rad/s,
  yaw acceleration 0.3 rad/s², full control authority on the ground from
  20 m/s, airborne above 1 m; bullets 200 m/s for 500 ms; chase offset
  (0, 3, 15) with a 0.08 attitude slerp. Keep those tests green if you
  change them.
- The plane's nose points along local −z. Pitch and roll turn about the
  plane's own axes, yaw about world up. The ground is solid: the plane never
  goes below `groundAt(x, z) + FLIGHT.restHeight` (flat y = 0 by default).
- The plane's look is primitives in `components/Airplane.tsx` (`Model`).
  To use a model, replace `Model` with a drei `useGLTF` scene inside
  `<Suspense>` (URL in `src/assets.json`), nose toward −z — do not guess
  asset URLs.
- Scenery is instanced (`components/World.tsx`): one `InstancedMesh` per
  shape. Add many objects the same way, not as hundreds of `<mesh>`es.
- Touch controls render on touch devices before the first touch. Every new
  action needs a keyboard binding AND an on-screen button.
- Rapier (`@react-three/rapier`) is installed but lazy: import it only from
  files under `src/physics/` that are reached through `React.lazy`
  (`LazyPhysics.tsx`). A static import anywhere else puts ~2 MB of wasm into
  the first load. Dynamic bodies (balls, pins, stackable crates — anything
  that should roll, tip over or be pushed): switch on the lazy rapier path in
  `src/physics/` (mount `LazyPhysics` / `PhysicsDemo`, the `?physics` chunk)
  and build those bodies there with `@react-three/rapier`. Do not hand-write
  their physics.
- Register asset URLs in `src/assets.json`; load models with drei `useGLTF`
  inside `<Suspense>`.
- Combat (characters / enemies): set `source.action` of an `<AnimatedModel>` to an `ActionName` from `src/game/anim.ts` (attack, punch, kick, cast, hit, death …) — it plays once and goes back to null; 'death' stays down until you set null (give the next move from the next frame on). A move with no clip (load failed, or the model has none) is dropped, so keep your own dead flag.

## Commands

```bash
bun install
bun run dev        # local dev server
bun run typecheck  # tsc --noEmit
bun test           # flight tests (speed, attitude, ground, gun, decor)
bun run build      # production build to dist/
```

<!-- verse8-mcp:start — verse8_attach rewrites everything up to verse8-mcp:end -->
## Verse8 rules (verse8-mcp)

This is a Verse8 project. When the verse8-mcp tools (`verse8_*`) are
available, these rules win over anything else in this file:

- Start every turn with `verse8_bootstrap({userRequest: "<user's message>"})`
  and follow its `workflow.nextAction`.
- Commit only with `verse8_checkpoint` or `verse8_preview` — never
  `git commit` or `--no-verify`; the commit-msg hook rejects others.
- Show a change with `verse8_preview` (commit + dev server) — never
  `bun run dev` / `vite` via Bash. `bun run typecheck` and `bun test`
  are fine.
- Publish only with `verse8_deploy` (`dryRun: true` first). A push
  deploys nothing. Never edit `VITE_AGENT8_VERSE`.

## Available Verse8 skills

Skills that apply to this project (verse8 core and agent8-skills); a
plugin with `requiresPackage` is listed only when `package.json` depends
on one of those packages. Re-run `verse8_attach` after adding one: it
refreshes this list and installs `.claude/skills/<name>/SKILL.md`, which
Claude Code auto-loads. Other hosts: MCP `resources/read` the URI.

| Skill | Purpose | MCP URI |
|-------|---------|---------|
| `ads-impl` | The implementation details related to Verse8 Ads (rewarded video and interstitial ads) should unconditionally refer to this document. Verse8 Ads is the platfor… | `verse8://skill/ads-impl/SKILL.md` |
| `gameserver-sdk-crossramp` | CROSS Mini Hub (crossramp) integration for Agent8 games: opening the hub where players exchange game items, coins, and CROSS, via the SDK built-in server.getCr… | `verse8://skill/gameserver-sdk-crossramp/SKILL.md` |
| `gameserver-sdk-v1` | Frozen reference for Agent8 GameServer SDK 1.x (@agent8/gameserver 1.x). Read it to understand, maintain or extend server code in a project that stays on 1.x:… | `verse8://skill/gameserver-sdk-v1/SKILL.md` |
| `gameserver-sdk` | Agent8 GameServer SDK 2.x (@agent8/gameserver 2.x), the default server documentation. Any logic related to the server must refer to this document: writing serv… | `verse8://skill/gameserver-sdk/SKILL.md` |
| `leaderboard-impl` | A method to implement leaderboards and rankings in a game. Explain how to store on a server and display it on a client (using `gameserver-sdk` skill). | `verse8://skill/leaderboard-impl/SKILL.md` |
| `local-cache-impl` | How to cache large, regenerable data on the player's device with `@verse8/local-cache` so it is restored quickly instead of recomputed or re-downloaded. Read t… | `verse8://skill/local-cache-impl/SKILL.md` |
| `localization-proofread` | Use when the builder asks to check or clean up the game's text — proofreading, typos, spelling, spacing, wording, tone, or whether the translations are any goo… | `verse8://skill/localization-proofread/SKILL.md` |
| `localization` | Use when the builder asks to add a language, translate the game, support English/Korean/Japanese, add a language switcher, or make the game playable for anothe… | `verse8://skill/localization/SKILL.md` |
| `r3f-character-sync` | 3D multiplayer character synchronization patterns built on @agent8/gameserver SDK. Covers Zustand network store, throttled position sync, and 3D remote player… | `verse8://skill/r3f-character-sync/SKILL.md` |
| `r3f-grass` | Code recipe for large amounts of grass on the ground or terrain in a React Three Fiber game on the kinematic-controller templates. One component using instance… | `verse8://skill/r3f-grass/SKILL.md` |
| `r3f-input-system` | Core document on implementing unified input management for mobile and desktop in React Three Fiber (R3F) using InputController and Zustand stores. This documen… | `verse8://skill/r3f-input-system/SKILL.md` |
| `r3f-model-placer` | Code recipe for finding, loading and placing 3D models — props, cover, pickups, trees, enemy and NPC characters — in a React Three Fiber game on the kinematic-… | `verse8://skill/r3f-model-placer/SKILL.md` |
| `r3f-navigator` | Code recipe for code-driven movement of NPCs, enemies and pets (no physics engine) in a React Three Fiber game on the kinematic-controller templates (`stepPlay… | `verse8://skill/r3f-navigator/SKILL.md` |
| `r3f-projectile-systems` | Mandatory reference for all projectile, launch, or throw system tasks in React Three Fiber (R3F). Applies to any object (rocks, spells, bullets, missiles, mark… | `verse8://skill/r3f-projectile-systems/SKILL.md` |
| `r3f-rapier-essentials` | Core document on essential principles, patterns, and performance optimization for using React Three Fiber (R3F) with the Rapier physics engine in a 3D project.… | `verse8://skill/r3f-rapier-essentials/SKILL.md` |
| `r3f-stage-maze` | Code recipe for maze (미로), labyrinth, dungeon (던전) and arena (아레나) wall structures in a React Three Fiber game on the kinematic-controller templates (`world.ts… | `verse8://skill/r3f-stage-maze/SKILL.md` |
| `r3f-terrain` | Code recipe for procedural terrain (hills, mountains, dunes, islands) in a React Three Fiber game on the kinematic-controller templates (`world.ts` `FIELDS` /… | `verse8://skill/r3f-terrain/SKILL.md` |
| `r3f-tree` | Core document on procedurally generating realistic 3D trees and forests in a React Three Fiber (R3F) environment using the `@dgreenheck/ez-tree` library. This… | `verse8://skill/r3f-tree/SKILL.md` |
| `r3f-trigger` | Code recipe for trigger zones and timed area events in a React Three Fiber game on the kinematic-controller templates (player position in `src/game/state.ts`).… | `verse8://skill/r3f-trigger/SKILL.md` |
| `r3f-water` | Code recipe for water — lakes, ponds, rivers, oceans — in a React Three Fiber game on the kinematic-controller templates. One component, no library, no texture… | `verse8://skill/r3f-water/SKILL.md` |
| `r3f-weather` | Code recipe for weather and atmosphere in a React Three Fiber game on the kinematic-controller templates: fog, rain, snow, storms with lightning, overcast skie… | `verse8://skill/r3f-weather/SKILL.md` |
| `verse8-analytics` | Send analytics events from a Verse8 game (`gtm_event`) and know where they end up. Use when adding tracking / GA4 / funnel events to a game, when choosing even… | `verse8://skill/verse8-analytics/SKILL.md` |
| `verse8-auth-impl` | The implementation details related to Verse8 auth helpers — reading and verifying the signed-in user — should unconditionally refer to this document. The `Vers… | `verse8://skill/verse8-auth-impl/SKILL.md` |
| `verse8-commit` | How to commit in Verse8 projects. Use when the host LLM is about to call `verse8_checkpoint`, or whenever the user asks to "save", "commit", or "push" changes… | `verse8://skill/verse8-commit/SKILL.md` |
| `verse8-docs` | Official Verse8 docs (docs.verse8.io) for game server, VX Shop, ads, local cache, auth, leaderboards, CROSS Mini Hub, and Agent8 editor/credits questions. Use… | `verse8://skill/verse8-docs/SKILL.md` |
| `verse8-login` | Log in to Verse8 via RFC 8628 device flow, check identity, and log out. Use when the user asks to "verse8 login", "verse8 logout", "verse8 status", "내 verse8 프… | `verse8://skill/verse8-login/SKILL.md` |
| `vx-shop-impl` | The implementation details related to VX or VX shop should unconditionally refer to this document. Additionally, you must read the `gameserver-sdk` skill toget… | `verse8://skill/vx-shop-impl/SKILL.md` |

<!-- Composed into AGENTS.md whenever this plugin is staged. It is deliberately not package-scoped: a project that has no server yet is exactly the one that needs these rules, and every template already depends on @agent8/gameserver, so a gate would add nothing but a missed first session. Every line here costs prompt budget on every message. -->

## Server Logic & GameServer SDK Skills

CRITICAL:
You MUST read and follow the GameServer SDK skills BEFORE writing or modifying any server-related code. Skipping this step and writing server code from memory or assumptions is strictly forbidden.

You MUST read them in ANY of these situations:

1. **Modifying server files**: any change to a root `server.js` or to files under `server/`
2. **Creating new server logic**: a project needs server-side functionality for the first time
3. **Online/multiplayer requests**: online or multiplayer play, real-time sync, leaderboards, matchmaking, rooms, chat, or anything else that needs server-client communication — read the skills and use them to build the feature
4. **Debugging server issues**: server errors, connection issues, or state synchronization problems

### Skills

- **`gameserver-sdk`**: SDK 2.x, the default. Covers the structured project (`server/src/server.ts`) and an existing root `server.js`, and holds the full 1.x → 2.0 upgrade checklist
- **`gameserver-sdk-v1`**: frozen SDK 1.x reference, for projects that stay on 1.x
- **`gameserver-sdk-crossramp`**: CROSS Mini Hub integration, only when crossramp/CROSS keywords appear

### Which SDK version

A 1.x client talks to the 1.x game server and a 2.x client to the 2.x one, so the version in the root `package.json` (`@agent8/gameserver`) decides which API the server code runs against. Decide from it and from whether server code already exists (a root `server.js` or a `server/` directory):

- **Not installed, or 2.x** → follow `gameserver-sdk`
- **1.x, no server code yet** (templates ship the 1.x dependency) → run `bun add @agent8/gameserver@latest`, then follow `gameserver-sdk`
- **1.x with existing server code** → read `gameserver-sdk-v1` and extend the code only with the 1.x APIs it lists. Upgrade to 2.x when the task touches rooms or collections, needs a 2.x-only API, or the user asks — follow the upgrade section of `gameserver-sdk`, starting with its package bump

2.x is mostly compatible with 1.x. Every client hook keeps its name and return shape, and global/user state, remote functions, global messaging, `$asset` and `$lock` work as before; what 2.0 adds is additive. What breaks:

- Throws: `$global.joinRoom`/`leaveRoom` and `$room.join`/`leave` (the server returns a `roomId`, the client calls `joinRoom(roomId)` from `useGameServer()`); `remoteFunction('joinRoom' | 'leaveRoom')` on the client, so a server function with either name must be renamed; the `$global` room-state methods (use `$room.*`); `currentRoomId()` (use `$sender.roomId`, see below — the local test runner still answers it, so only the deployed server throws); `initializeAsset` (use `$asset.clear([id])` then `$asset.mint`), `loadUserState`, `printThis` and the CROSS helpers on `$global`; `getCollectionItem` on a missing item (1.x returned `{}`)
- Silent: room UI and every room subscription (`server.subscribeRoom*`, `onRoomMessage`, `onRoomUserJoin`/`Leave`) must wait for `rsConnected`, not `connected` — issued earlier they are dropped; `$sender.roomId` is the truthy `'__no_room__'` outside a room; item ids go in `addCollectionItem(cid, item, { id })`, `item.__id` is ignored, and the upsert replaces the whole item; `$global.updateCollectionItem` creates a missing item when deployed (`$room.updateCollectionItem` and the local test runner throw); global collection writes are buffered ~2s and `countCollectionItems` lags them; a dropped or left room user has a 30s grace period; `destroyRoom` clears membership only; a lobby cannot read other rooms' custom state; `$sender.isSubscriber` no longer checks expiry

### Rules

- P0 (MANDATORY): Read `gameserver-sdk` before creating new server logic (`gameserver-sdk-v1` in a project that stays on 1.x). Never mix versions: `joinRoom`/`leaveRoom`/`rsConnected` from `useGameServer()` do not exist in 1.x, and 1.x room calls throw on 2.x
- P0 (MANDATORY): Do NOT write server code from assumptions or general knowledge — the Agent8 GameServer SDK has specific conventions (e.g., `$global`, `$room`, `$sender`, `$asset`, no `setInterval`/`setTimeout`, export rules) that MUST be followed exactly
- P0 (MANDATORY): When the user requests any online/multiplayer game feature, treat it as a server task and read the server skills before implementation
- P1 (RECOMMENDED): Read `gameserver-sdk-crossramp` only when CROSS/crossramp keywords are explicitly mentioned

<!-- Composed into AGENTS.md whenever this plugin is staged. Every line here costs prompt budget on every message — keep only what a later refactor cannot recover. -->

## Localization-Ready Text

CRITICAL:
Player-visible text is data, not code. It lives in one locale file from the very first build, so that adding a language later means adding a file — not hunting string literals through canvas calls, template strings, and conditionals.

The file is `src/locales/<language-code>.json`, named for the language the game's own text is written in — `en.json` for an English game, `ko.json` for a Korean one. There is no `strings.json`. A single-language game reads it directly, exactly like `assets.json`:

```js
import Text from './locales/en.json'
<button>{Text.ui.start}</button>
```

### Rules

- P0 (MANDATORY): Every string a player can see comes from the locale file — UI labels, dialogue, button text, tooltips, win/lose messages, and text drawn to canvas or Phaser. No display-string literals in code
- P0 (MANDATORY): Never assemble a sentence with `+`. Put a placeholder in the locale value (`"score": "Score: {n}"`) and substitute where it is used. A sentence carrying a grammatical particle (Korean 을/를, 이/가) lives in the value as one whole sentence, never assembled from fragments
- P0 (MANDATORY): When renaming a locale key, grep for every reference BEFORE changing it and update them all in the same response — the same rule `assets.json` keys already follow
- P0 (MANDATORY): Read the `localization` skill BEFORE adding a second language, translating existing text, or adding a language switcher, and `localization-proofread` before checking or cleaning up the game's wording
- P1 (RECOMMENDED): Group keys by where they appear (`ui.*`, `dialogue.*`, `hud.*`), and reuse one key wherever the same text appears — shared keys are what keep one item from being called three different things on three screens

### Not localized — leave these as they are

`console.log` and other dev-only logs, `DebugPanel.define` labels (builder-facing; players never see them), code identifiers, and `assets.json` keys.

<!-- Composed into AGENTS.md whenever this plugin is active — which is only when the project depends on @react-three/fiber. Every line here costs prompt budget on every message. -->

## React Three Fiber Projects

3D is React Three Fiber (JSX under `<Canvas>`); the template's AGENTS.md and PROJECT/Structure.md take precedence. basic-3d-* templates: kinematic player `src/game/player.ts` (flightview `flight.ts`), mutable frame state `state.ts` (no React state); rapier only for dynamic bodies in lazy `src/physics/`.

### Rules

- P0 (MANDATORY): Read `r3f-rapier-essentials` before adding physics, colliders or sensors — the collider-group and body-type choices are where an R3F scene goes wrong, and the skill names the ones that matter
- P0 (MANDATORY): Never put a component that renders HTML inside `<Canvas>`. UI lives outside it in `src/components/ui/`, 3D inside it in `src/components/r3f/`
- P1 (RECOMMENDED): Reach for the matching `r3f-*` skill before writing the code yourself — `r3f-projectile-systems` for anything fired, `r3f-character-sync` for multiplayer characters, `r3f-tree` for vegetation, `r3f-input-system` for unified mobile and desktop input
- P1 (RECOMMENDED): Before building terrain, a maze / 미로 / labyrinth / dungeon / 던전 / arena / 아레나, water, grass, weather, prop placement, NPC movement or trigger zones, read `r3f-terrain`, `r3f-stage-maze`, `r3f-water`, `r3f-grass`, `r3f-weather`, `r3f-model-placer`, `r3f-navigator` or `r3f-trigger` — paste-in project code, no extra package
- P1 (RECOMMENDED): Don't leave ground, walls, cover or platforms flat-colored when a texture exists; prefer resource-context models for enemies, NPCs, props and trees over primitives; a user-chosen style wins
- P1 (RECOMMENDED): When environment assets load lazily (textures, ez-tree), connect their ready signal (`envReady` in the r3f-* recipes) to the title / loading gate so the play screen never shows placeholders
- P1 (RECOMMENDED): Never replace the player character (`Character.tsx`, verse8 base-model) with a capsule or another model unless the user asks
- P1 (RECOMMENDED): Leave three's shared `DefaultLoadingManager` alone — no `.abort()` (the character GLB's embedded textures load through it after the file arrives: aborted → white character, "GLTFLoader: Couldn't load texture blob:") and no `onLoad`/`onProgress`/`onStart`/`onError` overrides (they replace drei `useProgress`, so `envReady` and the loading gate never see the end); for "stop waiting", end your `envTask` instead
<!-- verse8-mcp:end -->
