import { Link, Outlet } from 'react-router-dom'
import styles from './Layout.module.css'

export function Layout() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link to="/" className={styles.logo}>
          1D1P
        </Link>
        <nav className={styles.nav} aria-label="주요 메뉴">
          <Link to="/calendar" className={styles.navLink}>
            달력
          </Link>
        </nav>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <p className={styles.footerNote}>텍스트 없이, 사진만.</p>
      </footer>
    </div>
  )
}
