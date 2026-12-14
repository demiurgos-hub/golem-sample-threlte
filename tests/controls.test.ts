import { test } from 'node:test'
import assert from 'node:assert/strict'
import { intent, nearby, liftVerb, angle } from '../web/src/controls.ts'

test('screen axes, arrow keys and diagonal speed', () => {
  const [x, z] = intent(new Set(['ArrowRight']))
  assert.ok(Math.abs(x - Math.cos(angle)) < 1e-6 && Math.abs(z + Math.sin(angle)) < 1e-6)
  assert.deepEqual(intent(new Set(['KeyW', 'ArrowDown'])), [0, 0])
  assert.ok(Math.abs(Math.hypot(...intent(new Set(['KeyA', 'KeyW']))) - 1) < 1e-6)
})
test('only reachable switches give a verb at the matching altitude', () => {
  assert.equal(nearby({ posX: -0.86, posY: 0.7, posZ: -0.25 }, 0), 'car')
  assert.equal(nearby({ posX: -2.3, posY: 0.7, posZ: 0 }, 2.5), 'lower')
  assert.equal(nearby({ posX: 2.4, posY: 3.2, posZ: 0 }, 0), 'upper')
  assert.equal(nearby({ posX: 2.4, posY: -3, posZ: 0 }, 0), '')
  assert.equal(liftVerb('lower', 'Upper'), 'Call lift')
  assert.equal(liftVerb('car', 'Lower'), 'Take lift up')
  assert.equal(liftVerb('upper', 'Upper'), 'Take lift down')
})
