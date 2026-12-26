import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { canShow3D } from './canShow3D'
import type { GarageProps } from './Garage'
import { GarageContext } from './sharedGarage'
import { Still } from './Still'

const Garage = lazy(() => import('./Garage'))

/** How long the 3D garage takes to come over the still picture, in milliseconds. */
const CHANGE = 500

/**
 * Keeps one garage for the whole app. Pages show it with `<GarageView>`. The next page gets the same garage, so nothing
 * is loaded twice and the camera can drive on from where it was. Nothing is loaded before the first page shows it.
 *
 * The 3D garage is some megabytes, so everybody gets a still picture first. When the 3D garage is complete, it comes softly
 * over the picture. Both have the same camera, so all that people see is that the motorcycles start to turn.
 */
export function GarageProvider({ children }: { children: ReactNode }) {
  const [garage, show] = useState<GarageProps | null>(null)
  const [hasFailed, setFailed] = useState(false)
  const [isLive, setLive] = useState(false)
  const [isAlone, setAlone] = useState(false)
  const [frame] = useState(() => {
    const element = document.createElement('div')
    element.className = 'absolute inset-0'
    return element
  })
  const shared = useMemo(() => ({ frame, show, hasFailed }), [frame, hasFailed])

  const goLive = useCallback(() => setLive(true), [])
  useEffect(() => {
    if (isLive) {
      const timer = setTimeout(() => setAlone(true), CHANGE)
      return () => clearTimeout(timer)
    }
  }, [isLive])

  return (
    <GarageContext value={shared}>
      {children}
      {garage
        ? createPortal(
            <>
              {isAlone && !hasFailed ? null : <Still {...garage} />}
              {canShow3D() && !hasFailed ? (
                <SafeGarage onFail={() => setFailed(true)}>
                  <Suspense>
                    <div
                      className={`absolute inset-0 transition-opacity ${isLive ? '' : 'opacity-0'}`}
                      style={{ transitionDuration: `${CHANGE}ms` }}
                    >
                      <Garage {...garage} isLive={isLive} onComplete={goLive} />
                    </div>
                  </Suspense>
                </SafeGarage>
              ) : null}
            </>,
            frame,
          )
        : null}
    </GarageContext>
  )
}

/** When a 3D file is missing or the graphics card gives up, the pages go on with the still picture. */
class SafeGarage extends Component<{ onFail: () => void; children: ReactNode }> {
  state = { hasFailed: false }
  static getDerivedStateFromError = () => ({ hasFailed: true })
  componentDidCatch = () => this.props.onFail()
  render = () => (this.state.hasFailed ? null : this.props.children)
}
