import { Link, useParams } from 'react-router'
import { useJob } from '@/entities/job'
import { CaptureCompare } from '@/features/capture-compare'
import { WalkCheck } from '@/features/walk-check'
import { routes } from '@/shared/config/routes'
import { Alert } from '@/shared/ui/alert'
import { buttonClassName } from '@/shared/ui/button'
import { Loading } from '@/shared/ui/loading'
import { PageHeader } from '@/shared/ui/page-header'
import { QueryError } from '@/shared/ui/query-error'

export function JobWalkPage() {
  const { jobId = '' } = useParams()
  const job = useJob(jobId)

  if (job.isPending) return <Loading label="Загружаем задание…" />
  if (job.error) return <QueryError error={job.error} />
  if (job.data.status !== 'success') {
    return (
      <>
        <Alert tone="error">Просмотр доступен только у готовой карты.</Alert>
        <p>
          <Link className={buttonClassName('secondary')} to={routes.job(jobId)}>
            Назад к отчёту
          </Link>
        </p>
      </>
    )
  }
  return (
    <>
      <PageHeader title="Карта · проверка опоры">
        Управление — WASD или стрелки, обзор — мышью. Персонаж должен простоять на поверхности не
        меньше 5 секунд и пройти карту от края до края.
      </PageHeader>
      <WalkCheck jobId={jobId} capture={<CaptureCompare jobId={jobId} />} />
    </>
  )
}
