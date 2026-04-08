import { useState, useCallback, useEffect } from 'react'
import { getAllPhotos, putPhoto, removePhoto, migrateFromLocalStorage } from '../lib/db'

export type PhotoMap = Record<string, string>

export function usePhotos() {
  const [photos, setPhotos] = useState<PhotoMap>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    migrateFromLocalStorage()
      .then(() => getAllPhotos())
      .then(data => {
        setPhotos(data)
        setLoading(false)
      })
  }, [])

  const savePhoto = useCallback(async (dateKey: string, dataUrl: string) => {
    await putPhoto(dateKey, dataUrl)
    setPhotos(prev => ({ ...prev, [dateKey]: dataUrl }))
  }, [])

  const deletePhoto = useCallback(async (dateKey: string) => {
    await removePhoto(dateKey)
    setPhotos(prev => {
      const next = { ...prev }
      delete next[dateKey]
      return next
    })
  }, [])

  return { photos, savePhoto, deletePhoto, loading }
}

export function toDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function todayKey(): string {
  const d = new Date()
  return toDateKey(d.getFullYear(), d.getMonth(), d.getDate())
}
