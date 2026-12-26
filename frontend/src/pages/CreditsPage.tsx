import type { ReactNode } from 'react'
import { PageHeader } from '../components/ui/PageHeader'
import { licenceUrl, modelCredits, photoCredits, type Credit } from '../features/motorcycles/credits'

/** Who made the photos and the 3D models. Their licences ask for this page. */
export function CreditsPage() {
  return (
    <>
      <title>Picture credits · Motorcycle Rental</title>
      <PageHeader title="Picture credits" description="The people whose photos and 3D models this app uses." />
      <Credits title="Photos" credits={photoCredits}>
        They show the same models as the ones for rent, but not the shop's own motorcycles. The year, the colour and the version can
        differ. We removed the background and some small things behind the motorcycles, and fitted the light to the garage. Each changed
        photo has the same licence as its original.
      </Credits>
      <Credits title="3D models" credits={modelCredits}>
        They show a type of motorcycle and no certain model. We made the files smaller and changed some colours and small parts. The cases
        of the touring motorcycle are ours.
      </Credits>
    </>
  )
}

function Credits({ title, credits, children }: { title: string; credits: Credit[]; children: ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-3.5 border-t border-line pt-8">
      <h2 className="text-2xl">{title}</h2>
      <p className="max-w-prose text-muted">{children}</p>
      <ul className="mt-3 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {credits.map((credit) => (
          <li key={credit.url} className="wrap-anywhere">
            <p className="font-semibold">{credit.shows}</p>
            <div className="mt-0.5 text-[0.9375rem] break-keep text-muted">
              <p>
                <Source url={credit.url}>{credit.title}</Source>
              </p>
              <p>
                by&nbsp;{credit.maker},{' '}
                <span className="whitespace-nowrap">
                  <Source url={licenceUrl(credit.licence)}>{credit.licence}</Source>
                </span>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Source({ url, children }: { url: string | null; children: string }) {
  return url ? (
    <a href={url} className="link">
      {children}
    </a>
  ) : (
    children
  )
}
