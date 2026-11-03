import { Link, NavLink, Outlet } from 'react-router'
import { useSessionQuery } from '@/entities/session'
import { routes } from '@/shared/config/routes'
import styles from './AppLayout.module.css'

/** Page frame for every route: brand, the session's sections, data retention notice. */
export function AppLayout() {
  const { data: session } = useSessionQuery()
  return (
    <div className={styles.app}>
      <header className={styles.nav}>
        <Link to={routes.jobs()} className={styles.brand}>
          NVC <span>Maps</span>
        </Link>
        {session && (
          <nav className={styles.links} aria-label="Разделы">
            {session.can_upload && (
              <NavLink to={routes.upload()} className={styles.link}>
                Загрузка
              </NavLink>
            )}
            <NavLink to={routes.jobs()} className={styles.link}>
              Задания
            </NavLink>
          </nav>
        )}
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
      <footer className={styles.footer}>
        Съёмки и пакеты хранятся 90 дней с последнего открытия, затем удаляются. Звук для сборки не
        нужен и не хранится.
      </footer>
    </div>
  )
}
