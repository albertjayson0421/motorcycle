import { createContext, useContext } from 'react'
import type { Schemas } from '../../api/client'

export type Shop = Schemas['Meta'] & {
  /** "45.00" becomes "$45.00". */
  money: (amount: string) => string
  /** A UTC time as the shop's clock shows it, such as "24 Dec 2026, 09:30". */
  dateTime: (time: string) => string
}

export const ShopContext = createContext<Shop | null>(null)

/** The shop's current date, and formatting in its currency and time zone. */
export function useShop(): Shop {
  const shop = useContext(ShopContext)
  if (!shop) {
    throw new Error('useShop only works inside <ShopProvider>.')
  }
  return shop
}
