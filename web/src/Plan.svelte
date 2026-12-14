<script lang="ts">
  import { useGolem } from './threlte/GolemThrelte'
  import layout from '../../internal/station/layout.json'
  const { entityTypes } = useGolem()
  const couriers = entityTypes.Courier.all,
    bots = entityTypes.MaintenanceBot.all,
    lifts = entityTypes.Lift.all,
    parcels = entityTypes.Parcel.all
</script>

<div class="plan">
  <svg viewBox="-8 -6.9 18 12" aria-label="Deck plan, X and Z in metres">
    <defs>
      <pattern id="grid" width="1" height="1" patternUnits="userSpaceOnUse">
        <path d="M1 0 H0 V1" stroke="#38606a" stroke-width=".023" fill="none" />
      </pattern>
    </defs>
    <rect x="-8" y="-7" width="18" height="13" fill="url(#grid)" />
    <text x="-6.4" y="-5.5" style="font-size:.51px">Deck plan / X → Z ↓</text>
    {#each layout.blocks as b}
      {@const w = b.size[0] * Math.cos(b.rotation?.[2] ?? 0)}
      <rect
        x={b.at[0] - w / 2}
        y={b.at[2] - b.size[2] / 2}
        width={w}
        height={b.size[2]}
        rx=".07"
        fill={b.name === 'sensor' ? ($lifts[0]?.entity.occupied ? '#39ccaa55' : 'none') : '#245260'}
        stroke="#94b7b4"
        stroke-width=".034"
      />
    {/each}
    <text x="-6" y="2.85">Lower 0.00 m</text>
    <text x="2" y="-4.8">Upper {layout.rise.toFixed(2)} m</text>
    <text x="6.4" y="2.48">Catch</text>
    {#each $lifts as { entity: l }}
      <rect
        x={-layout.lift[0] / 2}
        y={-layout.lift[2] / 2}
        width={layout.lift[0]}
        height={layout.lift[2]}
        rx=".14"
        fill="#287569"
        stroke="#39ccaa"
        stroke-width=".066"
      />
      <text x="-1.85" y="2.18">Lift {l.posY.toFixed(2)} m</text>
    {/each}
    {#each $bots as { entity: b }}
      {@const path = b.pathXz}
      {#if path.length}
        <polyline
          aria-label="Maintenance route"
          points={[b.posX, b.posZ, ...path].join(' ')}
          fill="none"
          stroke="#62f3ca"
          stroke-width=".08"
          stroke-linecap="round"
          stroke-dasharray=".15 .14"
        />
        <circle
          cx={path.at(-2)}
          cy={path.at(-1)}
          r=".15"
          fill="#102832"
          stroke="#62f3ca"
          stroke-width=".067"
        />
      {/if}
      <g
        transform={'translate(' +
          b.posX +
          ' ' +
          b.posZ +
          ') rotate(' +
          (-b.heading * 180) / Math.PI +
          ')'}
        aria-label="Maintenance bot"
      >
        <path d="M-.15 .18 L0 .47 L.15 .18" fill="#fff1d0" />
        <rect
          x="-.29"
          y="-.25"
          width=".58"
          height=".5"
          rx=".15"
          fill="#39ccaa"
          stroke="#102832"
          stroke-width=".052"
        />
        <circle r=".13" fill="#102832" /><circle r=".066" fill="#fff1d0" />
      </g>
      <g transform="translate(-6.3 4.1)">
        <path
          d="M0 0 H1"
          fill="none"
          stroke="#62f3ca"
          stroke-width=".08"
          stroke-linecap="round"
          stroke-dasharray=".15 .14"
        />
        <text x="1.2" y=".1">Maintenance bot · {b.activity} · {b.posY.toFixed(2)} m</text>
      </g>
    {/each}
    {#each $parcels as { entity: p }}
      <rect
        x={p.posX - layout.parcel[0] / 2}
        y={p.posZ - layout.parcel[2] / 2}
        width={layout.parcel[0]}
        height={layout.parcel[2]}
        rx=".12"
        fill="#ffb52e"
      />
      <text x={p.posX - 0.52} y={p.posZ + 0.85}>D-07 {p.posY.toFixed(2)} m</text>
    {/each}
    {#each $couriers as { entity: a }}
      <circle cx={a.posX} cy={a.posZ} r=".29" fill={a.mine ? '#fff1d0' : '#f57558'} />
      <text x={a.posX - 0.68} y={a.posZ - 0.55}>#{a.entityId} {a.posY.toFixed(2)} m</text>
    {/each}
  </svg>
</div>

<style>
  .plan {
    height: 100%;
    background: #102832;
    display: grid;
    align-items: center;
    padding: 8vh min(27vw, 27em) 7vh 3vw;
  }
  svg {
    width: 100%;
    max-height: 84vh;
  }
  text {
    fill: #fff1d0;
    font-size: 0.31px;
    paint-order: stroke;
    stroke: #102832;
    stroke-width: 0.082;
  }
</style>
