import { describe, expect, it } from 'vitest'
import {
  formatAgo,
  formatCount,
  formatDuration,
  formatFileSize,
  formatMeters,
  formatOneDecimal,
} from '@/utils'

describe('format', () => {
  it('keeps one decimal and drops a zero one', () => {
    expect(formatOneDecimal(4.26)).toBe('4.3')
    expect(formatOneDecimal(12)).toBe('12')
  })

  it('shows small files in kilobytes and never as zero', () => {
    expect(formatFileSize(48_720)).toBe('48 KB')
    expect(formatFileSize(10)).toBe('1 KB')
  })

  it('shows large files in megabytes with one decimal', () => {
    expect(formatFileSize(4.2 * 1024 * 1024)).toBe('4.2 MB')
  })

  it('groups thousands and keeps two decimals for meters', () => {
    expect(formatCount(10_607)).toBe('10,607')
    expect(formatMeters(0.8)).toBe('0.80')
  })

  it('formats standing time as m:ss', () => {
    expect(formatDuration(7.9)).toBe('0:07')
    expect(formatDuration(65)).toBe('1:05')
  })

  it('says how long ago a status was fetched', () => {
    expect(formatAgo(2)).toBe('just now')
    expect(formatAgo(12.6)).toBe('12 s ago')
    expect(formatAgo(185)).toBe('3 min ago')
  })
})
