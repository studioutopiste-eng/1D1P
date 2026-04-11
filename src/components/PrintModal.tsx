import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import type { PhotoMap } from '../hooks/usePhotos'
import { toDateKey } from '../hooks/usePhotos'
import styles from './PrintModal.module.css'

const MONTH_KO = [
  '1월', '2월', '3월', '4월', '5월', '6월',
  '7월', '8월', '9월', '10월', '11월', '12월',
]

type PhotoFilter = 'color' | 'grayscale'
type FrameMode = 'none' | 'thin'
type DateColor = 'black' | 'white'
type DatePosition = 'tl' | 'tc' | 'tr' | 'ml' | 'mc' | 'mr' | 'bl' | 'bc' | 'br'

const DATE_POSITIONS: DatePosition[] = ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br']

function getDateStyle(pos: DatePosition): React.CSSProperties {
  const base: React.CSSProperties = { position: 'absolute', margin: '6px' }
  const v = pos[0] === 't' ? { top: 0 } : pos[0] === 'b' ? { bottom: 0 } : { top: '50%' }
  const h = pos[1] === 'l' ? { left: 0 } : pos[1] === 'r' ? { right: 0 } : { left: '50%' }
  const transform =
    pos[0] === 'm' && pos[1] === 'c' ? 'translate(-50%, -50%)' :
    pos[0] === 'm' ? 'translateY(-50%)' :
    pos[1] === 'c' ? 'translateX(-50%)' : undefined
  return { ...base, ...v, ...h, transform }
}

const MIN_GRID = 1
const MAX_GRID = 6

type MonthEntry = { key: string; url: string; day: number }

type Props = {
  open: boolean
  onClose: () => void
  photos: PhotoMap
  viewYear: number
  viewMonth: number
}

function monthPhotoEntries(
  photos: PhotoMap,
  viewYear: number,
  viewMonth: number,
): MonthEntry[] {
  const lastDay = new Date(viewYear, viewMonth + 1, 0).getDate()
  const out: MonthEntry[] = []
  for (let d = 1; d <= lastDay; d++) {
    const key = toDateKey(viewYear, viewMonth, d)
    const url = photos[key]
    if (url) out.push({ key, url, day: d })
  }
  return out
}


