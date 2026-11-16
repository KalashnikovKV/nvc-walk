import { Navigate, useParams } from 'react-router'
import { routes } from '@/shared/config/routes'

/** Addresses of the earlier /jobs pages keep working. */
export function LegacyJob({ walk = false }: { walk?: boolean }) {
  const { jobId = '' } = useParams()
  return <Navigate to={walk ? routes.mapWalk(jobId) : routes.map(jobId)} replace />
}
