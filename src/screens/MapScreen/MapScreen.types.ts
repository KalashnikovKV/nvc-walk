import type { Job, JobMetrics } from '@/data'

export type FreshnessProps = { updatedAt: number; onRefresh: () => void }

export type JobOutcomeProps = { job: Job }

export type MetricGridProps = { metrics: JobMetrics }
