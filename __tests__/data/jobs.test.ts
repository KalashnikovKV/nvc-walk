import { describe, expect, it } from 'vitest'
import {
  isInProgress,
  isJobStatus,
  JOB_STATUS_LABEL,
  JOB_STATUSES,
  mapTitle,
  methodLabel,
} from '@/data/jobs'

describe('jobs', () => {
  it('names the statuses as the phone does, in the order of the filter', () => {
    expect(JOB_STATUSES).toEqual(['queued', 'running', 'success', 'fail'])
    expect(JOB_STATUSES.map((status) => JOB_STATUS_LABEL[status])).toEqual([
      'Queued',
      'Building',
      'Ready',
      'Failed',
    ])
  })

  it('takes only real statuses from the address bar', () => {
    expect(isJobStatus('running')).toBe(true)
    expect(isJobStatus('toString')).toBe(false)
    expect(isJobStatus('constructor')).toBe(false)
    expect(isJobStatus(null)).toBe(false)
  })

  it('knows which maps are still being built', () => {
    expect(
      ['queued', 'running', 'success', 'fail'].map((status) => isInProgress({ status } as never)),
    ).toEqual([true, true, false, false])
  })

  it('titles a map by its sample name or the time it was added', () => {
    expect(mapTitle({ label: 'Pillow on a sofa', created_at: '2026-11-03T15:03:07Z' })).toBe(
      'Pillow on a sofa',
    )
    expect(mapTitle({ label: null, created_at: '2026-11-03T15:03:07Z' })).toMatch(/^Map of 3 Nov/)
  })

  it('names the reconstruction method in words', () => {
    expect(methodLabel('metric_depth_fusion')).toBe('LiDAR depth fusion')
    expect(methodLabel('new_method')).toBe('new_method')
    expect(methodLabel(null)).toBe('—')
  })
})
