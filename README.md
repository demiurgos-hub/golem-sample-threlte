# Golem Dispatch / 02 — Sky Foundry

**Sky Foundry** is a multiplayer sample game for [Golem Engine](https://github.com/demiurgos-hub/golem-engine). A Go server simulates a freight lift, a loose parcel and a maintenance bot. The browser client uses Svelte 5, Threlte 8 and Three.js to render the same station for every player.

![A courier, the maintenance bot and parcel D-07 riding the lift above the clouds](docs/showcase.png)

**Can you switch views in the middle of a lift ride?** Press **E** to go up, then **I** and **Deck plan**. Watch the height change on the map. Switch back to **3D view** and check your courier ID. One Golem connection keeps the simulation updates flowing while Svelte replaces the entire 3D scene.

[Run locally](#run-locally) · [Try two windows](#two-windows-one-station) · [Meet the bot](#meet-the-maintenance-bot) · [Trace the code](#follow-one-press-of-e) · [Golem docs](https://golemengine.dev/docs/)

## Run locally

You'll need **Go 1.27.1 or later**, **Node.js 24** with npm, a keyboard and a desktop browser with WebGL 2. This repository includes the generated client and server code, station layout and artwork. It uses published Golem packages.

```sh
git clone https://github.com/demiurgos-hub/golem-sample-threlte.git
cd golem-sample-threlte
npm ci
npm run demo
```

Open [http://127.0.0.1:8112](http://127.0.0.1:8112/). The demo command builds the client and starts the Go server. Press **Ctrl+C** to stop it. Each launch starts a fresh station.

If you're inside a parent Go workspace, set `$env:GOWORK = 'off'` in PowerShell or `export GOWORK=off` in a POSIX shell before running the commands.

## A 30-second delivery

1. **Ride up.** You start beside the yellow case, D-07. Press **E** and release the controls. The car rises 2.5 metres in four seconds. The counterweight moves in the opposite direction.
2. **Send D-07 down the chute.** At the top, press **Space** from your starting spot. Watch the case tip, roll and settle against the padded stop. Open **Inside Golem** with **I** to see the chute sensor change to **Occupied**.
3. **Try a different push.** Press **R** near a switch to return the case to the stationary car. Keep the four ivory cradle marks clear. Walk right with **D** to push the case toward the lip, then press **Space** while the nudge prompt is visible.
4. **Return to the lower deck.** Step back onto the car and press **E**, or walk down the railed catwalk behind the lift. The green landing switches call the car if it's away and send it to the opposite stop if it's docked.

| Key | Action |
| --- | --- |
| WASD or arrows | Walk relative to the camera. |
| E | Call or send the lift at a nearby switch. |
| Space | Nudge D-07 toward the chute at the upper stop. |
| R | Recall D-07 at a switch. |
| F | Return your courier to a clear starting position. Falls also trigger recovery. |
| I | Toggle **Inside Golem** and access **Deck plan** or **3D view**. |
| H | Hide or restore the HUD. Connection errors stay visible. |

## Two windows, one station

Open the same URL in two browser windows. Your courier wears a coral scarf. Other couriers wear sea green. Press **I** in both windows and compare the local courier IDs.

1. In the first window, press **E**. Follow the request from **Pending** to the server's decision, then watch the replicated lift phase and height.
2. In the second window, switch to **Deck plan** during the ride. Return to **3D view**. Your ID and transport stay the same. Both windows agree on the trip number, final height and D-07's position and rotation.
3. At the top, press **Space** in the first window. Both players get one arrival notice when the case enters the catch. Open a third window now. It shows the occupied sensor immediately without replaying the arrival notice.

The last step illustrates the difference between a replicated field and a one-time event. [Lift.occupied](schemas/entities/Lift.yaml) describes the catch right now. [Arrival](schemas/events/Arrival.yaml) tells connected players when the case enters it.

## Meet the maintenance bot

On a fresh server, leave the car at the bottom for about seven seconds. The teal bot waves, inspects the cable drums and rolls aboard. **Press E while it waits** to give it a ride to the upper lamp. If the car is away, the boarding lane is blocked or four seconds pass without a departure, it takes the catwalk. It checks the wind rotor on the way back. Only players operate the lift.

Press **I** to see the bot's activity, destination and route. **Deck plan** draws its remaining path in mint dashes. Walk into its path to see it stop, wave and plan around you.

The [server patrol](internal/station/bot.go) gives Golem's `NavAgent` a destination. The [navigation backend](internal/station/navigation.go) searches the station's walking lanes on a 15 cm grid. It accounts for the docked car, switches, drums, players and cargo. Box3D resolves the incline and moving platform. Collision filters keep the bot from pushing players or D-07. The [bot schema](schemas/entities/MaintenanceBot.yaml) shares its pose, task and remaining waypoints with each client.

## Follow one press of E

| Step | Where to look |
| --- | --- |
| Read input | [Foundry.svelte](web/src/Foundry.svelte) finds the local [courier](schemas/entities/Courier.yaml) using the owner-only `mine` flag. [controls.ts](web/src/controls.ts) selects a nearby switch. The [generated client](web/src/protocol/client.js) sends [RequestLift](schemas/commands/RequestLift.yaml) with the courier ID, switch and request number. |
| Validate the request | The [generated router](internal/generated/golem_helpers.go) checks ownership. In [commands.go](internal/station/commands.go), `action` and `requestLift` check the request number, cooldown, distance, elevation and lift state. The sender receives a private [Decision](schemas/events/Decision.yaml). |
| Move the platform | In [physics.go](internal/station/physics.go), `drive` sets the kinematic lift's vertical velocity. Golem advances Box3D at 20 Hz with four substeps per tick. The courier's `DrivenCharacter` capsule and the parcel's 3 kg `FreeDynamic` body ride through physical contact. |
| Render the result | [Scene.svelte](web/src/scene/Scene.svelte) uses the [generated Threlte adapter](web/src/threlte/GolemThrelte.ts) to mount the [lift](web/src/scene/Lift.svelte), [couriers](web/src/scene/Courier.svelte), [parcel](web/src/scene/Parcel.svelte) and [bot](web/src/scene/MaintenanceBot.svelte). Each view interpolates its own server pose over 50 ms. The [parcel](schemas/entities/Parcel.yaml) also synchronizes its rotation quaternion. |

[App.svelte](web/src/App.svelte) keeps one `GolemProvider` above the HUD and both views. The [deck plan](web/src/Plan.svelte) reads the same entity stores as the HUD. Changing views tears down the canvas, entity tasks and [mounted models](web/src/scene/mount.ts). Each canvas owns one [shared library](web/src/scene/kit.ts) of materials, textures and geometries.

### Try a slower ride

Change `travelSeconds` in [physics.go](internal/station/physics.go) from `4.0` to `5.0`, then restart with `npm run demo`. The two stops stay fixed and the ride takes one second longer. Restore the original duration before running the timing tests.

## Build and verify

After `npm ci`, run the same checks as [CI](.github/workflows/check.yml).

```sh
go mod download
go mod verify
go tool golem-bake --check
go build ./cmd/server
npm run check
npm test
npm run build
```

`npm test` runs the [server physics tests](internal/station/station_test.go), [bot patrol tests](internal/station/bot_test.go) and [control tests](tests/controls.test.ts). The Go tests use real server ticks and run sequentially because the pinned physics backend shares process state.

### Regenerate the bindings

After editing [schemas](schemas/) or [golem.yaml](golem.yaml), run `go tool golem-bake` from the repository root. Commit the generated [Go code](internal/generated/), [JavaScript protocol](web/src/protocol/) and [Threlte adapter](web/src/threlte/) together. The baker uses the root TypeScript installation.

### Test in Chromium

```sh
npx playwright install chromium --only-shell
npm run test:browser
```

Install Chromium once per Playwright version. On a minimal Linux runner, add `--with-deps` to the install command. The [browser test](tests/foundry.spec.ts) starts an isolated server on a temporary loopback port and checks two clients, WebSocket fallback, view changes, late join and reconnect. Screenshots go to `test-results/`.

To refresh the image above, start a fresh demo and run `npm run capture` in a second terminal. The [capture script](tests/capture.mjs) waits for the bot to board, starts the ride and saves a 1920 × 1080 frame to `docs/showcase.png`. Set `FOUNDRY_URL` to use a different local origin.

## Hosting and limits

[main.go](cmd/server/main.go) uses `host.LocalDevelopment` and the generated `Runtime.Host`. It seeds the station in `AfterRestore`, serves `web/dist` and publishes `/api/realtime-config` on the same origin. Each connection attempt fetches a fresh plan. Golem supports WebTransport over UDP and WebSocket fallback at `/api/ws` over TCP.

- The development certificate is loopback-only. To change the port, set `GOLEM_ADDR` and `GOLEM_HTTP_ADDR` to the same unused address, such as `127.0.0.1:8212`.
- Leave `GOLEM_SNAPSHOT_DIR` unset. The station keeps all gameplay state in memory. Restarting clears it.
- Desktop Chromium is the tested browser. Software WebGL can be slow. Transport availability depends on the browser and network.
- The catch uses discrete sensor contacts. Continuous rotational sweeps can exceed the pinned backend's motion interval budget during an off-centre delivery. Increasing speed or reducing the tick rate can cause missed contacts.

## Art and dependencies

The [couriers and D-07](web/src/scene/models.ts), [maintenance bot](web/src/scene/bot.ts), [wind machinery and decks](web/src/scene/station.ts), [skyline and airship](web/src/scene/sky.ts) are built in code. The server and client share [one station layout in metres](internal/station/layout.json). The Dispatch mark lives in [controls.ts](web/src/controls.ts).

[go.mod](go.mod) pins Golem Engine and its baker at v0.4.1, both physics modules at v0.1.1 and [box3d-go](https://github.com/demiurgos-hub/box3d-go) at v0.1.0. The [npm lockfile](package-lock.json) pins the matching browser packages. Barlow Condensed and IBM Plex Mono come from Fontsource under SIL OFL 1.1. The web build includes [third-party license texts](web/public/licenses/).

Sky Foundry is the second station in Golem Dispatch. Explore [Sluice Vault, the Phaser sample](https://github.com/demiurgos-hub/golem-sample-phaser), for a 2D example of Golem's interest management.
