import { useSearchParams } from 'react-router'
import { Alert } from '@/shared/ui/alert'
import { PageHeader } from '@/shared/ui/page-header'

export function LoginPage() {
  const [params] = useSearchParams()
  return (
    <>
      <PageHeader title="Вход по ссылке с телефона">
        В приложении NVC Maps откройте «Мои карты» и нажмите «Открыть в браузере». Ссылка действует
        один раз в течение 10 минут. Без телефона продукт можно посмотреть по тестовой ссылке на
        эталонные задания.
      </PageHeader>
      {params.has('expired') && (
        <Alert tone="error">
          Ссылка уже открыта или истекла. Нажмите «Открыть в браузере» на телефоне ещё раз.
        </Alert>
      )}
    </>
  )
}
