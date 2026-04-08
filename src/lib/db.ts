const DB_NAME = '1d1p_db'
const DB_VERSION = 1
const STORE = 'photos'

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function getAllPhotos(): Promise<Record<string, string>> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const store = tx.objectStore(STORE)
    const result: Record<string, string> = {}
    const req = store.openCursor()
    req.onsuccess = () => {
      const cursor = req.result
      if (cursor) {
        result[cursor.key as string] = cursor.value as string
        cursor.continue()
      } else {
        resolve(result)
      }
    }
    req.onerror = () => reject(req.error)
  })
}

export async function putPhoto(key: string, dataUrl: string): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(dataUrl, key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function removePhoto(key: string): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).delete(key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

/** localStorage에 남아있는 구버전 데이터를 IndexedDB로 한 번만 이전 */
export async function migrateFromLocalStorage(): Promise<void> {
  const OLD_KEY = '1d1p_photos'
  const raw = localStorage.getItem(OLD_KEY)
  if (!raw) return
  try {
    const data: Record<string, string> = JSON.parse(raw)
    for (const [k, v] of Object.entries(data)) {
      await putPhoto(k, v)
    }
    localStorage.removeItem(OLD_KEY)
  } catch {
    // 파싱 실패해도 무시
  }
}
