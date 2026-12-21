import { useEffect, useState, useCallback } from 'react'
import { subscribe, loadGame, loadByToken, peek, peekInvite } from './store.js'

// Keeps a game's data fresh as it changes in any tab.
export function useGame(code) {
  const [data, setData] = useState(undefined)
  const load = useCallback(() => {
    const v = peek(code)
    if (v !== undefined) setData(v)
    else loadGame(code).then(setData)
  }, [code])
  useEffect(() => { loadGame(code).then(setData); return subscribe(load) }, [code, load])
  return data
}

export function useInvite(token) {
  const [data, setData] = useState(undefined)
  const load = useCallback(() => {
    const v = peekInvite(token)
    if (v !== undefined) setData(v)
    else loadByToken(token).then(setData)
  }, [token])
  useEffect(() => { loadByToken(token).then(setData); return subscribe(load) }, [token, load])
  return data
}

// Shrinks a photo to a small JPEG data URL so it's quick to save and show.
export function shrinkPhoto(file, max = 640) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(img.src)
      resolve(c.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = reject
    img.src = URL.createObjectURL(file)
  })
}

export function inviteUrl(token) {
  return `${location.origin}${location.pathname}#/me/${token}`
}
