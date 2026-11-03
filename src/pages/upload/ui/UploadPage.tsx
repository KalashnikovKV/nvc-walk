import { Navigate, useNavigate } from 'react-router'
import { useSession } from '@/entities/session'
import { UploadBundleForm } from '@/features/upload-bundle'
import { routes } from '@/shared/config/routes'
import { PageHeader } from '@/shared/ui/page-header'

export function UploadPage() {
  const session = useSession()
  const navigate = useNavigate()
  if (!session.can_upload) return <Navigate to={routes.jobs()} replace />
  return (
    <>
      <PageHeader title="Загрузить съёмку">
        В съёмке должны быть видео, позы камеры, служебные данные и глубина LiDAR. Состав
        проверяется до отправки.
      </PageHeader>
      <UploadBundleForm onUploaded={(job) => navigate(routes.job(job.id))} />
    </>
  )
}
