<script lang="ts">
  import * as T from 'three'
  import { onDestroy, setContext } from 'svelte'
  import { T as Object3D, useTask, useThrelte } from '@threlte/core'
  import { EntityViews } from 'golem-threlte/threlte'
  import { defineEntityViews, useGolem } from '../threlte/GolemThrelte'
  import { Kit, remove } from './kit'
  import { machinery } from './station'
  import { skyline, horizon } from './sky'
  import { angle } from '../controls'
  import layout from '../../../internal/station/layout.json'
  import Courier from './Courier.svelte'
  import MaintenanceBot from './MaintenanceBot.svelte'
  import Lift from './Lift.svelte'
  import Parcel from './Parcel.svelte'

  let { station, anchor = $bindable() }: { station: string; anchor: { x: number; y: number } } = $props()
  const registry = defineEntityViews((v) => ({
    Courier: v.Courier.component(Courier),
    MaintenanceBot: v.MaintenanceBot.component(MaintenanceBot),
    Lift: v.Lift.component(Lift),
    Parcel: v.Parcel.component(Parcel),
  }))
  const { scene, size } = useThrelte()
  const { entityTypes } = useGolem()
  const couriers = entityTypes.Courier.all,
    lifts = entityTypes.Lift.all,
    parcels = entityTypes.Parcel.all
  const kit = new Kit()
  setContext('kit', kit)
  const world = new T.Group()
  scene.add(world)
  const sky = skyline(kit, world),
    works = machinery(kit, world)
  const sun = new T.DirectionalLight('#ffdfae', 2.45)
  sun.position.set(5, 10, 6)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { left: -10, right: 10, bottom: -9, top: 9, near: 0.2, far: 36 })
  sun.shadow.normalBias = 0.018
  sun.shadow.bias = -0.00022
  sun.shadow.radius = 2
  const rim = new T.DirectionalLight('#ffebcb', 1.25)
  rim.position.set(-5, 5, -8)
  world.add(new T.HemisphereLight('#d5efff', '#9abadf', 1.6), sun, rim)
  scene.background = horizon(kit)
  scene.fog = new T.Fog('#b1dae6', 17.4, 39)
  const lens = new T.PerspectiveCamera(33, 1, 0.1, 120)

  const aim = new T.Vector3(),
    goal = new T.Vector3(),
    label = new T.Vector3()
  const pitch = 0.55
  const direction = new T.Vector3(
    Math.sin(angle) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(angle) * Math.cos(pitch),
  )
  let time = 0,
    first = true,
    h = 0
  useTask((dt) => {
    const player = $couriers.find((c) => c.entity.mine)?.entity,
      car = $lifts[0]?.entity,
      parcel = $parcels[0]?.entity
    h = T.MathUtils.damp(h, car?.posY ?? 0, first ? 10000 : 21, dt)
    time += Math.min(0.08, dt)
    sky(time)
    works(time, h)
    const { width, height } = size.current
    const aspect = width / (height || 1)
    const distance = 17.1 * Math.max(1, 1.61 / aspect)
    const focus = player?.posX ?? -0.86
    goal.set(
      0.76 + 0.5 * focus + Math.min(1.7, (parcel?.posX ?? 0) * 0.24),
      1.67 + 0.4 * (player?.posY ?? 0.7),
      -0.64 + 0.4 * (player?.posZ ?? 0),
    )
    if (first) aim.copy(goal)
    else aim.lerp(goal, 1 - Math.exp(-dt * 3.2))
    first = false
    lens.position.copy(aim).addScaledVector(direction, distance)
    lens.lookAt(aim)
    lens.updateMatrixWorld()
    label
      .set(
        station === 'lower' ? -2.37 : station === 'upper' ? 2.54 : 0,
        station === 'lower' ? 0 : station === 'upper' ? layout.rise : h,
        3.04,
      )
      .project(lens)
    const x = (label.x + 1) * 50,
      y = Math.min(79.8, (1 - label.y) * 50)
    if (Math.abs(x - anchor.x) + Math.abs(y - anchor.y) > 0.07) anchor = { x, y }
  })
  onDestroy(() => {
    remove(world)
    sun.shadow.dispose()
    kit.dispose()
  })
</script>

<Object3D is={lens} makeDefault />
<EntityViews {registry} />
