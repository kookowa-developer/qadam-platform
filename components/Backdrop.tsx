export function Backdrop({ variant = 'page' }: { variant?: 'page' | 'app' }) {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      <div className="absolute inset-0 bg-background" />
      <div
        className="bg-grid absolute inset-0"
        style={{
          maskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, black 20%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, black 20%, transparent 78%)',
        }}
      />
      <div className="bg-noise absolute inset-0" />
      <div
        className="animate-drift absolute -top-40 left-1/2 h-[560px] w-[900px] -translate-x-1/2 rounded-full opacity-70 blur-3xl"
        style={{
          background:
            'radial-gradient(closest-side, rgba(43, 143, 230, 0.32), rgba(34, 211, 238, 0.12) 55%, transparent 80%)',
        }}
      />
      {variant === 'page' && (
        <div
          className="animate-drift absolute -right-40 top-1/3 h-[440px] w-[520px] rounded-full opacity-50 blur-3xl"
          style={{
            animationDelay: '-6s',
            background: 'radial-gradient(closest-side, rgba(34, 211, 238, 0.2), transparent 75%)',
          }}
        />
      )}
      {variant === 'page' && (
        <div
          className="absolute bottom-0 left-0 h-72 w-full"
          style={{ background: 'linear-gradient(to top, rgba(5, 8, 15, 0.95), transparent)' }}
        />
      )}
    </div>
  )
}
