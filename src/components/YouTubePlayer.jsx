import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'

// YouTube's own embedded player (IFrame Player API), shown whole and uncovered.
let apiReady
function loadApi() {
  if (apiReady) return apiReady
  apiReady = new Promise(res => {
    if (window.YT?.Player) return res(window.YT)
    const prev = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => { prev?.(); res(window.YT) }
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s)
  })
  return apiReady
}

// Give it key={videoId} so a new video starts fresh.
const YouTubePlayer = forwardRef(function YouTubePlayer({ id, end, onEnded, onBlocked, className }, ref) {
  const box = useRef(null), player = useRef(null)
  const [blocked, setBlocked] = useState(false)
  const cb = useRef({ onEnded, onBlocked })
  useEffect(() => { cb.current = { onEnded, onBlocked } })
  useImperativeHandle(ref, () => ({
    play: () => player.current?.playVideo?.(),
    pause: () => player.current?.pauseVideo?.(),
    time: () => player.current?.getCurrentTime?.() ?? 0,
  }))
  useEffect(() => {
    let dead = false
    loadApi().then(YT => {
      if (dead || !box.current) return
      const el = document.createElement('div'); box.current.replaceChildren(el)
      player.current = new YT.Player(el, {
        videoId: id, width: '100%', height: '100%',
        playerVars: { start: 0, ...(end ? { end } : {}), rel: 0, playsinline: 1 },
        events: {
          onStateChange: e => { if (e.data === 0) cb.current.onEnded?.() },
          onError: e => { if ([100, 101, 150].includes(e.data)) { setBlocked(true); cb.current.onBlocked?.() } },
        },
      })
    })
    return () => { dead = true; try { player.current?.destroy?.() } catch { /* already gone */ } player.current = null }
  }, [id, end])
  return (
    <div className={`yt-wrap ${className ?? ''}`}>
      <div className="yt-frame" ref={box} />
      {blocked && <div className="yt-blocked">This video can’t play inside the game. Use “Open song” instead.</div>}
    </div>
  )
})
export default YouTubePlayer
