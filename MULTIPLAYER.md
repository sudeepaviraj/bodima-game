# Shared world

## Docker

Run `docker compose up --build -d` and open
`http://127.0.0.1:4173/`. Stop the container with `docker compose down`.
The Compose port is bound to localhost. For Wi-Fi or public hosting, configure
an appropriate host binding and an HTTPS reverse proxy. Voice and secure
browser features require HTTPS outside localhost.

The default container keeps the world in memory, so restarting it resets
progress. To persist progress, provide a Redis server and set `REDIS_URL`
in the container environment. Store credentials outside the repository.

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

## Driving and work

Press **I** and open **Work & vehicles** to locate a free three-wheeler, find an available
bike, track a shop, find Valley Motors, or start a paid route. Anyone can ride an available bike. Buying a car at Valley Motors saves its key to your
character. Its position and seats are shared with other players in the world.

| Key | Action |
| --- | --- |
| E | Ride, park, interact, or deliver a parcel to the named customer |
| Q | Choose a fare while stopped in a three-wheeler at a T marker |
| Space | Brake and hold still for 2.5 seconds at a roadside check |
| L / H | Toggle headlights or sound the horn while driving |
| J | Track the nearest available bike on foot |
| M | Track a location or travel back to the boarding |
| I | Change outfit inside the boarding or service a vehicle at a fuel station |
| V / B | Toggle game sound or Sinhala dialogue |

A fare uses up to three free rear seats. Stop within eight metres of the marked
destination to collect. Parking ends the fare without payment. The first
checkpoint offense earns one warning per character. After that, ignoring a
stop starts a pursuit and carrying weed through a search leads to custody.

## Hidden storeroom and weapon skins

Behind the temple shrine hall near the boarding house is a storeroom kept by
Loku Hamuduruwo. One of the two carved panels inside the hall is loose: face it
and press `E`. The pistol, rifle, ammunition (up to 120 rounds) and all eight
skins are free. Skins you take stay in your backpack (`I`), are saved with your
character, and are visible to other players. The storeroom is not on the map.
`armoury.js` holds the weapon models, skins and room; skin names are in
`rules.js` and must stay in the same order.

## Graphics

The default High mode uses WebGL 2 for physically based surfaces, sun and
moon shadows, a cloudy sky, reflections and individual leaves and grass. Photographed
textures load in the background (about 9 MB, cached for a week) and are listed
in `TEXTURES.md`; generated textures show until they are ready. Vehicles
are drawn from 3D models (`vehicles.bin`, about 4 MB with textures), and so are
houses, the school, flats, hotels and the city (`buildings.bin`, about 3 MB). Their
licence requires credit, so keep `CREDITS.md` and the in-game credits page.
`surfaces.js` decides what each part is made of and `realism.js` holds the
materials, sky and plants. Performance mode keeps the simpler flat style.
`faces.js` holds the face shape shared by everyone. `residents.js` gives each
housemate their own measurements, hair, beard and glasses. Press `K` to switch to Performance mode if
the frame rate drops. If the original baked lighting file is unavailable, the
game estimates interior lighting from the room geometry and lamps.

## Testing

Run all checks, including traffic and lighting, from the project folder with `node --test`. The valley test
uses the game geometry and traffic simulator with canvas text drawing stubbed.

For a private, temporary game, run `node playtest.cjs` and open
[the local playtest](http://127.0.0.1:4188/). Join a character in a fresh
world and select **Run scenarios**. The scenarios move the player and change
the test wallet. The private server injects these controls into its own page
only. Restart it between runs to reset the test world.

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
