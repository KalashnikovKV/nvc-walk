import { describe, expect, it } from 'vitest'
import { formatCount, formatDuration, formatFileSize, formatMeters } from './format'

describe('format', () => {
  it('shows small files in kilobytes and never as zero', () => {
    expect(formatFileSize(48_720)).toBe('48 КБ')
    expect(formatFileSize(10)).toBe('1 КБ')
  })

  it('shows large files in megabytes with one decimal', () => {
    expect(formatFileSize(4.2 * 1024 * 1024)).toBe('4,2 МБ')
  })

  it('groups thousands and keeps two decimals for meters', () => {
    expect(formatCount(10_607).replace(/\s/g, ' ')).toBe('10 607')
    expect(formatMeters(0.8)).toBe('0,80')
  })

  it('formats standing time as m:ss', () => {
    expect(formatDuration(7.9)).toBe('0:07')
    expect(formatDuration(65)).toBe('1:05')
  })
})
