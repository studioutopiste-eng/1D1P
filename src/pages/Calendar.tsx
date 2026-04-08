import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PrintModal } from '../components/PrintModal'
import { UploadModal } from '../components/UploadModal'
import { usePhotos, toDateKey, todayKey } from '../hooks/usePhotos'
import styles from './Calendar.module.css'

const MONTH_KO = ['1월','2월','3월','4월','5월','6월','7월','8월','9월','10월','11월','12월']

export function Calendar() {
  const [searchParams] = useSearchParams()
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear())
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth())
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [printModalOpen, setPrintModalOpen] = useState(false)
  const { photos, savePhoto, deletePhoto, loading } = usePhotos()
  const today = todayKey()

  const actual = new Date()
  const isViewingCurrentMonth =
    viewYear === actual.getFullYear() && viewMonth === actual.getMonth()

  useEffect(() => {
    if (searchParams.get('open') !== 'today') return
    const d = new Date()
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setViewYear(d.getFullYear())
    setViewMonth(d.getMonth())
    setSelectedKey(todayKey())
  }, [searchParams])

  const goToThisMonth = () => {
    const d = new Date()
    setViewYear(d.getFullYear())
    setViewMonth(d.getMonth())
  }

  const firstDay  = new Date(viewYear, viewMonth, 1).getDay()
  const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate()

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1) }
    else setViewMonth(m => m - 1)
  }
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1) }
    else setViewMonth(m => m + 1)
  }

  // 미래 날짜만 막고, 과거 사진도 클릭해서 수정/삭제 가능하게
  const handleCellClick = (key: string) => {
    if (key > today) return
    setSelectedKey(key)
  }

  const selectedLabel = selectedKey
    ? (() => {
        const [y, m, d] = selectedKey.split('-')
        return `${y}년 ${parseInt(m)}월 ${parseInt(d)}일`
      })()
    : ''

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingWrap}>사진을 불러오는 중...</div>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.topBar}>
        <button
          type="button"
          className={styles.printBtn}
          onClick={() => setPrintModalOpen(true)}
        >
          내보내기
        </button>
      </div>
      <div className={styles.header}>
        <button type="button" className={styles.navBtn} onClick={prevMonth} aria-label="이전 달">
          ←
        </button>
        <h2 className={styles.monthLabel}>
          {viewYear}년 {MONTH_KO[viewMonth]}
        </h2>
        <button type="button" className={styles.navBtn} onClick={nextMonth} aria-label="다음 달">
          →
        </button>
        <button
          type="button"
          className={styles.todayBtn}
          onClick={goToThisMonth}
          disabled={isViewingCurrentMonth}
        >
          오늘
        </button>
      </div>
      <div className={styles.weekdays}>
        {['일','월','화','수','목','금','토'].map(d => (
          <span key={d} className={styles.weekday}>{d}</span>
        ))}
      </div>
      <div className={styles.grid}>
        {Array.from({ length: firstDay }).map((_, i) => (
          <div key={`empty-${i}`} className={styles.empty} />
        ))}
        {Array.from({ length: totalDays }).map((_, i) => {
          const day = i + 1
          const key = toDateKey(viewYear, viewMonth, day)
          const photo = photos[key]
          const isToday = key === today
          const isFuture = key > today
          const hasPhoto = !!photo
          return (
            <div
              key={key}
              className={[
                styles.cell,
                isToday  ? styles.today  : '',
                isFuture ? styles.future : '',
                hasPhoto ? styles.hasPhoto : '',
              ].join(' ')}
              onClick={() => handleCellClick(key)}
            >
              {photo && <img src={photo} alt={key} className={styles.thumb} />}
              <span className={styles.dayNum}>{day}</span>
              {!hasPhoto && !isFuture && <span className={styles.addHint}>+</span>}
            </div>
          )
        })}
      </div>

      <PrintModal
        open={printModalOpen}
        onClose={() => setPrintModalOpen(false)}
        photos={photos}
        viewYear={viewYear}
        viewMonth={viewMonth}
      />

      {selectedKey && (
        <UploadModal
          dateKey={selectedKey}
          dateLabel={selectedLabel}
          existingPhoto={photos[selectedKey] ?? null}
          onSave={(dataUrl) => savePhoto(selectedKey, dataUrl)}
          onDelete={() => deletePhoto(selectedKey)}
          onClose={() => setSelectedKey(null)}
        />
      )}
    </div>
  )
}
