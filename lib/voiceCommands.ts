export type VoiceLanguage = 'uz' | 'ru' | 'en'

export type NavTarget = 'home' | 'dashboard' | 'check' | 'history' | 'database' | 'settings'

export type VoiceCommand =
  | { type: 'navigate'; target: NavTarget }
  | { type: 'login' }
  | { type: 'register' }
  | { type: 'logout' }
  | { type: 'scroll'; direction: 'up' | 'down' }
  | { type: 'video'; action: 'play' | 'pause' }
  | { type: 'checkNumber'; phone: string }
  | { type: 'analysis'; action: 'start' | 'stop' }
  | { type: 'language'; lang: VoiceLanguage }
  | { type: 'help' }

const UZBEK_CYRILLIC: Record<string, string> = {
  ў: "o'",
  ғ: "g'",
  қ: 'q',
  ҳ: 'h',
}

const FULL_CYRILLIC: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'yo',
  ж: 'j',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'x',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sh',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
}

/** Lowercases, unifies apostrophes, maps Uzbek Cyrillic letters and strips punctuation. Keeps Russian Cyrillic. */
function baseNormalize(input: string): string {
  let text = input.toLowerCase().replace(/[\u2018\u2019\u02bb\u02bc\u0060\u00b4\u2032]/g, "'")
  text = text.replace(/[ўғқҳ]/g, (char) => UZBEK_CYRILLIC[char] ?? char)
  text = text.replace(/[^\p{L}\p{N}'\s]/gu, ' ')
  return text.replace(/\s+/g, ' ').trim()
}

/**
 * Normalizes speech into lower-case Latin tokens with unified apostrophes.
 * Useful for matching Uzbek Latin commands against Uzbek Cyrillic speech.
 */
export function normalizeSpeech(input: string): string {
  return baseNormalize(input)
    .replace(/[\u0400-\u04FF]/g, (char) => FULL_CYRILLIC[char] ?? char)
    .replace(/\s+/g, ' ')
    .trim()
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (a.length === 0) return b.length
  if (b.length === 0) return a.length

  const previous = new Array<number>(b.length + 1)
  const current = new Array<number>(b.length + 1)
  for (let j = 0; j <= b.length; j += 1) previous[j] = j

  for (let i = 1; i <= a.length; i += 1) {
    current[0] = i
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost)
    }
    for (let j = 0; j <= b.length; j += 1) previous[j] = current[j]
  }
  return previous[b.length]
}

/** Exact substring match first, then a small Levenshtein tolerance over sliding word windows. */
export function fuzzyIncludes(haystack: string, phrase: string): boolean {
  const hay = baseNormalize(haystack)
  const target = baseNormalize(phrase)
  if (!hay || !target) return false
  if (target.length <= 4) return hay.split(' ').includes(target)
  if (hay.includes(target)) return true

  const words = hay.split(' ')
  const targetWords = target.split(' ')
  const size = targetWords.length
  if (size > words.length) return false
  const tolerance = target.length <= 7 ? 1 : 2

  for (let start = 0; start + size <= words.length; start += 1) {
    const window = words.slice(start, start + size).join(' ')
    if (levenshtein(window, target) <= tolerance) return true
  }
  return false
}

const UNIT_WORDS: Record<string, number> = {
  // Uzbek
  nol: 0,
  bir: 1,
  ikki: 2,
  uch: 3,
  "to'rt": 4,
  besh: 5,
  olti: 6,
  yetti: 7,
  sakkiz: 8,
  "to'qqiz": 9,
  // Russian
  ноль: 0,
  нуль: 0,
  один: 1,
  одна: 1,
  раз: 1,
  два: 2,
  две: 2,
  три: 3,
  четыре: 4,
  пять: 5,
  шесть: 6,
  семь: 7,
  восемь: 8,
  девять: 9,
  // English
  zero: 0,
  oh: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
}

const TENS_WORDS: Record<string, number> = {
  // Uzbek
  "o'n": 10,
  yigirma: 20,
  "o'ttiz": 30,
  qirq: 40,
  ellik: 50,
  oltmish: 60,
  yetmish: 70,
  sakson: 80,
  "to'qson": 90,
  // Russian
  десять: 10,
  одиннадцать: 11,
  двенадцать: 12,
  тринадцать: 13,
  четырнадцать: 14,
  пятнадцать: 15,
  шестнадцать: 16,
  семнадцать: 17,
  восемнадцать: 18,
  девятнадцать: 19,
  двадцать: 20,
  тридцать: 30,
  сорок: 40,
  пятьдесят: 50,
  шестьдесят: 60,
  семьдесят: 70,
  восемьдесят: 80,
  девяносто: 90,
  // English
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
}

