// When things happen in the sweet shop, in ms from the start of each screen. The moves
// themselves are in shop.css, on the same clock.
export const DOOR_AT = 4000 // the shop door opens and its bell rings
export const HELLO_AT = 12400 // Miss Puff says welcome, once Father Christmas has explained the round
export const WALK_AT = 17400 // she sets off for her sign
export const ARRIVE_MS = 21500 // the sign is down: ready for the first question
export const TURN_AT = 600 // in a question, the prices start turning into words

// "Aunt Lily asks: How many…?" goes on the sign as who's asking, then the question.
export function signWords(q) {
  const m = /^(.+? asks|Remembering .+?): (.+)$/s.exec(q.prompt)
  return {
    kicker: q.remembering ? `In loving memory of ${q.remembering.join(' and ')}` : m ? `${m[1]}…` : '',
    text: m ? m[2] : q.prompt,
  }
}
