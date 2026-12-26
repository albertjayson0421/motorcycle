import type { ComponentProps } from 'react'
import { Link } from 'react-router'

type Look = {
  variant?: 'primary' | 'secondary' | 'danger'
  /** Use "lg" for the main action, which people often tap with one hand. */
  size?: 'md' | 'lg'
  /** Fill the width of the container. */
  block?: boolean
}

type ButtonProps = Look &
  Omit<ComponentProps<'button'>, 'className'> & {
    /** A line runs along the edge, and further clicks do nothing. */
    loading?: boolean
  }

type ButtonLinkProps = Look & Omit<ComponentProps<typeof Link>, 'className'>

const variants = {
  // The main button is a lamp. In the high contrast mode of the computer, there are no lamps, so it gets an edge there.
  primary: 'bg-lamp text-on-lamp shadow-button hover:shadow-button-hover forced-colors:border',
  secondary: 'border border-control bg-surface text-ink hover:bg-raised',
  danger: 'bg-danger text-on-lamp hover:brightness-110 forced-colors:border',
}

/** The line while people wait. A dark button gets light, and a bright one gets a shade that doesn't look like the end of the button. */
const lines = {
  primary: 'bg-on-lamp/50',
  secondary: 'bg-ink',
  danger: 'bg-on-lamp/50',
}

const sizes = {
  md: 'min-h-11 px-5 text-[0.9375rem]/5',
  lg: 'min-h-14 px-6 text-lg/6',
}

function classes({ variant = 'primary', size = 'md', block = false }: Look): string {
  return [
    'relative inline-flex cursor-pointer items-center justify-center gap-2 overflow-clip rounded-control py-2 text-center font-semibold',
    'transition not-aria-busy:active:translate-y-px disabled:cursor-not-allowed disabled:shadow-none disabled:not-aria-busy:opacity-50',
    'aria-busy:cursor-wait aria-busy:shadow-none',
    variants[variant],
    sizes[size],
    block ? 'w-full' : '',
  ].join(' ')
}

/** Does something on this page. Use ButtonLink to go to another page. */
export function Button({ variant = 'primary', size, block, loading = false, type = 'button', onClick, children, ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      // While it waits it isn't "disabled", because then the browser would take the keyboard focus away from it.
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      // Enter in a field also clicks the button of the form. So this keeps a form from being sent twice, too.
      onClick={loading ? (event) => event.preventDefault() : onClick}
      className={classes({ variant, size, block })}
    >
      {children}
      {loading && <span aria-hidden="true" className={`absolute inset-x-0 bottom-0 h-1 origin-left animate-run ${lines[variant]}`} />}
    </button>
  )
}

/** A link that looks like a button. */
export function ButtonLink({ variant, size, block, ...rest }: ButtonLinkProps) {
  return <Link {...rest} className={classes({ variant, size, block })} />
}
