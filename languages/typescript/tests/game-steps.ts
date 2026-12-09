import assert from 'assert'
import { Given, When, Then, world } from '@cucumber/cucumber'
import { getMergedLineArray } from '@/core/data-structures/arrays/getMergedLineArray'
import { getWrappedPoint } from '@/core/data-structures/grids/getWrappedPoint'
import { getDirectionQueueArray, type Direction } from '@/core/math/geometry/Direction'
import { getSeededRandom } from '@/core/math/random/getSeededRandom'
import { getRampedNumber } from '@/core/math/ramp/getRampedNumber'

Given('the game line {string}', (line: string) => {
    world.line = line.split(',').map(v => v === '' ? null : Number(v))
})

When('I merge the game line', () => {
    world.merged = getMergedLineArray<number>(world.line, (a, b) => a === b, (a, b) => a + b)
        .map(entry => entry.value)
})

Then('the merged game line should be {string}', (expected: string) => {
    assert.strictEqual(world.merged.join(','), expected)
})

Given('two seeded randoms with seed {int}', (seed: number) => {
    world.randoms = [getSeededRandom(seed), getSeededRandom(seed)]
})

Then('they should produce the same sequence in [0, 1)', () => {
    for (let i = 0; i < 100; i++) {
        const [a, b] = world.randoms.map((random: () => number) => random())
        assert.strictEqual(a, b)
        assert.ok(a >= 0 && a < 1)
    }
})

Given('the current direction is {string}', (direction: string) => {
    world.direction = direction as Direction
})

When('I queue the directions {string} with a limit of {int}', (directions: string, limit: number) => {
    let queue: readonly Direction[] = []
    for (const next of directions.split(',') as Direction[]) {
        queue = getDirectionQueueArray(queue, world.direction, next, limit)
    }
    world.queue = queue
})

Then('the direction queue should be {string}', (expected: string) => {
    assert.strictEqual(world.queue.join(','), expected)
})

Then('the point {int},{int} wrapped in a {int}x{int} grid should be {int},{int}', (x: number, y: number, w: number, h: number, ex: number, ey: number) => {
    assert.deepStrictEqual(getWrappedPoint({ x, y }, w, h), { x: ex, y: ey })
})

Then('ramping {int} to {int} by {int} over {int} steps should give {int}', (start: number, limit: number, step: number, count: number, expected: number) => {
    assert.strictEqual(getRampedNumber(start, limit, step, count), expected)
})
