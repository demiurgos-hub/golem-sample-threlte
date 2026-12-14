<script lang="ts">
  import { mountModel } from './mount'
  import { getContext, untrack } from 'svelte'

  import { useEntityTransform } from 'golem-threlte/threlte'
  import type { LiftViewProps } from '../threlte/GolemThrelte'
  import { lift } from './models'
  import { type Kit } from './kit'

  let { view }: LiftViewProps = $props()
  const car = lift(getContext<Kit>('kit'))
  mountModel(
    car,
    'Lift',
    untrack(() => view.current.entity.entityId),
  )
  useEntityTransform(
    untrack(() => view),
    {
      target: () => car,
      select: (e) => ({ position: [e.posX, e.posY, e.posZ] }),
      interpolation: { durationSeconds: 0.05 },
    },
  )
</script>
