<script lang="ts">
  import { getContext, untrack } from 'svelte'
  import { useEntityTransform, useEntityTask } from 'golem-threlte/threlte'
  import type { MaintenanceBotViewProps } from '../threlte/GolemThrelte'
  import { maintenanceBot } from './bot'
  import type { Kit } from './kit'
  import { mountModel } from './mount'

  let { view }: MaintenanceBotViewProps = $props()
  const binding = untrack(() => view)
  const k = getContext<Kit>('kit')
  const { root, animate } = maintenanceBot(k)
  mountModel(root, 'MaintenanceBot', binding.current.entity.entityId)
  k.shade(root, 0, -0.48, 0, 0.94, 0.72)
  const motion = useEntityTransform(binding, {
    target: () => root,
    select: (e) => ({
      position: [e.posX, e.posY, e.posZ],
      quaternion: [0, Math.sin(e.heading / 2), 0, Math.cos(e.heading / 2)],
    }),
    interpolation: { durationSeconds: 0.05 },
  })
  let reset = $derived($view.entity.resetId)
  $effect(() => {
    reset
    motion.reset()
  })
  let x = 0,
    z = 0
  useEntityTask(binding, (e, dt) => {
    const travel = Math.hypot(root.position.x - x, root.position.z - z)
    animate(dt, e.activity, travel < 0.5 ? travel : 0)
    x = root.position.x
    z = root.position.z
  })
</script>
