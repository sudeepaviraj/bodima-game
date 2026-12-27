# Shared world

Start one game server with `npm install` followed by `node demo-server.cjs`.
Open `http://127.0.0.1:4173/` on the server's computer. The default bind address
is localhost. For other devices, configure `HOST` and `PORT`, and put the server
behind an HTTPS reverse proxy. Browsers require a secure context for multiplayer
features such as voice and secure random identifiers.

The server keeps world state in memory by default. Set `REDIS_URL` in the server's
environment to enable snapshot recovery across restarts, for example:

```
REDIS_URL=redis://206.189.83.23:6379 node demo-server.cjs
```

Use `rediss://` for a TLS-enabled Redis server. Supply credentials through the
deployment environment or secret manager, not in this file. The optional
`WORLD_REDIS_KEY` selects the snapshot key; the default is
`boarding-after-hours:shared-world:v1`. On startup, an incompatible or invalid
snapshot causes startup to fail rather than being overwritten.

Redis stores snapshots; it does not coordinate multiple game-server processes.
Run one process for this world. Progress is associated with a browser-local ID
and a character, so clearing browser storage or changing devices creates a new
identity. There is no account authentication or durable gift transaction system.
Snapshots are written after changes with a short delay, so a sudden failure can
lose recent updates. The current traffic simulation is led by a connected client,
which can pause or temporarily lose authority during a connection interruption.

Run the server and persistence checks with:

```
node --test shared-world.test.cjs world-persistence.test.cjs grenades.test.cjs lighting.test.cjs
```

Grenades: press `Z` on desktop or use the Grenade touch button. Blasts knock
down nearby players and pedestrians using the existing revive/recovery rules.
The destructible buildings are village houses from the district plan; other
buildings and the boarding house are not destructible. A collapsed house remains
collapsed in the shared world and is included in Redis snapshots when enabled.

Graphics: the default High mode includes procedural ground detail and the
enhanced lighting pass on WebGL 2. Press `K` to switch to Performance mode if
the frame rate drops. If the original baked lighting file is unavailable, the
game estimates interior lighting from the room geometry and lamps.

## Admin debugging

Once you have joined the game, open the browser developer console and run:

```js
openAdminMenu()
```

Choose an online player and use the buttons. There is no password or admin
authorization: every connected player can invoke these commands, including on
other players. Use this only on a trusted development server. Actions affecting
a player's local inventory or movement still rely on that player's client.

The server and static files must be restarted/redeployed to use new server code.
An in-memory world is lost when restarted. The current Redis endpoint must be
reachable before a Redis-backed restart can be verified.