export function PrintModal({
  open,
  onClose,
  photos,
  viewYear,
  viewMonth,
}: Props) {
  const captureRef = useRef<HTMLDivElement>(null)
  const [order, setOrder] = useState<string[]>([])
  const [cols, setCols] = useState(1)
  const [rows, setRows] = useState(4)
  const [photoFilter, setPhotoFilter] = useState<PhotoFilter>('color')
  const [frame, setFrame] = useState<FrameMode>('none')
  const [showDate, setShowDate] = useState(true)
  const [dateColor, setDateColor] = useState<DateColor>('white')
  const [datePosition, setDatePosition] = useState<DatePosition>('bl')
  const [saving, setSaving] = useState(false)

  const maxPhotos = cols * rows

  const entries = useMemo(
    () => monthPhotoEntries(photos, viewYear, viewMonth),
    [photos, viewYear, viewMonth],
  )

  const prevOpenRef = useRef(false)
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setOrder([])
      setCols(1)
      setRows(4)
      setPhotoFilter('color')
      setFrame('none')
      setShowDate(true)
      setDateColor('white')
      setDatePosition('bl')
      setSaving(false)
    }
    prevOpenRef.current = open
  }, [open])

  // 그리드 변경시 초과 선택 사진 자동 해제
  useEffect(() => {
    setOrder(prev => prev.slice(0, maxPhotos))
  }, [maxPhotos])

  const toggleKey = useCallback(
    (key: string) => {
      setOrder(prev => {
        const i = prev.indexOf(key)
        if (i >= 0) return prev.filter(k => k !== key)
        if (prev.length >= maxPhotos) return prev
        return [...prev, key]
      })
    },
    [maxPhotos],
  )

  const capture = useCallback(async (scale: number) => {
    if (!captureRef.current) throw new Error('no ref')
    await new Promise<void>(resolve => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    })
    await new Promise<void>(resolve => setTimeout(resolve, 120))
    return html2canvas(captureRef.current, {
      scale,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
    })
  }, [])

  const handlePng = useCallback(async () => {
    if (order.length === 0) return
    setSaving(true)
    try {
      const canvas = await capture(3)
      const link = document.createElement('a')
      link.download = `1D1P_${viewYear}년${viewMonth + 1}월.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
      onClose()
    } catch (e) {
      console.error(e)
    } finally {
      setSaving(false)
    }
  }, [order.length, capture, viewYear, viewMonth, onClose])

  const handlePdf = useCallback(async () => {
    if (order.length === 0) return
    setSaving(true)
    try {
      const canvas = await capture(2)
      const pdf = new jsPDF({
        orientation: canvas.width >= canvas.height ? 'l' : 'p',
        unit: 'mm',
        format: 'a4',
      })
      const imgData = canvas.toDataURL('image/png', 1.0)
      const margin = 10
      const pdfPageW = pdf.internal.pageSize.getWidth() - 2 * margin
      const pdfPageH = pdf.internal.pageSize.getHeight() - 2 * margin
      const props = pdf.getImageProperties(imgData)
      const scale = Math.min(pdfPageW / props.width, pdfPageH / props.height)
      const w = props.width * scale
      const h = props.height * scale
      const x = margin + (pdfPageW - w) / 2
      const y = margin + (pdfPageH - h) / 2
      pdf.addImage(imgData, 'PNG', x, y, w, h)
      pdf.save(`1D1P_${viewYear}년${viewMonth + 1}월.pdf`)
      onClose()
    } catch (e) {
      console.error(e)
    } finally {
      setSaving(false)
    }
  }, [order.length, capture, viewYear, viewMonth, onClose])

  const handleShare = useCallback(async () => {
    if (order.length === 0) return
    if (!('share' in navigator)) {
      alert('이 브라우저는 공유 기능을 지원하지 않습니다.')
      return
    }
    setSaving(true)
    try {
      const canvas = await capture(3)
      canvas.toBlob(async (blob) => {
        if (!blob) throw new Error('Failed to create blob')
        const file = new File(
          [blob],
          `1D1P_${viewYear}년${viewMonth + 1}월.png`,
          { type: 'image/png' }
        )
        await navigator.share({
          title: `1D1P - ${viewYear}년 ${MONTH_KO[viewMonth]}`,
          text: '나의 일일 사진 기록 1D1P',
          files: [file],
        })
      })
    } catch (e) {
      if (e instanceof Error && e.name !== 'AbortError') {
        console.error(e)
      }
    } finally {
      setSaving(false)
    }
  }, [order.length, capture, viewYear, viewMonth])

  if (!open) return null

  const entryByKey = Object.fromEntries(entries.map(e => [e.key, e])) as Record<
    string,
    MonthEntry
  >

  // 그리드 슬롯: 선택된 사진 + 빈 슬롯
  const gridSlots: (MonthEntry | null)[] = Array.from({ length: maxPhotos }, (_, i) => {
    const key = order[i]
    return key ? (entryByKey[key] ?? null) : null
  })

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-modal-title"
      onClick={e => e.target === e.currentTarget && !saving && onClose()}
    >
      <div className={styles.panel}>
        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          disabled={saving}
          aria-label="닫기"
        >
          ×
        </button>

        <div className={styles.head}>
          <h2 id="print-modal-title" className={styles.title}>
            내보내기
          </h2>
          <p className={styles.subtitle}>
            {viewYear}년 {MONTH_KO[viewMonth]} · 그리드를 선택하고 사진을 순서대로 고르세요
          </p>
        </div>

        <div className={styles.body}>

          {/* 그리드 선택 */}
          <p className={styles.sectionLabel}>그리드</p>
          <div className={styles.gridInputRow}>
            <div className={styles.gridInputGroup}>
              <label className={styles.gridInputLabel}>가로</label>
              <div className={styles.gridStepper}>
                <button
                  type="button"
                  className={styles.stepperBtn}
                  onClick={() => setCols(c => Math.max(MIN_GRID, c - 1))}
                  disabled={saving || cols <= MIN_GRID}
                >−</button>
                <span className={styles.stepperVal}>{cols}</span>
                <button
                  type="button"
                  className={styles.stepperBtn}
                  onClick={() => setCols(c => Math.min(MAX_GRID, c + 1))}
                  disabled={saving || cols >= MAX_GRID}
                >+</button>
              </div>
            </div>
            <span className={styles.gridTimes}>×</span>
            <div className={styles.gridInputGroup}>
              <label className={styles.gridInputLabel}>세로</label>
              <div className={styles.gridStepper}>
                <button
                  type="button"
                  className={styles.stepperBtn}
                  onClick={() => setRows(r => Math.max(MIN_GRID, r - 1))}
                  disabled={saving || rows <= MIN_GRID}
                >−</button>
                <span className={styles.stepperVal}>{rows}</span>
                <button
                  type="button"
                  className={styles.stepperBtn}
                  onClick={() => setRows(r => Math.min(MAX_GRID, r + 1))}
                  disabled={saving || rows >= MAX_GRID}
                >+</button>
              </div>
            </div>
            <span className={styles.gridResult}>= {maxPhotos}장</span>
          </div>

          {/* 사진 선택 */}
          <p className={`${styles.sectionLabel} ${styles.sectionLabelSpaced}`}>사진 선택</p>
          {entries.length === 0 ? (
            <p className={styles.emptyMonth}>이번 달에 저장된 사진이 없습니다.</p>
          ) : (
            <>
              <p className={styles.hint}>
                {order.length}/{maxPhotos}장 선택됨 · 탭하면 선택/해제
              </p>
              <div className={styles.thumbGrid}>
                {entries.map(({ key, url, day }) => {
                  const rank = order.indexOf(key)
                  const selected = rank >= 0
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`${styles.thumbWrap} ${selected ? styles.selected : ''}`}
                      onClick={() => toggleKey(key)}
                      disabled={saving}
                    >
                      <img src={url} alt="" />
                      <span className={styles.thumbDay}>{day}일</span>
                      {selected && (
                        <span className={styles.orderBadge}>{rank + 1}</span>
                      )}
                    </button>
                  )
                })}
              </div>
            </>
          )}

          {/* 필터 */}
          <p className={`${styles.sectionLabel} ${styles.sectionLabelSpaced}`}>필터</p>
          <div className={styles.radioBlock}>
            <label className={styles.radioLabel}>
              <input
                type="radio"
                name="print-filter"
                checked={photoFilter === 'color'}
                onChange={() => setPhotoFilter('color')}
                disabled={saving}
              />
              컬러
            </label>
            <label className={styles.radioLabel}>
              <input
                type="radio"
                name="print-filter"
                checked={photoFilter === 'grayscale'}
                onChange={() => setPhotoFilter('grayscale')}
                disabled={saving}
              />
              흑백
            </label>
          </div>

          {/* 프레임 */}
          <p className={`${styles.sectionLabel} ${styles.sectionLabelSpaced}`}>프레임</p>
          <div className={styles.radioBlock}>
            <label className={styles.radioLabel}>
              <input
                type="radio"
                name="print-frame"
                checked={frame === 'none'}
                onChange={() => setFrame('none')}
                disabled={saving}
              />
              없음
            </label>
            <label className={styles.radioLabel}>
              <input
                type="radio"
                name="print-frame"
                checked={frame === 'thin'}
                onChange={() => setFrame('thin')}
                disabled={saving}
              />
              얇은 프레임
            </label>
          </div>

          {/* 날짜 */}
          <p className={`${styles.sectionLabel} ${styles.sectionLabelSpaced}`}>날짜</p>
          <div className={styles.dateControls}>
            <label className={styles.radioLabel}>
              <input
                type="checkbox"
                checked={showDate}
                onChange={e => setShowDate(e.target.checked)}
                disabled={saving}
              />
              날짜 표시
            </label>
            {showDate && (
              <div className={styles.dateOptions}>
                <div className={styles.radioBlock}>
                  <label className={styles.radioLabel}>
                    <input
                      type="radio"
                      name="date-color"
                      checked={dateColor === 'white'}
                      onChange={() => setDateColor('white')}
                      disabled={saving}
                    />
                    화이트
                  </label>
                  <label className={styles.radioLabel}>
                    <input
                      type="radio"
                      name="date-color"
                      checked={dateColor === 'black'}
                      onChange={() => setDateColor('black')}
                      disabled={saving}
                    />
                    블랙
                  </label>
                </div>
                <div className={styles.positionPicker}>
                  {DATE_POSITIONS.map(pos => (
                    <button
                      key={pos}
                      type="button"
                      className={[
                        styles.positionDot,
                        datePosition === pos ? styles.positionDotActive : '',
                      ].join(' ')}
                      onClick={() => setDatePosition(pos)}
                      disabled={saving}
                      aria-label={pos}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 미리보기 */}
          <div className={styles.previewSection}>
            <p className={styles.previewLabel}>미리보기</p>
            <div className={styles.previewScroll}>
              {order.length === 0 ? (
                <div className={styles.previewPlaceholder}>
                  사진을 선택하면 미리보기가 표시됩니다.
                </div>
              ) : (
                <div className={styles.captureBox} ref={captureRef}>
                  <div
                    className={[
                      styles.photoGrid,
                      photoFilter === 'grayscale' ? styles.stripGrayscale : '',
                    ].join(' ')}
                    style={{
                      gridTemplateColumns: `repeat(${cols}, 1fr)`,
                      gridTemplateRows: `repeat(${rows}, 1fr)`,
                    }}
                  >
                    {gridSlots.map((entry, i) => (
                      <div
                        key={i}
                        className={[
                          styles.photoSlot,
                          frame === 'thin' ? styles.slotFramed : '',
                        ].join(' ')}
                      >
                        {entry ? (
                          <>
                            <img src={entry.url} alt="" />
                            {showDate && (
                              <span
                                className={styles.dateLabel}
                                style={{
                                  ...getDateStyle(datePosition),
                                  color: dateColor === 'white' ? '#fff' : '#111',
                                  textShadow: dateColor === 'white'
                                    ? '0 1px 3px rgba(0,0,0,0.5)'
                                    : '0 1px 3px rgba(255,255,255,0.5)',
                                }}
                              >
                                {entry.day}
                              </span>
                            )}
                          </>
                        ) : (
                          <div className={styles.emptySlot} />
                        )}
                      </div>
                    ))}
                  </div>
                  <p className={styles.footerBrand}>1D1P</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={styles.footer}>
          <button
            type="button"
            className={styles.btnGhost}
            onClick={onClose}
            disabled={saving}
          >
            닫기
          </button>
          {'share' in navigator && (
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={handleShare}
              disabled={saving || order.length === 0 || entries.length === 0}
              title="Instagram, 블로그 등으로 공유"
            >
              {saving ? '공유 중…' : '공유'}
            </button>
          )}
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={handlePdf}
            disabled={saving || order.length === 0 || entries.length === 0}
          >
            {saving ? '저장 중…' : 'PDF'}
          </button>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={handlePng}
            disabled={saving || order.length === 0 || entries.length === 0}
          >
            {saving ? '저장 중…' : '이미지 저장'}
          </button>
        </div>
      </div>
    </div>
  )
}
