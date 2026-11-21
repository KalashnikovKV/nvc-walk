import type { JobMetrics } from '@/data'
import { formatCount, formatFileSize, formatMeters } from '@/utils'
import type { MetricGridProps } from './MapScreen.types'
import styles from './MetricGrid.module.css'

type Metric = { name: string; value: string; limit: string }

function toMetrics(metrics: JobMetrics): Metric[] {
  // An empty visual mesh has no share to show.
  const share =
    metrics.visual_triangles > 0
      ? `${Math.round((metrics.collision_triangles / metrics.visual_triangles) * 100)}%`
      : '—'
  const [width, depth] = metrics.zone_m
  return [
    {
      name: 'Visual mesh',
      value: formatCount(metrics.visual_triangles),
      limit: 'up to 50,000 triangles',
    },
    {
      name: 'Collision mesh',
      value: formatCount(metrics.collision_triangles),
      limit: `${share} of the visual mesh · up to 25%, at least 100 faces`,
    },
    { name: 'Visual mesh file', value: formatFileSize(metrics.map_bytes), limit: 'up to 25 MB' },
    {
      name: 'Collision mesh file',
      value: formatFileSize(metrics.collision_bytes),
      limit: 'up to 8 MB',
    },
    {
      name: 'Zone',
      value: `${formatMeters(width)} × ${formatMeters(depth)} m`,
      limit: 'as measured by the sensor',
    },
  ]
}

export function MetricGrid({ metrics }: MetricGridProps) {
  return (
    <dl className={styles.grid}>
      {toMetrics(metrics).map(({ name, value, limit }) => (
        <div className={styles.card} key={name}>
          <dt className={styles.name}>{name}</dt>
          <dd className={styles.value}>{value}</dd>
          <dd className={styles.limit}>{limit}</dd>
        </div>
      ))}
    </dl>
  )
}
