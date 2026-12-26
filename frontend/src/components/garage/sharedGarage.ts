import { createContext } from 'react'
import type { GarageProps } from './Garage'

type SharedGarage = {
  /** The element with the garage in it. It moves from page to page. */
  frame: HTMLElement
  show: (garage: GarageProps) => void
  /** Something went wrong in 3D, and everybody sees a still picture now. */
  hasFailed: boolean
}

export const GarageContext = createContext<SharedGarage | null>(null)
