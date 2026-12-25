import { Tab, Tabs, type TabId } from '@blueprintjs/core'
import React, { memo, useEffect, useMemo, useState } from 'react'
import styled from 'styled-components'

import type { EquipIndex, Fleet, FleetShip, ShipIndex } from '../../calc'
import { FleetDetails } from './fleet-details'
import { ShipCard } from './ship-card'

const FleetContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 8px;
`

const ShipsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 10px;

  @container (max-width: 480px) {
    grid-template-columns: minmax(0, 1fr);
  }
`

const TAB_NAMES = ['I', 'II', 'III', 'IV']

export interface FleetMasterData {
  $ships: Record<
    string,
    { api_name?: string; api_stype?: number; api_maxeq?: number[] } | undefined
  >
  $shipTypes: Record<string, { api_name?: string } | undefined>
  $equips: Record<
    string,
    | {
        api_name?: string
        api_type?: number[]
        api_baku?: number
        api_houk?: number
        api_houm?: number
        api_saku?: number
        api_tyku?: number
      }
    | undefined
  >
}

export interface FleetsViewProps {
  fleets: Array<Fleet | null | undefined>
  master: FleetMasterData
  teitokuLv: number
  resetKey?: string
}

export const FleetsView: React.FC<FleetsViewProps> = memo(
  ({ fleets, master, teitokuLv, resetKey }) => {
    const validIndices = useMemo(() => {
      const indices: number[] = []
      fleets.forEach((fleet, index) => {
        if (fleet && fleet.some((ship) => Boolean(ship && ship.id))) {
          indices.push(index)
        }
      })
      return indices
    }, [fleets])

    const firstIndex = validIndices[0] ?? 0
    const [selectedTab, setSelectedTab] = useState<TabId>(firstIndex)

    useEffect(() => {
      setSelectedTab(firstIndex)
    }, [resetKey, firstIndex])

    const activeTab = validIndices.includes(Number(selectedTab))
      ? selectedTab
      : firstIndex

    const renderPanel = (fleet: Fleet) => {
      const ships = fleet.filter((ship): ship is FleetShip =>
        Boolean(ship && ship.id),
      )
      return (
        <FleetContainer>
          <FleetDetails
            fleet={fleet}
            $ships={master.$ships as ShipIndex}
            $equips={master.$equips as EquipIndex}
            teitokuLv={teitokuLv}
          />
          <ShipsGrid>
            {ships.map((ship, index) => (
              <ShipCard
                key={`${ship.id}-${index}`}
                ship={ship}
                master={master}
              />
            ))}
          </ShipsGrid>
        </FleetContainer>
      )
    }

    if (validIndices.length > 1) {
      return (
        <Tabs
          animate={false}
          renderActiveTabPanelOnly
          selectedTabId={activeTab}
          onChange={(newTabId) => setSelectedTab(newTabId)}
        >
          {validIndices.map((index) => {
            const fleet = fleets[index]
            if (!fleet) return null
            return (
              <Tab
                key={index}
                id={index}
                title={TAB_NAMES[index] ?? String(index + 1)}
                panel={renderPanel(fleet)}
              />
            )
          })}
        </Tabs>
      )
    }

    return renderPanel(fleets[firstIndex] ?? [])
  },
)
FleetsView.displayName = 'FleetsView'
