import 'react'

declare module 'react' {
  interface CSSProperties {
    /** How long the lamps inside wait before they go on, so that things come one after the other. Used in theme.css. */
    '--wait'?: string
    /** How big one metre of the garage is. Used in components/garage. */
    '--metre'?: string
  }
}
