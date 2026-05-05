# Dungeon Battle - Multiplayer PartyKit Game

This is a real-time multiplayer HTML game using PartyKit.

The important idea:

- `src/server.ts` is the PartyKit room server. It owns the real game state.
- `public/index.html` is the browser client. It sends player actions over WebSocket and re-renders when the server broadcasts state.
- Each room code maps to a separate PartyKit room, so different friend groups can play separate games at the same time.

PartyKit runs your room server on Cloudflare's edge infrastructure when deployed. Locally, `partykit dev` emulates that same room/WebSocket setup on your machine.

## Local Setup

Install dependencies:

```bash
npm install
```

Start the local PartyKit server and static client:

```bash
npm run dev
```

Open:

```text
http://localhost:1999
```

Use two browser tabs, enter two different player names, keep the same room code, then start the game.

## Deploy

Log in once:

```bash
npx partykit login
```

Deploy:

```bash
npm run deploy
```

The deploy script publishes both pieces:

- the PartyKit server from `src/server.ts`
- the static HTML client from `public/`

PartyKit will give you a URL like:

```text
https://dungeon-battle.YOUR-USERNAME.partykit.dev
```

Open that URL and share it with friends.

## After You Change The Game

When you edit the UI, rules, server code, CSS, or anything else, use this loop:

```bash
npm run dev
```

Test locally at:

```text
http://localhost:1999
```

When it looks good, deploy the updated version online:

```bash
npm run deploy
```

That updates PartyKit online with the current files in this folder.

What gets updated:

- Changes to `public/index.html` update the online UI.
- Changes to `src/server.ts` update the online multiplayer/game logic.
- Changes to `partykit.json` update PartyKit config.

After deploy finishes, refresh your deployed `https://dungeon-battle.YOUR-USERNAME.partykit.dev` page. If friends already have the game open, they should refresh too so they get the newest client code.

If you only changed local files and did not run `npm run deploy`, PartyKit online is still running the old version.

## How The Browser Connects

The client connects to PartyKit with the standard browser `WebSocket` API:

```js
new WebSocket("ws://localhost:1999/parties/main/room-code")
```

On deployment, the same code uses `wss://` and the deployed PartyKit host.

That is still PartyKit. PartyKit rooms speak normal WebSockets, so a tiny game like this does not need a client library or bundler.

## Useful Commands

```bash
npm run dev
npm run typecheck
npm run deploy
```

## Files

```text
public/index.html   Browser UI
src/server.ts       PartyKit multiplayer game server
partykit.json       PartyKit project config
package.json        Scripts and dependencies
```
