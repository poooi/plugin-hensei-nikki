import { Card } from '@blueprintjs/core'
import React, { memo } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { SlotitemIcon } from 'views/components/etc/icon'

import { getShipExtraSlot, type FleetShip, type Slot } from '../../calc'
import { withAlpha } from '../styles'
import { ProficiencyBadge } from './proficiency-badge'

const StyledCard = styled(Card)`
  && {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
    min-width: 0;
    background: ${(props) =>
      props.theme.variant === 'light'
        ? props.theme.LIGHT_GRAY5
        : withAlpha(props.theme.DARK_GRAY3, 0.55)};
    border: 1px solid
      ${(props) =>
        props.theme.variant === 'light'
          ? props.theme.LIGHT_GRAY1
          : withAlpha(props.theme.GRAY1, 0.3)};
    box-shadow: none;
  }
`

const ShipHeader = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
`

const ShipName = styled.span`
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

const ShipMeta = styled.div`
  display: flex;
  align-items: baseline;
  gap: 6px;
  flex-shrink: 0;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  opacity: 0.78;
`

const SlotListWrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`

const SlotRow = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  min-height: 22px;
`

const IconWrap = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  flex-shrink: 0;

  img {
    width: 20px;
    height: 20px;
    object-fit: contain;
  }
`

const SlotName = styled.span`
  flex: 1;
  min-width: 0;
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

const ImprovementTag = styled.span<{ $max: boolean }>`
  flex-shrink: 0;
  font-size: 12px;
  font-weight: ${(props) => (props.$max ? 700 : 600)};
  font-variant-numeric: tabular-nums;
  color: ${(props) =>
    props.theme.variant === 'light' ? '#0e6662' : '#45b8b3'};
`

const ExtraDivider = styled.div`
  margin-top: 2px;
  padding-top: 6px;
  border-top: 1px dashed
    ${(props) =>
      props.theme.variant === 'light'
        ? props.theme.LIGHT_GRAY1
        : withAlpha(props.theme.GRAY1, 0.4)};
`

interface MasterMap {
  $ships: Record<string, { api_name?: string; api_stype?: number } | undefined>
  $shipTypes: Record<string, { api_name?: string } | undefined>
  $equips: Record<
    string,
    { api_name?: string; api_type?: number[] } | undefined
  >
}

interface SlotItemRowProps {
  slot: Slot
  $equips: MasterMap['$equips']
  isExtra?: boolean
}

const SlotItemRow: React.FC<SlotItemRowProps> = memo(
  ({ slot, $equips, isExtra = false }) => {
    const { t } = useTranslation('poi-plugin-hensei-nikki')
    const { t: tRes } = useTranslation('resources')
    const equip = $equips[String(slot.id)]
    const rawName = equip?.api_name ?? ''
    const name = rawName ? tRes(rawName, { keySeparator: 'chiba' }) : `#${slot.id}`
    const iconId = equip?.api_type?.[3] ?? 0
    const lv = typeof slot.lv === 'number' && slot.lv > 0 ? slot.lv : 0
    const alv =
      typeof slot.alv === 'number' && slot.alv >= 1 && slot.alv <= 7
        ? slot.alv
        : 0

    return (
      <SlotRow data-slot-id={slot.id} data-extra={isExtra ? 'true' : undefined}>
        <IconWrap>
          <SlotitemIcon slotitemId={iconId} alt="" />
        </IconWrap>
        <SlotName title={isExtra ? `${t('Expansion slot')}: ${name}` : name}>
          {name}
        </SlotName>
        {lv > 0 && (
          <ImprovementTag $max={lv >= 10}>
            ★{lv >= 10 ? 'max' : lv}
          </ImprovementTag>
        )}
        {alv > 0 && <ProficiencyBadge alv={alv} />}
      </SlotRow>
    )
  },
)
SlotItemRow.displayName = 'SlotItemRow'

export interface ShipCardProps {
  ship: FleetShip
  master: MasterMap
}

export const ShipCard: React.FC<ShipCardProps> = memo(({ ship, master }) => {
  const { t: tRes } = useTranslation('resources')
  const constantShip = master.$ships[String(ship.id)]
  const rawName = constantShip?.api_name ?? ''
  const name = rawName ? tRes(rawName, { keySeparator: 'chiba' }) : `#${ship.id}`
  const shipTypeRaw =
    constantShip?.api_stype !== undefined
      ? master.$shipTypes[String(constantShip.api_stype)]?.api_name ?? ''
      : ''
  const shipType = shipTypeRaw
    ? tRes(shipTypeRaw, { keySeparator: 'chiba' })
    : ''
  const extraSlot = getShipExtraSlot(ship)
  const visibleSlots = ship.slots.filter((slot): slot is Slot => Boolean(slot))

  return (
    <StyledCard data-ship-id={ship.id}>
      <ShipHeader>
        <ShipName title={name}>{name}</ShipName>
        <ShipMeta>
          {typeof ship.lv === 'number' && ship.lv > 0 && (
            <span>Lv.{ship.lv}</span>
          )}
          {shipType && <span>{shipType}</span>}
        </ShipMeta>
      </ShipHeader>
      {(visibleSlots.length > 0 || extraSlot) && (
        <SlotListWrap>
          {visibleSlots.map((slot, index) => (
            <SlotItemRow
              key={`${slot.id}-${index}`}
              slot={slot}
              $equips={master.$equips}
            />
          ))}
          {extraSlot && (
            <ExtraDivider>
              <SlotItemRow slot={extraSlot} $equips={master.$equips} isExtra />
            </ExtraDivider>
          )}
        </SlotListWrap>
      )}
    </StyledCard>
  )
})
ShipCard.displayName = 'ShipCard'
