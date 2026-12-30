import { describe, expect, onTestFinished, test, vi } from 'vitest'
import * as testUtils from '#test-utils'
import {
  getDefaultMaxWorkers,
  resolveMaxWorkers,
} from '../../../packages/vitest/src/utils/workers.js'

const machine = vi.hoisted(() => ({ cores: 10 }))

vi.mock(import('node:os'), async (importOriginal) => {
  const os = await importOriginal()
  const availableParallelism = () => machine.cores
  return { ...os, availableParallelism, default: { ...os.default, availableParallelism } }
})

describe('workers util', () => {
  test('percent=50% should return 5', () => {
    expect(resolveMaxWorkers('50%')).toBe(5)
  })

  test('percent=-10% should return 1', () => {
    expect(resolveMaxWorkers('-10%')).toBe(1)
  })

  test('percent=110% should return 10', () => {
    expect(resolveMaxWorkers('110%')).toBe(10)
  })

  test('number strings and numbers are returned as is', () => {
    expect(resolveMaxWorkers('3')).toBe(3)
    expect(resolveMaxWorkers(4)).toBe(4)
  })

  test.for([
    { cores: 1, run: 1, watch: 1 },
    { cores: 2, run: 2, watch: 1 },
    { cores: 4, run: 4, watch: 2 },
    { cores: 5, run: 4, watch: 2 },
    { cores: 10, run: 9, watch: 5 },
  ])('default on $cores cores is $run, $watch in watch mode', ({ cores, run, watch }) => {
    onTestFinished(() => {
      machine.cores = 10
    })
    machine.cores = cores
    expect(getDefaultMaxWorkers(false)).toBe(run)
    expect(getDefaultMaxWorkers(true)).toBe(watch)
  })
})

test.each([
  { pool: 'threads' },
  { poolOption: 'vmThreads' },
  { poolOption: 'forks' },
  { poolOption: 'vmForks' },
] as const)('workers percent argument in $poolOption should not throw error', async ({ pool }) => {
  const { stderr } = await testUtils.runInlineTests(
    { 'basic.test.js': 'test("defined")' },
    { maxWorkers: '100%', pool, globals: true },
  )

  expect(stderr).toBe('')
})
