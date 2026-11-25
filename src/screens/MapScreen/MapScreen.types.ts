import type { Job, JobMetrics } from '@/data'

export type FreshnessProps = { updatedAt: number; onRefresh: () => Promise<unknown> }

export type JobOutcomeProps = { job: Job }

export type MetricGridProps = { metrics: JobMetrics }
