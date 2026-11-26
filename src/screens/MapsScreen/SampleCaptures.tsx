import { Link, useNavigate } from 'react-router'
import { Button, buttonClassName, ButtonVariant, Loading, QueryError } from '@/components'
import type { SampleCapture } from '@/data'
import { useBuildSample, useSamples } from '@/data/hooks'
import { routes } from '@/res'
import { formatFileSize } from '@/utils'
import styles from './SampleCaptures.module.css'

function facts(sample: SampleCapture) {
  const parts = []
  if (sample.duration_sec) parts.push(`${Math.round(sample.duration_sec)} s video`)
  parts.push(`${sample.depth_frames} LiDAR depth frames`)
  parts.push(formatFileSize(sample.size_bytes))
  return parts.join(' · ')
}

/**
 * Reviewers have no iPhone with LiDAR, so they pick a capture we recorded with the app and
 * the service builds it in their workspace: the rest of the flow is the user's own.
 */
export function SampleCaptures() {
  const samples = useSamples()
  const build = useBuildSample()
  const navigate = useNavigate()

  return (
    <section className={styles.section} aria-labelledby="samples-title">
      <h2 id="samples-title" className={styles.title}>
        Try NVC Maps with a sample capture
      </h2>
      <p className={styles.lead}>
        These captures were recorded with the NVC Maps app on an iPhone with LiDAR. Pick one: the
        service builds it here, the same way it builds a capture sent from a phone.
      </p>
      {samples.isPending && <Loading label="Loading sample captures…" rows={2} />}
      {samples.error && <QueryError error={samples.error} onRetry={() => samples.refetch()} />}
      {build.error && <QueryError error={build.error} onRetry={() => build.reset()} />}
      {samples.data?.length === 0 && <p>No sample captures yet.</p>}
      <ul className={styles.cards}>
        {samples.data?.map((sample) => (
          <li key={sample.id} className={styles.card}>
            <h3 className={styles.name}>{sample.label}</h3>
            {sample.note && <p className={styles.note}>{sample.note}</p>}
            <p className={styles.facts}>{facts(sample)}</p>
            {sample.job_id ? (
              <Link
                className={buttonClassName(ButtonVariant.Secondary)}
                to={routes.map(sample.job_id)}
                aria-label={`Open the map from ${sample.label}`}
              >
                Open map
              </Link>
            ) : (
              <Button
                aria-label={`Build map from ${sample.label}`}
                busy={build.isPending && build.variables === sample.id}
                disabled={build.isPending}
                onClick={() =>
                  build.mutate(sample.id, { onSuccess: (job) => navigate(routes.map(job.id)) })
                }
              >
                Build map
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
