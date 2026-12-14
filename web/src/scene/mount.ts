import { onDestroy } from 'svelte'
import { useThrelte } from '@threlte/core'
import { remove, type Part } from './kit'

// Keep the canvas description tied to actual mounted objects. It also lets a
// browser test compare view membership to the generated manager after a swap.
export function mountModel(root: Part, kind: string, id: number) {
  const { scene, canvas } = useThrelte()
  root.name = kind + ' #' + id
  root.userData.entityId = id
  const describe = () => {
    const models = scene.children.filter((o) => o.userData.entityId !== undefined)
    canvas.setAttribute('aria-label', 'Sky Foundry · ' + models.map((o) => o.name).join(', '))
    canvas.dataset.views = models
      .map((o) => o.userData.entityId)
      .sort()
      .join(',')
  }
  scene.add(root)
  describe()
  onDestroy(() => {
    remove(root)
    describe()
  })
}
