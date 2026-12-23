import { describe, it, expect } from 'vitest'
import { IDEAS, ideasFor, written, addIdea, tidy, truthSlot } from './ideas.js'
import { QUESTIONS, answered, toAsk, birthdayFrom, birthdayParts, factToSave, tellOrder } from './ask.js'

const trip = IDEAS.story.list[0][1]
describe('suggestions', () => {
  it('start an empty story, swap an unfinished start, and never wipe out a story', () => {
    expect(addIdea('', trip)).toBe(trip)
    expect(addIdea(trip, 'I always say, ')).toBe('I always say, ')
    expect(addIdea('My cat ate the turkey.', trip)).toBe('My cat ate the turkey.\n' + trip)
    expect(addIdea('My cat ate the turkey.\n' + trip, 'I always say, ')).toBe('My cat ate the turkey.\nI always say, ')
  })
  it('an unfinished start is never saved as an answer', () => {
    expect(written(trip)).toBe(false)
    expect(factToSave('letter', { text: trip })).toBeNull()
    expect(factToSave('letter', { text: 'Mine.\n' + trip })).toEqual({ text: 'Mine.' })
    expect(factToSave('tale', { lines: ['I ski', 'I once met ', 'I fly'], fib: 2 })).toBeNull()
    expect(tidy(trip + 'we got lost')).toBe(trip + 'we got lost')
  })
  it('offer grown-up questions only to someone known to be an adult', () => {
    const said = (...a) => ideasFor(...a).list.map(i => i[1]).join(' ')
    for (const t of ['speeding tickets', 'first dates', 'first kiss']) {
      expect(said('number', '', true)).toContain(t)
      expect(said('number')).not.toContain(t)
    }
    expect(said('number')).toContain('Christmas cookies')
  })
  it('know a start we no longer offer is unfinished', () => {
    expect(written('One time in the kitchen, ')).toBe(false)
  })
  it('fill the first truth that is empty, and leave both alone when they are written', () => {
    expect(truthSlot(['', ''])).toBe(0)
    expect(truthSlot(['I ski', ''])).toBe(1)
    expect(truthSlot(['I once met ', 'I ski'])).toBe(0)
    expect(truthSlot(['I ski', 'I swim'])).toBe(-1)
  })
  it('use the name of someone we are remembering', () => {
    for (const k of ['truth', 'fib', 'number']) for (const [, t] of ideasFor(k, 'Rose').list) expect(t).toContain('Rose')
    for (const k of ['truth', 'fib']) for (const [, t] of ideasFor(k, 'Rose').list) expect(written(t, 'Rose')).toBe(false)
  })
})

describe('questions', () => {
  it('knows which are answered', () => {
    const p = { id: 'a', birthday: '1974-04-12', profile: { favSong: 'Silent Night' } }
    const subs = [{ id: 's', about: 'a', kind: 'letter', at: 1, data: { text: 'x' } }, { id: 't', about: 'b', kind: 'tale', at: 1 }]
    expect(QUESTIONS.map(q => answered(q, p, subs))).toEqual([true, false, true, true, false, false, false, false])
    expect(answered(QUESTIONS[0], { age: 0 }, [])).toBe(true)
  })
  it('leaves out what is already known, and keeps what they were asked before', () => {
    const ids = (...a) => toAsk(...a).map(x => x.q.id)
    expect(ids({ id: 'a' }, [])).toEqual(QUESTIONS.map(q => q.id))
    const p = { id: 'a', birthday: '1974-04-12', profile: { favMovie: 'Elf', babyPhoto: 'x' } }
    const subs = [{ id: 's', about: 'a', by: 'gm', kind: 'letter', at: 1 }]
    expect(ids(p, subs)).toEqual(['height', 'favourites', 'fib', 'number', 'globe'])
    expect(toAsk(p, subs)[1]).toMatchObject({ ask: ['favSong'], done: false })
    expect(ids({ id: 'a', age: '40' }, [])).not.toContain('birthday')
    expect(toAsk(p, subs, { birthday: ['birthday'] })[0]).toMatchObject({ done: true })
    expect(toAsk({ id: 'a', profile: { favMovie: 'Elf', favSong: 'Joy' } }, [], { favourites: ['favSong'] }).find(x => x.q.id === 'favourites')).toMatchObject({ ask: ['favSong'], done: true })
  })
  it('saves only real birthdays', () => {
    expect(birthdayFrom({ month: '4', day: '12', year: '1974' }, 2026)).toBe('1974-04-12')
    for (const b of [{ month: '2', day: '30', year: '2001' }, { month: '4', day: '12', year: '74' }, { month: '', day: '1', year: '2001' }, { month: '1', day: '1', year: '2027' }]) expect(birthdayFrom(b, 2026)).toBe('')
    expect(birthdayParts('1974-04-02')).toEqual({ month: '4', day: '2', year: '1974' })
  })
  it('shows the fib last wherever it was saved', () => {
    expect(tellOrder(0)).toEqual([1, 2, 0])
    expect(tellOrder(2)).toEqual([0, 1, 2])
  })
  it('a number answer can be zero', () => {
    expect(factToSave('number', { question: 'Q', answer: '0' })).toEqual({ question: 'Q', answer: '0' })
    expect(factToSave('number', { question: 'Q', answer: '' })).toBeNull()
  })
})
