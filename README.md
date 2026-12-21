# QADAM — AI qo'ng'iroq firibgarligini aniqlash platformasi

QADAM — O'zbekiston foydalanuvchilari uchun yaratilgan qo'ng'iroq firibgarligiga qarshi himoya vositasi. Dastur raqamni ma'lumotlar bazasi bilan solishtiradi, suhbat matnini brauzerning o'zida (on-device) tahlil qiladi va bir soniyadan kamroq vaqt ichida 0–100 gacha xavf bahosini beradi. **Audio hech qachon qurilmadan chiqmaydi.**

## Asosiy imkoniyatlar

- **Raqamni tekshirish** — firibgar va ishonchli raqamlar bazasi bilan solishtirish, xavf bahosi, sabablar va tavsiya.
- **Jonli tahlil** — mikrofon yoki matn orqali suhbatni real vaqtda tahlil qilish: kalit so'zlar, bosim darajasi, aniqlangan firibgarlik turi. Brauzer imkon bersa `SpeechRecognition` orqali nutqni matnga o'giradi.
- **Kiruvchi qo'ng'iroq ogohlantirishi** — xavfli raqam aniqlanganda to'liq ekranli ogohlantirish oynasi.
- **Tarix** — barcha tekshiruvlar, qidiruv, daraja va sana bo'yicha filtrlar, CSV eksport, bittalab yoki to'liq o'chirish.
- **Firibgarlar bazasi** — qidiruv, holat filtrlari va admin tasdiqlashiga yuboriladigan shikoyat formasi.
- **Admin panel** — foydalanuvchi shikoyatlarini tasdiqlash yoki rad etish.
- **Sozlamalar** — til (o'zbek, rus, ingliz), ovozli boshqaruv, ixtiyoriy server tahlili, bildirishnomalar, barcha mahalliy ma'lumotlarni o'chirish.
- **Ovozli yordamchi** — "raqamni tekshir", "tarix", "bosh sahifa", "sozlamalar" kabi buyruqlar.

## Texnologiyalar

- [Next.js 16](https://nextjs.org) (App Router) va React 19
- TypeScript
- Tailwind CSS v4
- shadcn/ui + Base UI, Radix Icons (lucide-react)
- Framer Motion
- Recharts
- Sonner, React Hook Form, Zod
- Vitest (tahlil va yordamchi funksiyalar uchun testlar)

## Ishga tushirish

```bash
pnpm install
pnpm dev
```

Brauzerda [http://localhost:3000](http://localhost:3000) manzilini oching.

Production build:

```bash
pnpm build
pnpm start
```

Testlar:

```bash
pnpm test
```

## Demo hisoblar

Demo rejimda barcha ma'lumotlar faqat brauzerdagi `localStorage`da saqlanadi.

| Rol | Login | Parol |
| --- | --- | --- |
| Foydalanuvchi | `demo@qadam.uz` | `demo1234` |
| Administrator | `admin@qadam.uz` | `admin1234` |

Kirish sahifasidagi **"Demo hisob bilan kirish"** tugmasi orqali ham kirish mumkin.

## Maxfiylik

- Audio yozilmaydi va hech qayerda saqlanmaydi.
- Jonli tahlil to'liq brauzer ichida ishlaydi, internet talab qilinmaydi.
- **Server tahlili (ixtiyoriy)** yoqilganda faqat matn transkripti `/api/analyze` marshrutiga yuboriladi; server hech narsa saqlamaydi. Audio hech qachon yuborilmaydi.
- Raqamni tekshirish va baza funksiyalari demo ma'lumotlari asosida ishlaydi.

## Loyiha tuzilishi

```
app/                 # Landing, auth sahifalari, /app monitor paneli va /api/analyze
components/
  landing/           # Landing sahifa bo'limlari
  app/               # Panel ko'rinishlari (dashboard, tekshiruv, jonli tahlil, tarix, baza, admin)
  auth/              # Kirish / ro'yxatdan o'tish formalari
lib/
  analysis/          # Matn tahlili, signal aniqlash, server tahlili, xavf bahosi
  i18n/              # Uch tilli lug'atlar
  store.ts           # Demo ma'lumot qatlami (localStorage)
  speech.ts          # Web Speech API yordamchilari
tests/               # Vitest testlari
```

## Ogohlantirish

QADAM tomonidan berilgan xavf bahosi ehtimoliy baho bo'lib, moliyaviy yoki huquqiy kafolat bermaydi. Muhim qarorlar qabul qilishdan oldin har doim rasmiy manbalarga tayaning.
