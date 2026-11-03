import { Link } from 'react-router'
import { JobsTable, useJobs } from '@/entities/job'
import { useSession } from '@/entities/session'
import { StatusFilter, useStatusFilter } from '@/features/filter-jobs'
import { routes } from '@/shared/config/routes'
import { Loading } from '@/shared/ui/loading'
import { PageHeader } from '@/shared/ui/page-header'
import { QueryError } from '@/shared/ui/query-error'

export function JobsPage() {
  const session = useSession()
  const [status, setStatus] = useStatusFilter()
  const jobs = useJobs(status)
  const isReference = session.kind === 'reference'

  return (
    <>
      <PageHeader title={isReference ? 'Эталонные задания' : 'Мои задания'}>
        {isReference
          ? 'Тестовая ссылка: две пригодные и две непригодные съёмки. Личных заданий здесь нет.'
          : 'Та же съёмка, отправленная ещё раз, возвращает своё задание, а не новую сборку.'}
      </PageHeader>
      <StatusFilter value={status} onChange={setStatus} />
      {jobs.isPending && <Loading label="Загружаем задания…" />}
      {jobs.error && <QueryError error={jobs.error} />}
      {jobs.data?.length === 0 && (
        <p>
          {status ? 'Заданий с этим статусом нет.' : 'Заданий пока нет.'}{' '}
          {session.can_upload && !status && <Link to={routes.upload()}>Загрузить съёмку</Link>}
        </p>
      )}
      {jobs.data && jobs.data.length > 0 && <JobsTable jobs={jobs.data} />}
    </>
  )
}
