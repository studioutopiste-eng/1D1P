import { useRef, useState, useCallback } from 'react'
import styles from './UploadModal.module.css'

interface Props {
  dateKey: string
  dateLabel: string
  existingPhoto: string | null
  onSave: (dataUrl: string) => void
  onDelete: () => void
  onClose: () => void
}

export function UploadModal({ dateLabel, existingPhoto, onSave, onDelete, onClose }: Props) {
  const [preview, setPreview] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = e => setPreview(e.target?.result as string)
    reader.readAsDataURL(file)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const handleSave = () => {
    if (preview) {
      onSave(preview)
      onClose()
    }
  }

  const handleDelete = () => {
    onDelete()
    onClose()
  }

  // 기존 사진이 있고 새 사진을 아직 고르지 않은 상태
  const showingExisting = !!existingPhoto && !preview

  return (
    <div className={styles.backdrop} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        <button className={styles.close} onClick={onClose}>×</button>
        <div className={styles.date}>{dateLabel}</div>

        {showingExisting ? (
          // 기존 사진 보기 모드
          <div className={styles.previewWrap}>
            <img src={existingPhoto} alt="기존 사진" className={styles.preview} />
            <button className={styles.reset} onClick={() => inputRef.current?.click()}>
              사진 교체
            </button>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className={styles.fileInput}
              onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
          </div>
        ) : preview ? (
          // 새 사진 미리보기 모드
          <div className={styles.previewWrap}>
            <img src={preview} alt="미리보기" className={styles.preview} />
            <button className={styles.reset} onClick={() => setPreview(null)}>다시 선택</button>
          </div>
        ) : (
          // 업로드 모드
          <div
            className={`${styles.dropZone} ${dragging ? styles.dragging : ''}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className={styles.fileInput}
              onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="1"/>
              <circle cx="8.5" cy="8.5" r="1.5"/>
              <polyline points="21 15 16 10 5 21"/>
            </svg>
            <p className={styles.dropText}>
              <strong>사진을 끌어다 놓거나</strong><br />
              클릭해서 선택하세요
            </p>
          </div>
        )}

        <div className={styles.actions}>
          {/* 삭제 버튼 — 기존 사진 있을 때만 표시 */}
          {existingPhoto && !preview && (
            confirmDelete ? (
              <div className={styles.deleteConfirm}>
                <span>정말 삭제할까요?</span>
                <button className={styles.deleteConfirmYes} onClick={handleDelete}>삭제</button>
                <button className={styles.cancel} onClick={() => setConfirmDelete(false)}>취소</button>
              </div>
            ) : (
              <button className={styles.deleteBtn} onClick={() => setConfirmDelete(true)}>
                삭제
              </button>
            )
          )}
          {!confirmDelete && (
            <>
              <button className={styles.cancel} onClick={onClose}>취소</button>
              <button
                className={styles.save}
                onClick={handleSave}
                disabled={!preview}
              >
                저장
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
