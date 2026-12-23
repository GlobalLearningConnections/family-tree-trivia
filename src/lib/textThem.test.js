import { describe, it, expect } from 'vitest'
import { groupText, joinWords, numberOf, systemOf, withLink } from './textThem.js'

describe('a group text', () => {
  const two = ['+14165550101', '4165550102']
  it('is written the way each system wants it', () => {
    expect(groupText(two, 'Hi & hello', 'ios')).toBe('sms://open?addresses=+14165550101,4165550102&body=Hi%20%26%20hello')
    expect(groupText(two, 'Hi', 'mac')).toBe('sms://open?addresses=+14165550101,4165550102&body=Hi')
    expect(groupText(two, 'Hi', 'android')).toBe('sms:+14165550101,4165550102?body=Hi')
    expect(groupText(['555 0101', '555 0101'].map(p => numberOf({ phone: p })), 'Hi', 'ios')).toBe('sms:5550101?&body=Hi')
  })
  it('leaves out what isn’t a phone number', () => {
    expect(numberOf({ phone: '(416) 555-0101' })).toBe('4165550101')
    expect(numberOf({ phone: 'ask mum' })).toBe(null)
    expect(numberOf({})).toBe(null)
  })
  it('knows which system it’s on', () => {
    expect(systemOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe('mac')
    expect(systemOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe('ios')
    expect(systemOf('Mozilla/5.0 (Linux; Android 16)', 5)).toBe('android')
    expect(systemOf('Mozilla/5.0 (Windows NT 10.0)', 0)).toBe('other')
  })
  it('always ends with the join link, once', () => {
    const link = 'https://x.test/#/play/ABCDE'
    expect(withLink('Hurry up! ', link)).toBe(`Hurry up! ${link}`)
    expect(withLink(`Here: ${link} see you`, link)).toBe(`Here: ${link} see you`)
    expect(withLink('', link)).toBe(link)
    expect(joinWords({ family: 'Winterberry' })).toMatch(/^We’re starting the Winterberry/)
  })
})
