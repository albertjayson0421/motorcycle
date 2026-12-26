type LoadingProps = {
  label?: string
}

/** Fills the space of content that is on its way: a lamp that glows a little, up and down. */
export function Loading({ label = 'Loading…' }: LoadingProps) {
  return (
    <output className="grid justify-items-center gap-5 px-4 py-20 text-muted">
      <span aria-hidden="true" className="h-1 w-32 animate-glow rounded-full bg-current text-lamp shadow-tube" />
      {label}
    </output>
  )
}
