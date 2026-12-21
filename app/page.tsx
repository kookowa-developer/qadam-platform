import { Backdrop } from '@/components/Backdrop'
import { DemoSection } from '@/components/landing/DemoSection'
import { Footer } from '@/components/landing/Footer'
import { Hero } from '@/components/landing/Hero'
import { HowItWorks } from '@/components/landing/HowItWorks'
import { Navbar } from '@/components/landing/Navbar'
import { PrivacyVault } from '@/components/landing/PrivacyVault'

export default function LandingPage() {
  return (
    <>
      <Backdrop variant="page" />
      <Navbar />
      <main>
        <Hero />
        <HowItWorks />
        <PrivacyVault />
        <DemoSection />
      </main>
      <Footer />
    </>
  )
}
