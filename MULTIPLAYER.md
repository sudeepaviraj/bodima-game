# Shared world

## Docker

Run `docker compose up --build -d` and open
`http://127.0.0.1:4173/`. Stop the container with `docker compose down`.
The Compose port is bound to localhost. For Wi-Fi or public hosting, configure
an appropriate host binding and an HTTPS reverse proxy. Voice and secure
browser features require HTTPS outside localhost.

The world is saved in a Docker volume, so progress survives restarts and rebuilds.
Store credentials in `.env`, outside the repository.

Start one game server with `npm install` followed by `node demo-server.cjs`.
Open `http://127.0.0.1:4173/` on the server's computer. The default bind address
is localhost. For other devices, configure `HOST` and `PORT`, and put the server
behind an HTTPS reverse proxy. Browsers require a secure context for multiplayer
features such as voice and secure random identifiers.

The server saves the world to `data/world.json` a moment after each change and loads
it when it starts. Set `WORLD_FILE` to choose another place, or `WORLD_FILE=off` to
keep it in memory only. With Docker the file lives in the `world` volume, so it
survives `docker compose up --build`; `docker compose down -v` deletes it. To use
Redis instead, set `REDIS_URL`, for example:

```
REDIS_URL=redis://your-redis-host:6379 node demo-server.cjs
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

## Live connection

Players keep one WebSocket open at `/api/live` and are sent only what changed:
other players about 20 times a second, cars and people nearby 5 to 10 times, and
the rest of the map about once a second. `live.cjs` is the server side, `live.js`
the browser side, and `motion.js` plays movement back evenly, a moment late. The
players panel (`R`) shows **(live)** next to the delay when it is in use.

If a network or proxy blocks it, the game uses plain requests to `/api/room` and
keeps trying in the background. Nginx blocks it until you add this:

```
location /api/live {
  proxy_pass http://127.0.0.1:4173;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_read_timeout 60s;
}
```

Caddy and Cloudflare pass it through without extra settings.

## Relay (Cloudflare TURN)

Players connect straight to each other when they can. Networks that block this
use the relay instead, and the server is the last resort. To turn the relay on,
copy `.env.example` to `.env`, fill in the two values from Cloudflare (Realtime,
then TURN Server, then your app) and start the game again:

```
TURN_APP_ID=...
TURN_API_TOKEN=...
```

```
docker compose up --build -d
docker compose logs game
```

The log says `Relay ready: Cloudflare TURN`, or explains what is wrong. The API
token stays on the server (`turn.cjs`): players who have joined receive a sign-in
that expires within 12 hours. Never put the token in a file that Git tracks; `.env`
is ignored by Git and left out of the image. The players panel (`R`) shows how many
friends are direct, via relay and via server.

Everyone on a vehicle is drawn in its seat on every screen, whatever their own
connection is doing, and a pillion rider's view is played back about half a second
late so that it stays steady.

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

## Supercars

**Valley Supercars** is the showroom across the road from Valley Motors, a short
walk from the boarding house and marked **S** on the map. Walk up to a car and
press **E** to see its price, try skins on it and buy it, or talk to Nuwan at the
back. Seven cars cost Rs 450,000 to Rs 1,500,000 and reach 137 to 198 km/h.

Every skin is free with the car. Change it later from **I**, **Work & vehicles**,
then the car. The server keeps the skin with the car, so everyone sees it, and
only accepts a change from an owner while nobody else is driving. As with the
other cars, there is one of each in the world: friends who also buy one share it,
and it takes the skin of whoever drives it.

The prices, speeds and skins are listed in `rules.js`. `supercars.js` builds the
showroom, and `paintwork()` in `realism.js` draws the skins. High graphics loads
`supercars.bin` (about 3 MB with textures); Performance mode uses simple shapes.

## Shared safe and workshop

Everyone who logs in to the same bodima shares one safe, one stock and one workshop.
There is nothing to join. Press **I**, then **Shared safe and workshop**. First save
Rs 10,000 in the safe, then rent the workshop behind the house by Valley Motors (**W**
on the map). Inside, use the safe for money and the rack for up to 60 packs. Rent is
Rs 1,500 a game day (22 minutes), taken from the safe only while someone is playing.
After three unpaid days the door locks until the rent is paid at the door.

Worlds saved with several crews are joined into one when the server starts: money,
stock, recipes and plants are added up, and extra workshops are refunded.

### Growing

Buy seeds and extra pots at the work bench (paid from the shared safe), plant them in
the pots, fill the watering can at the barrel, and water. Anyone can do
any part of it. A full pot stays wet for 4 minutes; a dry plant stops growing but
never dies, and plants keep growing while everyone is away.

| Plant | Seed | Watered growth | Harvest |
|---|---|---|---|
| Moon Mint | Rs 120 | 6 min | 3 to 4 |
| Sun Drop | Rs 220 | 9 min | 3 to 4 |
| Orchid | Rs 340 | 14 min | 3 to 4 |

The fourth is for plants that were never dry for more than a minute in all.
Harvests go on the shelves, loose. The workshop starts with 3 pots and can have 6 (Rs 2,500
each). The plants, pots, lights and watering can were modelled for this game.

### Mixing and packing

Loose goods can be packed as they are or mixed first. In the white cabinet, choose a
plant and an ingredient; one ingredient goes with every two plants, up to eight at a
time, paid from the shared safe. Mixing takes 90 seconds, and every stir (**E**) saves
12, so two people finish sooner. Nine recipes are there to be found.

| | Cinnamon (Rs 40) | Kithul honey (Rs 70) | Lagoon salt (Rs 55) |
|---|---|---|---|
| Moon Mint | Night Cinnamon +90 | Moon Honey +60 | Silver Tide +140 |
| Sun Drop | Ember Drop +70 | Golden Kithul +160 | Sea Sun +110 |
| Orchid | Spiced Orchid +120 | Velvet Orchid +210 | Pearl Orchid +170 |

The number is what buyers pay on top of the plain pack. Pack at the work bench, using
one pouch (20 for Rs 300) for each pack. Packs go on the rack: take them from there
and sell them to the bay contacts. Everything here is invented for the game.

### Phone orders

Press **O** (or tap the phone) to see orders. Customers ring every minute or two while
somebody is playing: each order names a product, a number of packs, a place, a time
and a price. Accept it and the place is marked **C** on everyone's map. Be there while
the customer waits, with the packs in your bag, and press **E**. Anyone can deliver;
whoever does is paid. An order pays at least 20% more than the street, and more again
for far places and for customers who trust you.

| Customer | How | Orders | Price |
|---|---|---|---|
| New | From the start, or as a friend | 1 to 2 packs | +20% |
| Regular | 3 points | up to 4 packs | +30% |
| Best customer | 8 points | up to 6 packs | +40% |

Coming in the first half of their time earns 2 points, later earns 1, and never coming
loses 2. Declining costs nothing. Each time somebody reaches a new level they bring a
friend, from 4 customers up to 12. They ask for mixes only when the workshop has some.
Orders pause while nobody is playing, and the phone can be switched off.

`orders.cjs` decides orders on the server and `customers.js` puts the people in place.

### Helpers

Once the workshop is rented, hire people from the phone (**O**, then **Helpers**) or
the shared safe menu. The fee is paid once from the shared safe.

| Helper | Work | Fee | Share | Needs |
|---|---|---|---|---|
| Siripala | Waters, harvests and replants | Rs 3,000 | 15% of the street price, from the safe | |
| Kumari | Packs loose goods, buys pouches | Rs 2,500 | 8% of the street price, from the safe | |
| Chooty | Sells on Main Road | Rs 4,000 | Keeps 25% | 3 orders delivered |
| Rosa | Sells at Lantern Market, 10% dearer | Rs 9,000 | Keeps 25% | 10 orders |
| Banda | Sells in Palm City, 40% dearer | Rs 18,000 | Keeps 30% | 25 orders |

Dealers sell packs straight from the rack, one or two about every minute, and leave
some of each product for phone orders (4, or as you choose). Siripala can grow any
plant or none; Kumari can leave plain goods for mixing. Helpers never spend the next
rent, stop while rent is owed, and work only while somebody is playing.

`helpers.cjs` runs the work on the server; `helpers.js` shows it in the world.

### Police heat

The bodima shares one heat, from 0 to 100, shown beside your health and on the phone.
Street sales raise it most, phone orders less, dealers a little. It falls by 6 a
minute, or 12 once nothing has been sold for two minutes.

| Heat | | What happens |
|---|---|---|
| 0 | Calm | Police only react to a sale close by |
| 25 | Noticed | Patrols see sales from further away |
| 50 | Watched | Dealers may be arrested; plain-clothes police now and then |
| 75 | Hot | Both happen more often |
| 85 | | Police set out to search the workshop |

A search is announced 100 seconds ahead. They take half of the packs on the rack and
half of the loose goods, so carry out what you can; anybody inside is chased. Bring
the heat under 60 before they arrive and they turn back. If they find nothing, the
heat drops to 15. The lawyer lowers it by 30 for Rs 2,500, once every 5 minutes. An
arrested dealer is back after 5 minutes, or at once for Rs 2,000 bail. Being arrested
yourself lowers the heat by 15. Nothing is searched while everyone is away.

`heat.cjs` holds these rules; `town.js` draws the police at the door.

### Growth and the story

Seela Nanda owes the Harbour Mudalali Rs 200,000 in clean money, and the boarding
house goes with it. The phone (**O**) shows the current chapter; there are ten, from
the letter to the papers. Everything here is shared.

| | Price | What it does |
|---|---|---|
| Laundry, Main Road (**L**) | Rs 20,000 cash | 3 machines, up to 6 for Rs 4,000 each. Rs 5,000 a load, 3 minutes, 10% is lost |
| Sirima, laundry keeper | Rs 6,000 cash | Fills the machines for 5%, and leaves Rs 10,000 in the safe |
| Van, parked by the workshop | Rs 20,000 clean | Anybody drives it; carries 60 packs |
| Warehouse, Palm City (**H**) | Rs 45,000 clean | Holds 300 packs, never searched, supplies the corners |
| Five street corners | Rs 10,000 to 40,000 clean | Sell for 50% to 100% more; the seller keeps 30% |

Load the van at the storage rack with the van parked by the door, and unload it at the
warehouse. To take a corner, stand there with the clean money and at least 10 packs in
the warehouse, which are given away. Every 7 to 10 minutes the Mudalali's men turn up
at one of yours: be there within 4 minutes and send them away, or win it back later for
half the price. After the debt is paid they stay away, and the game goes on.

`empire.cjs` holds the rules; `empire.js` builds the places and the van.

`crews.cjs` holds the rules on the server, `premises.js` builds the yard and the
workshop, and prices and names are in `rules.js`.

## Towing

A vehicle left on or beside a road is towed once nobody has been within 28 m for two
minutes. It goes to the police yard in Palm City (**Y** on the map). Pay the fine
there (bike Rs 800, three-wheeler 1,500, car 5,000, supercar 15,000), or pay double
from **I**, **Work & vehicles** to have it delivered to its stand. Shared bikes and
three-wheelers also return by themselves after six minutes. Vehicles parked off the
road or at their stand are never towed.

## Traffic and people

`journeys.js` turns the roads into a network of junctions. Each car picks a
destination, takes the roads there, gives way at junctions, keeps its distance and
then picks another. Three-wheelers also use the narrow lanes. People walk the
pavements between shops, stops and plazas within a few minutes of their home, look
before crossing, and cars stop for them. Police patrols drive long rounds.

One player's computer (the traffic leader) decides the trips and the server passes
the positions on, so everyone sees the same cars and people. If that player
leaves, another carries on from the same places.

## Day and night

Daylight lasts 18 real minutes and night 4. A new world starts at 8:00 AM. Change
`time` in `rules.js` to adjust this; every player must reload to stay in step.

## Admin debugging

The admin password is always `PROJECTMIA`, in capitals. It is set in
`admin-auth.cjs`; an `ADMIN_PASSWORD` environment variable is no longer used.
Anyone who can read this project can read it. Once signed in to the game,
open the browser developer console and run:

```js
openAdminMenu()
```

Enter the password in the menu, choose an online player, and use the buttons.
The server checks every command and the session expires after 15 minutes. This
is one shared admin password, not a full account or role system. Admin works on the
server's own computer, in Docker, on a home network and on any `https://` address,
with nothing to set up. Only plain `http://` over the internet is refused, because
it would send the password in the clear.
Admin actions that affect a player's local inventory or
movement still rely on that player's client; this prototype is not cheat-proof.

The server and static files must be restarted/redeployed to use new server code.
With `WORLD_FILE=off` the world is lost when restarted. The current Redis endpoint must be
reachable before a Redis-backed restart can be verified.