const HUNDRED_WORDS: Record<string, number> = {
  // Russian hundreds
  сто: 100,
  двести: 200,
  триста: 300,
  четыреста: 400,
  пятьсот: 500,
  шестьсот: 600,
  семьсот: 700,
  восемьсот: 800,
  девятьсот: 900,
}

/** Multiplier hundred words: "bir yuz" = 100, "ikki yuz" = 200, "one hundred" = 100. */
const HUNDRED_MULTIPLIERS = new Set(['yuz', 'hundred'])

type TokenCategory = 'unit' | 'tens' | 'hundred' | 'multiplier'

function classifyToken(token: string): { category: TokenCategory; value: number } | null {
  if (HUNDRED_MULTIPLIERS.has(token)) return { category: 'multiplier', value: 100 }
  if (token in HUNDRED_WORDS) return { category: 'hundred', value: HUNDRED_WORDS[token] }
  if (token in TENS_WORDS) return { category: 'tens', value: TENS_WORDS[token] }
  if (token in UNIT_WORDS) return { category: 'unit', value: UNIT_WORDS[token] }
  return null
}

type GroupState = 'empty' | 'unit' | 'tens' | 'hundred' | 'hundredTens' | 'complete'

/**
 * Turns spoken Uzbek, Russian or English phone numbers into a normalized
 * +998XXXXXXXXX string. Plain digits and number words can be mixed.
 */
export function extractPhoneFromSpeech(normalized: string): string | null {
  const tokens = normalized.split(' ').filter(Boolean)
  let digits = ''
  let groupValue: number | null = null
  let state: GroupState = 'empty'

  const flush = () => {
    if (groupValue !== null) {
      digits += String(groupValue)
      groupValue = null
    }
    state = 'empty'
  }

  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      flush()
      digits += token
      continue
    }

    const info = classifyToken(token)
    if (!info) continue

    if (info.category === 'unit') {
      if (state === 'empty') {
        groupValue = info.value
        state = 'unit'
      } else if (state === 'unit') {
        flush()
        groupValue = info.value
        state = 'unit'
      } else if (state === 'tens') {
        groupValue = (groupValue ?? 0) + info.value
        state = 'complete'
      } else if (state === 'hundred' || state === 'hundredTens') {
        groupValue = (groupValue ?? 0) + info.value
        state = 'complete'
      } else {
        flush()
        groupValue = info.value
        state = 'unit'
      }
      continue
    }

    if (info.category === 'tens') {
      if (state === 'empty') {
        groupValue = info.value
        state = 'tens'
      } else if (state === 'hundred') {
        groupValue = (groupValue ?? 0) + info.value
        state = 'hundredTens'
      } else {
        flush()
        groupValue = info.value
        state = 'tens'
      }
      continue
    }

    if (info.category === 'multiplier') {
      if (state === 'unit' && groupValue !== null && groupValue >= 1 && groupValue <= 9) {
        groupValue *= 100
        state = 'hundred'
      } else if (state === 'empty') {
        groupValue = 100
        state = 'hundred'
      } else {
        flush()
        groupValue = 100
        state = 'hundred'
      }
      continue
    }

    // Explicit hundred words such as "девятьсот".
    if (state === 'empty') {
      groupValue = info.value
      state = 'hundred'
    } else {
      flush()
      groupValue = info.value
      state = 'hundred'
    }
  }
  flush()

  if (digits.length < 7) return null

  let national = digits
  if (national.length > 12 && national.startsWith('998')) national = national.slice(0, 12)
  if (national.length === 12 && national.startsWith('998')) return `+${national}`
  if (national.length === 10 && national.startsWith('8')) return `+998${national.slice(1)}`
  if (national.length === 9) return `+998${national}`
  return null
}

