<script lang="ts">
  import { mountModel } from './mount'
  import { getContext, untrack } from 'svelte'

  import { useEntityTransform, useEntityTask } from 'golem-threlte/threlte'
  import type { CourierViewProps } from '../threlte/GolemThrelte'
  import { courier } from './models'
  import { type Kit } from './kit'

  let { view }: CourierViewProps = $props()
  const binding = untrack(() => view)
  const k = getContext<Kit>('kit')
  const model = courier(k, binding.current.entity.mine)
  const { root } = model
  mountModel(root, 'Courier', binding.current.entity.entityId)
  k.shade(root, 0, -0.675, 0, 1.19, 0.836)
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
  useEntityTask(binding, (_, dt) => {
    model.animate(dt, Math.hypot(root.position.x - x, root.position.z - z) > 0.002)
    x = root.position.x
    z = root.position.z
  })
</script>
