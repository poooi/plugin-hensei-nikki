export const constSelector = (state: any) => state?.const
export const basicSelector = (state: any) => state?.info?.basic
export const fleetsSelector = (state: any) => state?.info?.fleets
export const shipsSelector = (state: any) => state?.info?.ships
export const equipsSelector = (state: any) => state?.info?.equips
export const extensionSelectorFactory = (key: string) => (state: any) =>
  state?.ext?.[key]?._
