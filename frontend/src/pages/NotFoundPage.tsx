import { LitPlace } from '../components/garage/LitPlace'
import { ButtonLink } from '../components/ui/Button'

/** An empty place with a bad lamp. It tries to go on again twice, and then it stays off. */
export function NotFoundPage() {
  return (
    <section className="scene -mt-8 grid justify-items-center gap-3.5 text-center">
      <title>There is no page here · Motorcycle Rental</title>
      <LitPlace isScene lamp="failing" className="h-72 w-full sm:h-100" />
      <h1 className="px-4 text-3xl text-balance sm:text-[2.875rem]">There is no page here</h1>
      <p className="px-4 text-muted">The address may be mistyped, or the page may have moved.</p>
      <div className="mt-4">
        <ButtonLink to="/" size="lg">
          Go to the start page
        </ButtonLink>
      </div>
    </section>
  )
}
