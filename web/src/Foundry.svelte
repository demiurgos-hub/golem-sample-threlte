<script lang="ts">
  import { onMount } from 'svelte'
  import { Canvas } from '@threlte/core'
  import { PCFShadowMap, NoToneMapping } from 'three'
  import { useGolemEvent } from 'golem-threlte'
  import { useGolem } from './threlte/GolemThrelte'
  import { sendMove, sendNudge, sendRecall, sendRecover, sendRequestLift } from './protocol/client.js'
  import { keys, intent, nearby, liftVerb, mark } from './controls'
  import Scene from './scene/Scene.svelte'
  import Plan from './Plan.svelte'
  import layout from '../../internal/station/layout.json'

  const { client, connection, status, entityTypes, events } = useGolem()
  const couriers = entityTypes.Courier.all,
    bots = entityTypes.MaintenanceBot.all,
    lifts = entityTypes.Lift.all,
    parcels = entityTypes.Parcel.all
  let mine = $derived($couriers.find((c) => c.entity.mine))
  let bot = $derived($bots[0])
  let car = $derived($lifts[0]),
    cargo = $derived($parcels[0])
  let station = $derived(mine && car ? nearby(mine.entity, car.entity.posY) : '')
  let phase = $derived(car?.entity.phase)
  let moving = $derived(phase === 'Ascending' || phase === 'Descending')
  let canPush = $derived(
    phase === 'Upper' &&
      mine &&
      cargo &&
      cargo.entity.posX < 3.18 &&
      cargo.entity.posX >= -0.2 &&
      Math.abs(cargo.entity.posZ) < 0.76 &&
      cargo.entity.posY >= layout.rise &&
      Math.hypot(
        mine.entity.posX - cargo.entity.posX,
        mine.entity.posY - cargo.entity.posY,
        mine.entity.posZ - cargo.entity.posZ,
      ) <= 2.15,
  )
  let connected = $derived($status.type === 'connected')
  let plan = $state(false),
    inside = $state(false),
    hud = $state(true)
  let anchor = $state({ x: 50, y: 68 })
  let action = $state(''),
    decision = $state(''),
    serial = $state(0),
    trip = $state<number>()
  let toast = $state(''),
    arrivals = $state(0)
  let expiry: ReturnType<typeof setTimeout>
  function tell(message: string) {
    toast = message
    clearTimeout(expiry)
    expiry = setTimeout(() => (toast = ''), 2100)
  }
  useGolemEvent(events.Decision, (e) => {
    if (e.serial !== serial) return
    trip = e.trip
    decision = (e.accepted ? 'Accepted · ' : 'Rejected · ') + e.reason
    if (!e.accepted || e.reason.includes('reset') || e.reason.includes('recalled')) tell(e.reason)
  })
  useGolemEvent(events.Arrival, () => {
    arrivals++
    tell('D-07  /  Cargo secured')
  })

  const held = new Set<string>()
  function walk() {
    if (connected && mine) sendMove(client, mine.entity.entityId, ...intent(held))
  }
  function stop() {
    if (held.size) {
      held.clear()
      walk()
    }
  }
  function command(code: string) {
    if (!connected || !mine) return
    const id = mine.entity.entityId
    if (code === 'KeyE' || code === 'KeyR') {
      if (!station) {
        tell('Move closer to a lift switch')
        return
      }
      action = code === 'KeyE' ? 'RequestLift' : 'Recall'
      action += ' · ' + station
      if (code === 'KeyE') sendRequestLift(client, id, station, ++serial)
      else sendRecall(client, id, station, ++serial)
    } else if (code === 'Space') {
      action = 'Nudge'
      sendNudge(client, id, ++serial)
    } else if (code === 'KeyF') {
      stop()
      action = 'Recover'
      sendRecover(client, id, ++serial)
    } else return
    decision = 'Pending'
    trip = undefined
  }
  function down(e: KeyboardEvent) {
    if (
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      !['KeyI', 'KeyH', 'KeyE', 'KeyF', 'Space', 'KeyR', ...keys].includes(e.code)
    )
      return
    e.preventDefault()
    if (e.repeat) return
    if (e.code === 'KeyH') {
      hud = !hud
      return
    }
    if (e.code === 'KeyI') {
      inside = !inside
      hud = true
      return
    }
    if (keys.includes(e.code)) {
      if (!connected) return
      held.add(e.code)
      walk()
    } else command(e.code)
  }
  function up(e: KeyboardEvent) {
    if (held.delete(e.code)) walk()
  }
  onMount(() => {
    const timer = setInterval(() => {
      if (held.size) walk()
    }, 110)
    const off = status.subscribe((s) => {
      if (s.type !== 'connected') {
        held.clear()
        decision = ''
        action = ''
        trip = undefined
        arrivals = 0
        toast = ''
      }
    })
    return () => {
      stop()
      off()
      clearInterval(timer)
      clearTimeout(expiry)
    }
  })
  const fmt = (n: number) => n.toFixed(2)
</script>

<svelte:window
  onkeydown={down}
  onkeyup={up}
  onblur={stop}
  onpagehide={() => {
    stop()
    connection?.disconnect()
  }}
  onpageshow={(e) => {
    if (e.persisted) connection?.connect()
  }}
/>
<svelte:document
  onvisibilitychange={() => {
    if (document.hidden) stop()
  }}
/>
<main
  data-player={mine?.entity.entityId}
  data-players={$couriers.length}
  data-bot={bot?.entity.entityId}
  data-activity={bot?.entity.activity}
  data-destination={bot?.entity.destination}
  data-status={$status.type}
  data-arrivals={arrivals}
  data-phase={phase}
  data-height={car?.entity.posY}
  data-occupied={car?.entity.occupied}
  data-trips={car?.entity.trip}
  data-avatar={mine && [mine.entity.posX, mine.entity.posY, mine.entity.posZ].join(',')}
  data-pose={cargo &&
    [
      cargo.entity.posX,
      cargo.entity.posY,
      cargo.entity.posZ,
      cargo.entity.qX,
      cargo.entity.qY,
      cargo.entity.qZ,
      cargo.entity.qW,
    ].join(',')}
