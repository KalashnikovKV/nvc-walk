import { Link, useParams } from 'react-router'
import {
  JOB_STATUS_LABEL,
  MetricGrid,
  methodLabel,
  packageFileUrl,
  useJob,
  type Job,
} from '@/entities/job'
import { routes } from '@/shared/config/routes'
import { formatDateTime } from '@/shared/lib/format'
import { Alert } from '@/shared/ui/alert'
import { buttonClassName } from '@/shared/ui/button'
import { Loading } from '@/shared/ui/loading'
import { PageHeader } from '@/shared/ui/page-header'
import { QueryError } from '@/shared/ui/query-error'
import { GodotGuide } from './GodotGuide'
import styles from './JobReportPage.module.css'

function Outcome({ job }: { job: Job }) {
  switch (job.status) {
    case 'success':
      return (
        <Alert tone="success">Карта собрана · способ построения: {methodLabel(job.method)}</Alert>
      )
    case 'fail':
      return <Alert tone="error">Отказ: {job.reason}</Alert>
    default:
      return (
        <Alert tone="info">Статус: {JOB_STATUS_LABEL[job.status]}. Страница обновится сама.</Alert>
      )
  }
}

export function JobReportPage() {
  const { jobId = '' } = useParams()
  const { data: job, error, isPending } = useJob(jobId)

  if (isPending) return <Loading label="Загружаем отчёт…" />
  if (error) return <QueryError error={error} />

  const warnings = job.metrics?.warnings ?? []
  return (
    <>
      <PageHeader title={`Отчёт · ${job.label ?? job.id}`}>
        Создано <time dateTime={job.created_at}>{formatDateTime(job.created_at)}</time> · зона по
        умолчанию 80×80 см · размеры датчика, масштаб не менялся
      </PageHeader>
      <div className={styles.status}>
        <Outcome job={job} />
      </div>
      {job.metrics && <MetricGrid metrics={job.metrics} />}
      {warnings.length > 0 && (
        <ul className={styles.warnings}>
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
      <div className={styles.actions}>
        {job.status === 'success' && (
          <>
            <Link className={buttonClassName('primary')} to={routes.jobWalk(job.id)}>
              Открыть карту
            </Link>
            <a
              className={buttonClassName('secondary')}
              href={packageFileUrl(job.id, 'package.zip')}
              download
            >
              Скачать пакет (5 файлов)
            </a>
          </>
        )}
        <Link className={buttonClassName('secondary')} to={routes.jobs()}>
          К списку
        </Link>
      </div>
      {job.status === 'success' && <GodotGuide />}
    </>
  )
}
