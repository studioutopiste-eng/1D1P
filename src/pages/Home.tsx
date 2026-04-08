import { Link } from 'react-router-dom'
import styles from './Home.module.css'

export function Home() {
  return (
    <div className={styles.page}>
      <p className={styles.eyebrow}>One day, one photo</p>
      <h1 className={styles.title}>
        하루에 사진 한 장,
        <br />
        그것만으로 충분합니다.
      </h1>
      <p className={styles.lead}>
        거창한 기록이 아니어도 좋아요.
        <br />
        하루에 한 장, 사진만 남기세요.
        <br />
        <br />
        오늘의 한 장이 쌓여
        <br />
        당신만의 시간이 됩니다.
      </p>
      <div className={styles.actions}>
        <Link to="/calendar?open=today" className={styles.primary}>
          기록 시작하기
        </Link>
        <Link to="/calendar" className={styles.secondary}>
          달력 보기
        </Link>
      </div>
      <p className={styles.hint}>
        로그인 없이 이 기기에서만 동작합니다. (준비 중인 기능은 곧
        연결됩니다.)
      </p>
    </div>
  )
}