const PHRASES: Record<string, readonly string[]> = {
  analysisStop: ["tahlilni to'xtat", 'tahlilni toxtat', 'stop analysis', 'остановить анализ', 'останови анализ'],
  analysisStart: ['tahlil boshla', 'tahlilni boshlash', 'start analysis', 'начать анализ', 'запусти анализ'],
  videoPause: [
    "videoni to'xtat",
    'videoni toxtat',
    'stop video',
    'pause video',
    'pause',
    'stop',
    'пауза',
    'останови видео',
  ],
  videoPlay: ["video", "videoni ko'rsat", 'show video', 'play video', 'видео', 'включи видео'],
  languageUz: ["til o'zbek", "o'zbekcha", 'uzbek', 'uzbek language', 'узбекский', 'узбекский язык', 'переключи на узбекский'],
  languageRu: ['til ruscha', 'ruscha', 'rus tili', 'russian', 'russian language', 'русский', 'русский язык', 'переключи на русский'],
  languageEn: ['til inglizcha', 'inglizcha', 'ingliz tili', 'english', 'english language', 'английский', 'английский язык', 'переключи на английский'],
  help: ['yordam', 'help', 'помощь', 'справка'],
  scrollUp: ['tepaga', 'yuqoriga', 'scroll up', 'top', 'наверх', 'вверх'],
  scrollDown: ['pastga', 'quyiga', 'scroll down', 'down', 'вниз'],
  logout: ['chiqish', 'logout', 'log out', 'sign out', 'выйти', 'выход'],
  register: ["ro'yxatdan o'tish", 'royxatdan otish', 'registratsiya', 'sign up', 'register', 'регистрация', 'зарегистрироваться'],
  login: ['kirish', 'kirsin', 'login', 'log in', 'sign in', 'вход', 'войти'],
  navDashboard: ['dashboard', 'boshqaruv paneli', 'панель управления', 'дашборд'],
  navCheck: ['tekshirish', 'raqamni tekshirish', 'check number', 'проверка номера', 'проверить номер'],
  navHistory: ['tarix', 'history', 'история'],
  navDatabase: ["bazani ko'rish", 'bazani korish', 'bazani', 'baza', 'database', 'база', 'базу'],
  navSettings: ['sozlamalar', 'settings', 'настройки'],
  navHome: ['bosh sahifa', 'home', 'главная', 'главная страница'],
  checkTrigger: ['tekshir', 'check', 'проверь', 'проверить', 'проверка'],
}

/**
 * Parses a single spoken command. Returns null when nothing matches.
 */
function exactIncludes(haystack: string, phrase: string): boolean {
  const hay = baseNormalize(haystack)
  const target = baseNormalize(phrase)
  if (!hay || !target) return false
  if (target.length <= 4) return hay.split(' ').includes(target)
  return hay.includes(target)
}

export function parseVoiceCommand(transcript: string): VoiceCommand | null {
  const latin = normalizeSpeech(transcript)
  const cyrillic = baseNormalize(transcript)
  if (!latin) return null

  const variants = cyrillic !== latin ? [latin, cyrillic] : [latin]
  // Russian number words stay Cyrillic, Uzbek Cyrillic speech needs the Latin transliteration.
  const phone =
    extractPhoneFromSpeech(latin) ?? (cyrillic !== latin ? extractPhoneFromSpeech(cyrillic) : null)
  const match = (phrases: readonly string[], fuzzy: boolean): boolean =>
    phrases.some((phrase) => variants.some((variant) => (fuzzy ? fuzzyIncludes(variant, phrase) : exactIncludes(variant, phrase))))

  if (phone && (match(PHRASES.checkTrigger, false) || match(PHRASES.checkTrigger, true))) {
    return { type: 'checkNumber', phone }
  }

  const evaluate = (fuzzy: boolean): VoiceCommand | null => {
    const any = (phrases: readonly string[]) => match(phrases, fuzzy)

    if (any(PHRASES.analysisStop)) return { type: 'analysis', action: 'stop' }
    if (any(PHRASES.analysisStart)) return { type: 'analysis', action: 'start' }
    if (any(PHRASES.videoPause)) return { type: 'video', action: 'pause' }
    if (any(PHRASES.videoPlay)) return { type: 'video', action: 'play' }

    if (any(PHRASES.languageUz)) return { type: 'language', lang: 'uz' }
    if (any(PHRASES.languageRu)) return { type: 'language', lang: 'ru' }
    if (any(PHRASES.languageEn)) return { type: 'language', lang: 'en' }

    if (any(PHRASES.help)) return { type: 'help' }
    if (any(PHRASES.scrollUp)) return { type: 'scroll', direction: 'up' }
    if (any(PHRASES.scrollDown)) return { type: 'scroll', direction: 'down' }

    if (any(PHRASES.login)) return { type: 'login' }
    if (any(PHRASES.register)) return { type: 'register' }
    if (any(PHRASES.logout)) return { type: 'logout' }

    if (any(PHRASES.navDashboard)) return { type: 'navigate', target: 'dashboard' }
    if (any(PHRASES.navHistory)) return { type: 'navigate', target: 'history' }
    if (any(PHRASES.navDatabase)) return { type: 'navigate', target: 'database' }
    if (any(PHRASES.navSettings)) return { type: 'navigate', target: 'settings' }
    if (any(PHRASES.navCheck)) return { type: 'navigate', target: 'check' }
    if (any(PHRASES.navHome)) return { type: 'navigate', target: 'home' }

    return null
  }

  return evaluate(false) ?? evaluate(true)
}
