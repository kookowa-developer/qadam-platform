import { describe, expect, it } from 'vitest'
import {
  extractPhoneFromSpeech,
  fuzzyIncludes,
  levenshtein,
  normalizeSpeech,
  parseVoiceCommand,
} from '@/lib/voiceCommands'

describe('normalizeSpeech', () => {
  it('lowercases and removes punctuation', () => {
    expect(normalizeSpeech("  Ro'yxatdan O'TISH! ")).toBe("ro'yxatdan o'tish")
  })

  it('unifies apostrophe variants', () => {
    expect(normalizeSpeech('To\u2019qson O\u02bbg\u2019lon')).toBe("to'qson o'g'lon")
  })

  it('transliterates Uzbek Cyrillic letters', () => {
    expect(normalizeSpeech('Тўқсон').includes("to'qson")).toBe(true)
  })
})

describe('levenshtein and fuzzyIncludes', () => {
  it('computes edit distance', () => {
    expect(levenshtein('kirish', 'kirish')).toBe(0)
    expect(levenshtein('kirish', 'kirsh')).toBe(1)
    expect(levenshtein('', 'abc')).toBe(3)
  })

  it('accepts small typos for long phrases', () => {
    expect(fuzzyIncludes('iltimos kirsh', 'kirish')).toBe(true)
    expect(fuzzyIncludes('sozlamlar', 'sozlamalar')).toBe(true)
    expect(fuzzyIncludes('dashbord', 'dashboard')).toBe(true)
  })

  it('requires exact whole words for short phrases', () => {
    expect(fuzzyIncludes('laptop', 'top')).toBe(false)
    expect(fuzzyIncludes('go top now', 'top')).toBe(true)
    expect(fuzzyIncludes('downtown', 'down')).toBe(false)
    expect(fuzzyIncludes('scroll down', 'down')).toBe(true)
  })
})

describe('parseVoiceCommand in three languages', () => {
  it('recognizes login commands', () => {
    expect(parseVoiceCommand('kirish')).toEqual({ type: 'login' })
    expect(parseVoiceCommand('Kirsin')).toEqual({ type: 'login' })
    expect(parseVoiceCommand('login')).toEqual({ type: 'login' })
    expect(parseVoiceCommand('sign in')).toEqual({ type: 'login' })
    expect(parseVoiceCommand('вход')).toEqual({ type: 'login' })
    expect(parseVoiceCommand('Войти пожалуйста')).toEqual({ type: 'login' })
  })

  it('recognizes registration commands', () => {
    expect(parseVoiceCommand("ro'yxatdan o'tish")).toEqual({ type: 'register' })
    expect(parseVoiceCommand('registratsiya')).toEqual({ type: 'register' })
    expect(parseVoiceCommand('sign up')).toEqual({ type: 'register' })
    expect(parseVoiceCommand('регистрация')).toEqual({ type: 'register' })
  })

  it('recognizes logout commands', () => {
    expect(parseVoiceCommand('chiqish')).toEqual({ type: 'logout' })
    expect(parseVoiceCommand('logout')).toEqual({ type: 'logout' })
    expect(parseVoiceCommand('выйти')).toEqual({ type: 'logout' })
  })

  it('recognizes navigation commands', () => {
    expect(parseVoiceCommand('bosh sahifa')).toEqual({ type: 'navigate', target: 'home' })
    expect(parseVoiceCommand('dashboard')).toEqual({ type: 'navigate', target: 'dashboard' })
    expect(parseVoiceCommand('tekshirish')).toEqual({ type: 'navigate', target: 'check' })
    expect(parseVoiceCommand('tarix')).toEqual({ type: 'navigate', target: 'history' })
    expect(parseVoiceCommand("bazani ko'rish")).toEqual({ type: 'navigate', target: 'database' })
    expect(parseVoiceCommand('sozlamalar')).toEqual({ type: 'navigate', target: 'settings' })
    expect(parseVoiceCommand('история')).toEqual({ type: 'navigate', target: 'history' })
    expect(parseVoiceCommand('settings')).toEqual({ type: 'navigate', target: 'settings' })
  })

  it('recognizes scrolling commands', () => {
    expect(parseVoiceCommand('tepaga')).toEqual({ type: 'scroll', direction: 'up' })
    expect(parseVoiceCommand('pastga')).toEqual({ type: 'scroll', direction: 'down' })
    expect(parseVoiceCommand('top')).toEqual({ type: 'scroll', direction: 'up' })
    expect(parseVoiceCommand('scroll down')).toEqual({ type: 'scroll', direction: 'down' })
    expect(parseVoiceCommand('наверх')).toEqual({ type: 'scroll', direction: 'up' })
    expect(parseVoiceCommand('вниз')).toEqual({ type: 'scroll', direction: 'down' })
  })

  it('recognizes video commands', () => {
    expect(parseVoiceCommand('video')).toEqual({ type: 'video', action: 'play' })
    expect(parseVoiceCommand("videoni ko'rsat")).toEqual({ type: 'video', action: 'play' })
    expect(parseVoiceCommand("videoni to'xtat")).toEqual({ type: 'video', action: 'pause' })
    expect(parseVoiceCommand('stop')).toEqual({ type: 'video', action: 'pause' })
    expect(parseVoiceCommand('пауза')).toEqual({ type: 'video', action: 'pause' })
  })

  it('recognizes analysis commands', () => {
    expect(parseVoiceCommand('tahlil boshla')).toEqual({ type: 'analysis', action: 'start' })
    expect(parseVoiceCommand("tahlilni to'xtat")).toEqual({ type: 'analysis', action: 'stop' })
    expect(parseVoiceCommand('start analysis')).toEqual({ type: 'analysis', action: 'start' })
    expect(parseVoiceCommand('остановить анализ')).toEqual({ type: 'analysis', action: 'stop' })
  })

  it('recognizes language commands', () => {
    expect(parseVoiceCommand("til o'zbek")).toEqual({ type: 'language', lang: 'uz' })
    expect(parseVoiceCommand('ruscha')).toEqual({ type: 'language', lang: 'ru' })
    expect(parseVoiceCommand('inglizcha')).toEqual({ type: 'language', lang: 'en' })
    expect(parseVoiceCommand('русский язык')).toEqual({ type: 'language', lang: 'ru' })
    expect(parseVoiceCommand('english')).toEqual({ type: 'language', lang: 'en' })
  })

  it('recognizes the help command', () => {
    expect(parseVoiceCommand('yordam')).toEqual({ type: 'help' })
    expect(parseVoiceCommand('help')).toEqual({ type: 'help' })
    expect(parseVoiceCommand('помощь')).toEqual({ type: 'help' })
  })

  it('tolerates small recognition errors', () => {
    expect(parseVoiceCommand('kirsh')).toEqual({ type: 'login' })
    expect(parseVoiceCommand('dashbord')).toEqual({ type: 'navigate', target: 'dashboard' })
    expect(parseVoiceCommand('sozlamlar')).toEqual({ type: 'navigate', target: 'settings' })
  })

  it('returns null for unrelated speech and for passwords', () => {
    expect(parseVoiceCommand('salom, bugun havo qanday')).toBeNull()
    expect(parseVoiceCommand('mening parolim 12345')).toBeNull()
    expect(parseVoiceCommand('')).toBeNull()
  })
})

