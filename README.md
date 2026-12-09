# Dungeon Battle v2

A digital tabletop adventure for 2–4 players, inspired by the original printed Dungeon Battle rules. Rebuilt with React, TypeScript, Vite, Tailwind CSS, Lucide and PartyServer on Cloudflare Workers / SQLite Durable Objects.

## Run locally

Requires Node.js 22 or newer. The original PartyKit deployment has been replaced; no legacy hosted PartyKit credentials or hostnames are used.

```sh
npm install
npm run build
```

For offline games, run `npm run dev` and open the printed Vite URL (usually http://localhost:5173).

For live multiplayer, keep two terminals open:

```sh
npm run dev:server
```

```sh
npm run dev
```

The Vite dev proxy routes WebSocket traffic to the local Worker on port 1999. Test online with two separate browser profiles or an incognito window, not two tabs sharing the same session token. Create a room in one profile, copy the link, join in the other, mark ready and start.

## Verify

```sh
npm run typecheck
npm test
npm run build
```

Run browser smoke tests with `npx playwright install chromium` and `npm run test:e2e` (build first). They exercise two isolated browser sessions, a real local Worker and WebSocket, refresh recovery, offline save/resume and a 390px mobile viewport.

The unit tests cover treasure outcomes, starting rolls, combat, shields, escape, equipment, freeze, magic, movement, invalid actions, bots and rematches. The CI workflow runs these checks on pull requests to master and pushes to master. package-lock.json is committed so CI and Cloudflare builds install the same dependency versions.

## Deploy

Live: https://dungeon-battle.dannyguerrero2.workers.dev

Production runs on Cloudflare Workers (free plan): static assets from `dist/`, `/parties/*` WebSockets routed to the `DungeonRoom` SQLite-backed Durable Object through PartyServer. Pushes to `master` deploy automatically through Cloudflare Workers Builds (Git integration) using:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Root directory: `/`

Manual deploy, if ever needed:

```sh
npx wrangler login
npm run deploy
```

No API tokens or credentials are stored in this repository. GitHub Pages and the old PartyKit service are no longer used.

## Architecture

- src/game/board.ts — original repository's existing digital board and starting positions
- src/game/items.ts — exact 6×6 treasure table transcribed from supplied rulebook
- src/game/engine.ts — shared authoritative rules, immutable action transitions, pathfinding and basic AI
- src/worker.ts — PartyServer, room routing, durable state, private browser-session tokens, acknowledgements and bot alarms
- src/client/main.tsx — React game, lobby, local and online transport, accessible rules, inventory and event feedback
- src/client/style.css — responsive fantasy interface, reduced-motion-aware animations and typography
- tests/engine.test.ts — deterministic unit tests

## Rule interpretations and limitations

The two supplied pages do not contain the printed board (pages 176–177). The existing 16×16 board is retained. The engine uses orthogonal paths and allows staying put. Starting chests are reserved until their owner first opens them. Healing adds uncapped life points. In a tie, the defender attacks first; a player defeated by that attack cannot retaliate. Escape uses the rolled shortest-path distance or furthest free reachable tile if that distance is impossible. Magic targets one unobstructed ray, damaging each living opponent along it. A repeated freeze refreshes the three-turn duration rather than stacking indefinitely. These digital interpretations are documented rather than presented as verbatim original rules.

Classic mode is the implemented ruleset; additional maps and an Enhanced house-rules mode are future extensions. Hero choices are cosmetic. AI is basic heuristic play, not a strategic opponent. Local saves use browser storage; clearing it removes saves and online rejoin tokens. The UI has an inline rules guide and treasure chart, not a fully scripted interactive tutorial.

## Multiplayer recovery

A browser reuses its private session token after refresh; PartySocket automatically reconnects after interruptions. Room state is saved in Durable Object storage after changes. A disconnected player stays in the game; the host can remove them if needed, and host ownership transfers to an online human if the host disconnects. Actions are validated on the server and acknowledged with request IDs; stale actions are rejected. A disconnected player does not automatically lose a match.

## Manual acceptance checklist

1. Create a room, join from another browser profile, verify lobby presence and ready state.
2. Play a 2–4 player match, including start-point collisions, chest rolls and equipment.
3. Refresh the active player and defender during movement and combat; verify the same player reconnects.
4. Disconnect the host; verify another human can remove disconnected players or start a rematch.
5. Verify touch layout on a 360px mobile viewport, landscape, and desktop.
6. Check dice, movement, damage, healing, treasure, sound and reduced-motion settings.
7. Verify offline play, reload/resume, AI turns, and rematch.
8. Verify deployment on your Cloudflare account before sharing publicly.
