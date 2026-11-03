import type { JobMetrics } from '../model/types'
import { formatCount, formatFileSize, formatMeters } from '@/shared/lib/format'
import styles from './MetricGrid.module.css'

type Metric = { name: string; value: string; limit: string }

function toMetrics(metrics: JobMetrics): Metric[] {
  const share = Math.round((metrics.collision_triangles / metrics.visual_triangles) * 100)
  const [width, depth] = metrics.zone_m
  return [
    {
      name: 'Видимая модель',
      value: formatCount(metrics.visual_triangles),
      limit: 'до 50 000 треугольников',
    },
    {
      name: 'Опора',
      value: formatCount(metrics.collision_triangles),
      limit: `${share}% от видимой модели · до 25%, от 100 граней`,
    },
    { name: 'Файл видимой модели', value: formatFileSize(metrics.map_bytes), limit: 'до 25 МБ' },
    { name: 'Файл опоры', value: formatFileSize(metrics.collision_bytes), limit: 'до 8 МБ' },
    {
      name: 'Зона',
      value: `${formatMeters(width)} × ${formatMeters(depth)} м`,
      limit: 'как снял датчик',
    },
  ]
}

export function MetricGrid({ metrics }: { metrics: JobMetrics }) {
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