>
  {#if plan}
    <Plan />
  {:else}
    <Canvas shadows={PCFShadowMap} toneMapping={NoToneMapping} dpr={[1, 1.5]}>
      <Scene {station} bind:anchor />
    </Canvas>
  {/if}
  {#if hud}
    <header class="plate">
      <svg viewBox="0 0 9 9" aria-hidden="true">
        {#each mark as line, y}{#each [...line] as pixel, x}{#if pixel === '#'}<rect
                {x}
                {y}
                width="1"
                height="1"
                fill={x === 4 && y === 4 ? '#39CCAA' : 'currentColor'}
              />{/if}{/each}{/each}
      </svg>
      <div>
        <small>GOLEM DISPATCH <b>/</b> 02</small>
        <h1>Sky Foundry</h1>
      </div>
    </header>
    {#if connected && $status.type === 'connected'}
      <div class="status plate">
        <i></i>Connected
        <span>{$status.transport === 'webtransport' ? 'WebTransport' : 'WebSocket'}</span>
        <svg width="16" height="14" viewBox="0 0 16 14" fill="currentColor" aria-label="Couriers">
          <circle cx="6" cy="4" r="3" /><path
            d="M0 13v-2q0-3 6-3t6 3v2zm11-12a3 3 0 0 1 0 6 5 5 0 0 0 0-6m1 7q4 0 4 3v2h-3v-2z"
          />
        </svg>{$couriers.length}
      </div>
    {/if}
    {#if !plan && connected && car && (station || moving || canPush)}
      <div class="pointer" style:left={anchor.x + '%'} style:top={anchor.y + '%'}>
        {#if moving}
          <div class="travel plate">
            <strong>{phase === 'Ascending' ? '↑' : '↓'}</strong>
            {phase} <b>{fmt(car.entity.posY)} m</b>
            <div style:width={Math.max(0, (car.entity.posY / layout.rise) * 100) + '%'}></div>
          </div>
        {:else if canPush}
          <button class="verb" onclick={() => command('Space')}>
            <kbd>Space</kbd> Nudge D-07 <strong>→</strong>
          </button>
        {:else}
          <button class="verb" onclick={() => command('KeyE')}>
            <kbd>E</kbd>
            {liftVerb(station, phase)} <strong>{phase === 'Upper' ? '↓' : '↑'}</strong>
          </button>
        {/if}
      </div>
    {/if}
    {#if toast}<output class="plate">{toast}</output>{/if}
    {#if inside}
      <aside class="plate">
        <h2>Inside Golem <button aria-label="Close" onclick={() => (inside = false)}>×</button></h2>
        <div class="row">Local courier <b>#{mine?.entity.entityId ?? '—'}</b></div>
        <small>INPUT</small>
        <div>{action ? '#' + serial + ' ' + action : 'E · RequestLift'}</div>
        <small>SERVER DECISION</small>
        <div>{decision || 'Awaiting input'}</div>
        <small>REPLICATED STATE</small>
        {#if car}
          <div class="row">Lift · trip {car.entity.trip} <b>{phase} {fmt(car.entity.posY)} m</b></div>
          {#if trip !== undefined && car.entity.trip < trip}<div>Waiting for trip {trip}</div>{/if}
          <div class="row">Chute sensor <b>{car.entity.occupied ? 'Occupied' : 'Clear'}</b></div>
        {/if}
        {#if cargo}
          <div class="row">
            D-07 xyz <span>
              {[cargo.entity.posX, cargo.entity.posY, cargo.entity.posZ].map(fmt).join(' ')}
            </span>
          </div>
          <div class="row">
            q xyzw <span>
              {[cargo.entity.qX, cargo.entity.qY, cargo.entity.qZ, cargo.entity.qW].map(fmt).join(' ')}
            </span>
          </div>
        {/if}
        {#if bot}
          <small>MAINTENANCE BOT · #{bot.entity.entityId}</small>
          <div class="row">Activity <b>{bot.entity.activity}</b></div>
          <div class="row">Destination <b>{bot.entity.destination}</b></div>
          <div class="row">Route <span>{bot.entity.route}</span></div>
        {/if}
        <button class="change" onclick={() => (plan = !plan)}>
          {plan ? '3D view' : 'Deck plan'} <span>↗</span>
        </button>
      </aside>
    {:else if plan}
      <button class="change back" onclick={() => (plan = false)}>3D view ↗</button>
    {/if}
    <nav class="plate">
      <span><kbd>WASD</kbd> Move</span>
      <button onclick={() => command('KeyE')}><kbd>E</kbd> Lift</button>
      <button onclick={() => command('KeyR')}><kbd>R</kbd> Recall D-07</button>
      <button onclick={() => command('KeyF')}><kbd>F</kbd> Recover</button>
      <button onclick={() => (inside = !inside)}><kbd>I</kbd> Inside Golem</button>
      <button onclick={() => (hud = false)}><kbd>H</kbd> Hide</button>
    </nav>
  {/if}
  {#if !connected}
    <div class="error plate" role="alert">
      {#if $status.type === 'reconnecting'}Reconnecting · attempt {$status.attempt}
      {:else if $status.type === 'failed' || $status.type === 'disconnected'}Disconnected · check the
        server
        <button class="change" onclick={() => connection?.connect()}>Retry</button>
      {:else}Connecting to Sky Foundry…{/if}
    </div>
  {/if}
</main>
