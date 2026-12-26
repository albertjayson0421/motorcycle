import { Button } from './Button'
import { EmptyState, type Look } from './EmptyState'

type ErrorStateProps = {
  message: string
  onRetry?: () => void
  look?: Look
}

/** Takes the place of content that couldn't be loaded. The lamp stays off. */
export function ErrorState({ message, onRetry, look }: ErrorStateProps) {
  return (
    <div role="alert">
      {look === 'page' && <title>This didn't load · Motorcycle Rental</title>}
      <EmptyState
        look={look}
        title={<span className="text-danger">This didn't load</span>}
        action={
          onRetry && (
            <Button variant="secondary" onClick={onRetry}>
              Try again
            </Button>
          )
        }
      >
        {message}
      </EmptyState>
    </div>
  )
}
