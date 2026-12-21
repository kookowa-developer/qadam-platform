import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono, Space_Grotesk } from 'next/font/google'
import { Providers } from '@/components/providers'
import './globals.css'

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-inter',
  display: 'swap',
})

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
})

const title = "QADAM — AI qo'ng'iroq firibgarligini aniqlash"
const description =
  "QADAM — O'zbekiston uchun on-device AI qo'ng'iroq firibgarligini aniqlash platformasi. Raqamni tekshiring, suhbatni brauzeringiz ichida tahlil qiling va xavf bahosini oling."

export const metadata: Metadata = {
  metadataBase: new URL('https://qadam.example'),
  title: {
    default: title,
    template: '%s · QADAM',
  },
  description,
  applicationName: 'QADAM',
  keywords: [
    "qo'ng'iroq firibgarligi",
    'firibgarlik',
    'AI himoya',
    'on-device AI',
    "O'zbekiston",
    'кибербезопасность',
    'phone fraud detection',
    'privacy',
  ],
  authors: [{ name: 'QADAM' }],
  openGraph: {
    title,
    description,
    siteName: 'QADAM',
    locale: 'uz_UZ',
    type: 'website',
    url: '/',
    images: [
      {
        url: '/og.jpg',
        width: 1200,
        height: 630,
        alt: "QADAM — AI qo'ng'iroq firibgarligini aniqlash",
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: ['/og.jpg'],
  },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: '/apple-icon.png',
  },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'dark',
  themeColor: '#05080F',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="uz" data-scroll-behavior="smooth" className="dark bg-background">
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} min-h-screen bg-background font-sans text-foreground antialiased`}
      >
        <Providers>{children}</Providers>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
