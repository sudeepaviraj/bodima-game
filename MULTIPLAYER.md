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
node --test shared-world.test.cjs world-persistence.test.cjs
```

## Admin debugging

Admin access is disabled unless the server is started with an `ADMIN_PASSWORD`
of at least 12 characters. Set it in the server environment or secret manager;
do not put it in a source file or send it to players. Once signed in to the game,
open the browser developer console and run:

```js
openAdminMenu()
```

Enter the password in the menu, choose an online player, and use the buttons.
The server checks every command and the session expires after 15 minutes. This
is one shared admin password, not a full account or role system. Remote admin
requests require HTTPS. When an HTTPS reverse proxy connects to the Node server
over loopback, set `ADMIN_TRUST_PROXY=1` and ensure that only the trusted proxy can
reach the Node server. Admin actions that affect a player's local inventory or
movement still rely on that player's client; this prototype is not cheat-proof.

The server and static files must be restarted/redeployed to use new server code.
An in-memory world is lost when restarted. The current Redis endpoint must be
reachable before a Redis-backed restart can be verified.
