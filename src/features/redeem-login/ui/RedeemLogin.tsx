import { ApiError } from '@/shared/api'
import { Alert } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { QueryError } from '@/shared/ui/query-error'
import { useRedeemLogin } from '../api/redeemLogin'
import styles from './RedeemLogin.module.css'

const GONE = 410

/**
 * Signs in only on an explicit click (a POST), never on opening the link: a link sent by a
 * stranger cannot silently put this browser into their account.
 */
export function RedeemLogin({ token, onSignedIn }: { token: string; onSignedIn: () => void }) {
  const redeem = useRedeemLogin()
  const spent = redeem.error instanceof ApiError && redeem.error.status === GONE
  return (
    <div className={styles.panel}>
      <Alert tone="info">
        Входите, только если эту ссылку открыла кнопка «Открыть в браузере» на вашем телефоне.
        Ссылка, присланная кем-то другим, откроет чужие задания, и ваши съёмки уйдут к нему.
      </Alert>
      {spent && (
        <Alert tone="error">
          Ссылка уже открыта или истекла. Нажмите «Открыть в браузере» на телефоне ещё раз.
        </Alert>
      )}
      {redeem.error && !spent && <QueryError error={redeem.error} />}
      <div>
        <Button
          disabled={redeem.isPending || spent}
          onClick={() => redeem.mutate(token, { onSuccess: onSignedIn })}
        >
          Войти
        </Button>
      </div>
    </div>
  )
}
