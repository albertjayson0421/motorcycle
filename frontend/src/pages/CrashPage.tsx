import { LitPlace } from '../components/garage/LitPlace'
import { Button } from '../components/ui/Button'

/** Shown when a page itself breaks, so that nobody ends up looking at a white screen. The light is out. */
export function CrashPage() {
  return (
    <main className="grid min-h-svh content-center justify-items-center gap-3.5 px-4 py-16 text-center">
      <title>Something went wrong · Motorcycle Rental</title>
      <LitPlace isScene lamp="off" className="h-72 w-full sm:h-100" />
      <h1 className="text-3xl text-balance sm:text-[2.875rem]">Something went wrong on this page</h1>
      <p className="text-muted">Nothing you saved is lost.</p>
      <div className="mt-4">
        <Button size="lg" onClick={() => window.location.assign('/')}>
          Go to the start page
        </Button>
      </div>
    </main>
  )
}
