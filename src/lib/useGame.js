import { useEffect, useState, useCallback } from 'react'
import { subscribe, loadGame, loadByToken, peek, peekInvite } from './store.js'
import { withBoarding, pickCaptain } from './teams.js'

// Teams as shown everywhere: a captain even on teams made before captains existed,
// and the names and order captains chose while boarding.
const boarded = d => {
  if (!d?.teams) return d
  const teams = d.teams.map(t => (t.captain && t.members.includes(t.captain) ? t : { ...t, captain: pickCaptain(t, d.players ?? []) }))
  return { ...d, teams: withBoarding(teams, d.live) }
}

// Keeps a game's data fresh as it changes in any tab.
export function useGame(code) {
  const [data, setData] = useState(undefined)
  const load = useCallback(() => {
    const v = peek(code)
    if (v !== undefined) setData(boarded(v))
    else loadGame(code).then(d => setData(boarded(d)))
  }, [code])
  useEffect(() => { loadGame(code).then(d => setData(boarded(d))); return subscribe(load) }, [code, load])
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
export async function shrinkPhoto(file, max = 640) {
  try { return await shrink(file, max) } catch (e) {
    // Most browsers can't open an iPhone's own photo format (HEIC). The converter is big,
    // so it's only fetched when somebody has one.
    if (!(await looksHeic(file))) throw e
    const { heicTo } = await import('heic-to')
    return shrink(await heicTo({ blob: file, type: 'image/jpeg', quality: 0.9 }), max)
  }
}
const HEIC = ['heic', 'heix', 'heim', 'heis', 'hevc', 'hevx', 'mif1', 'msf1']
const looksHeic = async file => {
  const head = String.fromCharCode(...new Uint8Array(await file.slice(4, 12).arrayBuffer()))
  return head.startsWith('ftyp') && HEIC.includes(head.slice(4))
}

function shrink(file, max) {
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
    img.onerror = e => { URL.revokeObjectURL(img.src); reject(e) }
    img.src = URL.createObjectURL(file)
  })
}

export function inviteUrl(token) {
  return `${location.origin}${location.pathname}#/me/${token}`
}
