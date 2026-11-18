import type { ReactNode } from 'react'
import { Alert, AlertTone } from '@/components'
import { JobStatus, methodLabel, type Job } from '@/data'
import type { JobOutcomeProps } from './MapScreen.types'

// One entry per status: a status the service adds later does not compile until it has words.
const OUTCOME: Record<JobStatus, { tone: AlertTone; text: (job: Job) => ReactNode }> = {
  [JobStatus.Success]: {
    tone: AlertTone.Success,
    text: (job) => (
      <>Your map is ready. Built by {methodLabel(job.method)}; walk it before you download.</>
    ),
  },
  [JobStatus.Fail]: {
    tone: AlertTone.Error,
    text: (job) => (
      <>
        <strong>The map could not be built.</strong> {job.reason}
      </>
    ),
  },
  [JobStatus.Running]: {
    tone: AlertTone.Info,
    text: () => 'Building your map… This usually takes about a minute. The page updates by itself.',
  },
  [JobStatus.Queued]: {
    tone: AlertTone.Info,
    text: () => 'Waiting in the queue: the build starts soon. The page updates by itself.',
  },
}

/** What the status means for the user, in one sentence. */
export function JobOutcome({ job }: JobOutcomeProps) {
  const outcome = OUTCOME[job.status]
  return <Alert tone={outcome.tone}>{outcome.text(job)}</Alert>
}
