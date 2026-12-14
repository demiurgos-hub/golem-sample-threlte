<script lang="ts">
  import { mountModel } from './mount'
  import { getContext, onDestroy, untrack } from 'svelte'
  import { useThrelte } from '@threlte/core'
  import { useEntityTransform, useEntityTask } from 'golem-threlte/threlte'
  import type { ParcelViewProps } from '../threlte/GolemThrelte'
  import { parcel } from './models'
  import { remove, type Kit } from './kit'

  let { view }: ParcelViewProps = $props()
  const binding = untrack(() => view)
  const k = getContext<Kit>('kit')
  const root = parcel(k)
  const { scene } = useThrelte()
  mountModel(root, 'Parcel', binding.current.entity.entityId)
  const shadow = k.shade(scene, 0, 0, 0, 1.82, 1.23)
  const motion = useEntityTransform(binding, {
    target: () => root,
    select: (e) => ({ position: [e.posX, e.posY, e.posZ], quaternion: [e.qX, e.qY, e.qZ, e.qW] }),
    interpolation: { durationSeconds: 0.05 },
  })
  let reset = $derived($view.entity.resetId)
  $effect(() => {
    reset
    motion.reset()
  })
  useEntityTask(binding, () => {
    shadow.position.copy(root.position)
    shadow.position.y -= 0.334
    shadow.visible = Math.abs(root.quaternion.w) > 0.998
  })
  onDestroy(() => remove(shadow))
</script>
