// Opens the host's own messages app with everything filled in. Nothing is ever sent from here.
// How to write to several people at once is different on every system: an iPhone (and a Mac)
// wants sms://open?addresses=, and Android wants the numbers with commas.
export const numberOf = p => {
  const n = (p?.phone ?? '').replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '')
  return n.replace(/\D/g, '').length >= 7 ? n : null
}

export function systemOf(ua = navigator.userAgent, touch = navigator.maxTouchPoints ?? 0) {
  if (/android/i.test(ua)) return 'android'
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && touch > 1)) return 'ios'
  return /macintosh|mac os x/i.test(ua) ? 'mac' : 'other'
}

export function groupText(numbers, text, system = systemOf()) {
  const to = [...new Set(numbers)], body = encodeURIComponent(text)
  if (system === 'android') return `sms:${to.join(',')}?body=${body}`
  return to.length > 1 ? `sms://open?addresses=${to.join(',')}&body=${body}` : `sms:${to[0]}?&body=${body}`
}

// The players' own link, the same as the code on the TV. It opens at picking a name.
export const joinLink = code => `${location.origin}${location.pathname}#/play/${code}`
export const joinWords = (game, starting = true) => `${starting ? `We’re starting the ${game.family} Christmas Village trivia!` : `The ${game.family} Christmas Village trivia is on!`} Tap this link, then tap your name:`
// The link goes on the end, and only once, even if the host pasted it into their own words.
export const withLink = (words, link) => { const w = words.trim(); return w.includes(link) ? w : `${w} ${link}`.trim() }