describe('spoken phone numbers', () => {
  it('parses Uzbek number words', () => {
    const phone = extractPhoneFromSpeech(
      normalizeSpeech("to'qson to'qqiz sakkiz to'qson nol bir yuz yigirma uch to'rt besh olti yetti"),
    )
    expect(phone).toBe('+998901234567')
  })

  it('parses Russian number words', () => {
    const phone = extractPhoneFromSpeech(
      'девятьсот девяносто восемь девяносто ноль один два три четыре пять шесть семь',
    )
    expect(phone).toBe('+998901234567')
  })

  it('parses English digit words', () => {
    const phone = extractPhoneFromSpeech(normalizeSpeech('nine nine eight nine zero one two three four five six seven'))
    expect(phone).toBe('+998901234567')
  })

  it('parses plain digits and combination with words', () => {
    expect(extractPhoneFromSpeech(normalizeSpeech('+998 90 123 45 67'))).toBe('+998901234567')
    expect(extractPhoneFromSpeech(normalizeSpeech('998901234567'))).toBe('+998901234567')
    expect(extractPhoneFromSpeech(normalizeSpeech('to\'qson bir ikki uch to\'rt besh olti yetti sakkiz'))).toBe(
      '+998912345678',
    )
  })

  it('returns null when there are too few digits', () => {
    expect(extractPhoneFromSpeech(normalizeSpeech('bir ikki uch'))).toBeNull()
    expect(extractPhoneFromSpeech(normalizeSpeech('salom'))).toBeNull()
  })

  it('recognizes check commands with spoken phone numbers', () => {
    const uzCommand = parseVoiceCommand(
      "tekshir to'qson to'qqiz sakkiz to'qson nol bir ikki uch to'rt besh olti yetti",
    )
    expect(uzCommand).toEqual({ type: 'checkNumber', phone: '+998901234567' })

    const ruCommand = parseVoiceCommand(
      'проверь девятьсот девяносто восемь девяносто ноль один два три четыре пять шесть семь',
    )
    expect(ruCommand).toEqual({ type: 'checkNumber', phone: '+998901234567' })

    const enCommand = parseVoiceCommand('check nine nine eight nine zero one two three four five six seven')
    expect(enCommand).toEqual({ type: 'checkNumber', phone: '+998901234567' })

    const digitsCommand = parseVoiceCommand('tekshir +998 90 123 45 67')
    expect(digitsCommand).toEqual({ type: 'checkNumber', phone: '+998901234567' })

    const ruDigits = parseVoiceCommand('проверь 998901234567')
    expect(ruDigits).toEqual({ type: 'checkNumber', phone: '+998901234567' })
  })

  it('does not run a number check without a trigger word', () => {
    const command = parseVoiceCommand('nine nine eight nine zero one two three four five six seven')
    expect(command).toBeNull()
  })
})
