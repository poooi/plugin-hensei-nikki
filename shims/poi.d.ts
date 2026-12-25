declare module 'views/components/etc/window-env' {
  import type { Context } from 'react'

  export const WindowEnv: Context<{ window: Window }>
}

declare module 'views/env-parts/i18next' {
  import type { i18n } from 'i18next'

  const i18nextInstance: i18n
  export default i18nextInstance
}

declare module 'views/components/etc/overlay' {
  export { Tooltip, Popover, Dialog, Alert } from '@blueprintjs/core'
}

declare module 'views/components/etc/icon' {
  import type { ComponentType } from 'react'

  export interface SlotitemIconProps {
    slotitemId?: number
    className?: string
    alt?: string
  }

  export const SlotitemIcon: ComponentType<SlotitemIconProps>
}

declare module 'views/create-store' {
  export interface PoiStore {
    dispatch: (action: any) => any
    getState: () => any
    subscribe: (listener: () => void) => () => void
  }

  export const store: PoiStore
}

declare module 'views/utils/selectors' {
  import type { APISlotItem } from 'kcsapi/api_get_member/require_info/response'
  import type { APIDeckPort } from 'kcsapi/api_port/port/response'
  import type { APIShip } from 'kcsapi/api_port/port/response'
  import type {
    APIMstShip,
    APIMstStype,
    APIMstSlotitem,
    APIMstSlotitemEquiptype,
  } from 'kcsapi/api_start2/getData/response'
  import type { Selector } from 'reselect'

  export interface Dictionary<T> {
    [index: string]: T
  }

  export interface IConstState {
    $equips?: Dictionary<APIMstSlotitem>
    $equipTypes?: Dictionary<APIMstSlotitemEquiptype>
    $ships?: Dictionary<APIMstShip>
    $shipTypes?: Dictionary<APIMstStype>
  }

  export interface IBasicInfo {
    api_level?: number
    api_member_id?: string | number
  }

  export interface IInfoState {
    basic?: IBasicInfo
    fleets?: APIDeckPort[]
    ships?: Dictionary<APIShip>
    equips?: Dictionary<APISlotItem>
  }

  export interface IState {
    const?: IConstState
    info?: IInfoState
    config?: any
    ext?: Dictionary<{ _?: any }>
  }

  export const constSelector: Selector<IState, IConstState | undefined, []>
  export const basicSelector: Selector<IState, IBasicInfo | undefined, []>
  export const fleetsSelector: Selector<IState, APIDeckPort[] | undefined, []>
  export const shipsSelector: Selector<
    IState,
    Dictionary<APIShip> | undefined,
    []
  >
  export const equipsSelector: Selector<
    IState,
    Dictionary<APISlotItem> | undefined,
    []
  >
  export const extensionSelectorFactory: (
    key: string,
  ) => Selector<IState, any, []>
}

declare module 'electron' {
  export interface OpenDialogReturnValue {
    canceled: boolean
    filePaths: string[]
  }
  export interface SaveDialogReturnValue {
    canceled: boolean
    filePath?: string
  }
  export interface DialogLike {
    showOpenDialog?: (
      options: any,
    ) => Promise<OpenDialogReturnValue> | string[] | undefined
    showOpenDialogSync?: (options: any) => string[] | undefined
    showSaveDialog?: (
      options: any,
    ) => Promise<SaveDialogReturnValue> | string | undefined
    showSaveDialogSync?: (options: any) => string | undefined
  }
  export const ipcRenderer:
    | {
        invoke: (channel: string, ...args: any[]) => Promise<any>
      }
    | undefined
  export const clipboard:
    | {
        writeText: (text: string) => void
      }
    | undefined
  export const shell:
    | {
        openExternal: (url: string) => Promise<void> | void
      }
    | undefined
  export const remote:
    | {
        dialog?: DialogLike
        clipboard?: {
          writeText: (text: string) => Promise<void> | void
          readText?: () => Promise<string> | string
        }
        getCurrentWindow?: () => any
        require?: (moduleName: string) => any
      }
    | undefined
}
