import { Tag } from '@blueprintjs/core'
import React, { memo, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { Popover } from 'views/components/etc/overlay'

import {
  getDetails,
  getLosDisplay,
  type EquipIndex,
  type Fleet,
  type FleetShip,
  type ShipIndex,
} from '../../calc'
import { withAlpha } from '../styles'

const MetricsBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  background: ${(props) =>
    props.theme.variant === 'light'
      ? withAlpha(props.theme.LIGHT_GRAY4, 0.9)
      : withAlpha(props.theme.DARK_GRAY3, 0.55)};
  border: 1px solid
    ${(props) =>
      props.theme.variant === 'light'
        ? props.theme.LIGHT_GRAY1
        : withAlpha(props.theme.GRAY1, 0.3)};
`

const MetricTrigger = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 4px;
  border: 1px solid transparent;
  background: transparent;
  color: inherit;
  font: inherit;
  font-variant-numeric: tabular-nums;
  cursor: pointer;

  &:hover {
    background: ${(props) =>
      props.theme.variant === 'light'
        ? withAlpha(props.theme.GRAY2, 0.14)
        : withAlpha(props.theme.GRAY1, 0.25)};
  }

  &:focus-visible {
    outline: 2px solid ${(props) => props.theme.BLUE5};
    outline-offset: -1px;
  }
`

const MetricStatic = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
`

const MetricLabel = styled.span`
  opacity: 0.78;
`

const MetricValue = styled.strong`
  font-weight: 600;
`

const DetailPanel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  min-width: 190px;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  background: ${(props) =>
    props.theme.variant === 'light'
      ? props.theme.LIGHT_GRAY5
      : props.theme.DARK_GRAY2};
  color: ${(props) =>
    props.theme.variant === 'light'
      ? props.theme.DARK_GRAY1
      : props.theme.LIGHT_GRAY5};
`

const DetailHeading = styled.div`
  font-weight: 600;
  font-size: 13px;
  margin-top: 2px;
  border-bottom: 1px solid
    ${(props) =>
      props.theme.variant === 'light'
        ? props.theme.LIGHT_GRAY1
        : withAlpha(props.theme.GRAY1, 0.35)};
  padding-bottom: 2px;
`

const DetailRow = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 16px;
`

export interface FleetDetailsProps {
  fleet: Fleet
  $ships: ShipIndex
  $equips: EquipIndex
  teitokuLv: number
}

export const FleetDetails: React.FC<FleetDetailsProps> = memo(
  ({ fleet, $ships, $equips, teitokuLv }) => {
    const { t } = useTranslation('poi-plugin-hensei-nikki')

    const details = useMemo(() => {
      const validShips = fleet.filter((ship): ship is FleetShip =>
        Boolean(ship),
      )
      return getDetails(validShips, $equips, $ships, teitokuLv)
    }, [fleet, $equips, $ships, teitokuLv])

    const { tyku, saku25, saku25a, saku33, saku33x3, saku33x4, soku, totalLv } =
      details
    const los = getLosDisplay({ saku25, saku25a, saku33 })

    const hasFormula33 = Number.isFinite(saku33.total)
    const hasFormula25 =
      Number.isFinite(saku25.total) || Number.isFinite(saku25a.total)

    const speedIntent =
      soku === 'Slow'
        ? 'warning'
        : soku === 'Fast+' || soku === 'Fastest'
          ? 'success'
          : 'primary'

    return (
      <MetricsBar data-fleet-details="">
        {soku && (
          <Tag minimal intent={speedIntent}>
            {t(soku)}
          </Tag>
        )}
        {totalLv > 0 && (
          <MetricStatic>
            <MetricLabel>{t('Total Lv')}</MetricLabel>
            <MetricValue>{totalLv}</MetricValue>
          </MetricStatic>
        )}
        <Popover
          interactionKind="click"
          placement="bottom"
          content={
            <DetailPanel data-fp-details="">
              <DetailHeading>{t('Fighter Power')}</DetailHeading>
              <DetailRow>
                <span>{t('Minimum FP')}</span>
                <strong>{tyku.min}</strong>
              </DetailRow>
              <DetailRow>
                <span>{t('Maximum FP')}</span>
                <strong>{tyku.max}</strong>
              </DetailRow>
              <DetailRow>
                <span>{t('Basic FP')}</span>
                <strong>{tyku.basic}</strong>
              </DetailRow>
            </DetailPanel>
          }
        >
          <MetricTrigger type="button" data-fp-trigger="">
            <MetricLabel>{t('Fighter Power')}</MetricLabel>
            <MetricValue>{tyku.max}</MetricValue>
          </MetricTrigger>
        </Popover>
        {los && (
          <Popover
            interactionKind="click"
            placement="bottom"
            content={
              <DetailPanel data-los-details="">
                {hasFormula33 && (
                  <>
                    <DetailHeading>{t('Formula 33')}</DetailHeading>
                    <DetailRow>
                      <span>× 1</span>
                      <strong>{saku33.total}</strong>
                    </DetailRow>
                    <DetailRow>
                      <span>× 3 (6-2 &amp; 6-3)</span>
                      <strong>{saku33x3.total}</strong>
                    </DetailRow>
                    <DetailRow>
                      <span>× 4 (3-5 &amp; 6-1)</span>
                      <strong>{saku33x4.total}</strong>
                    </DetailRow>
                  </>
                )}
                {hasFormula25 && (
                  <>
                    <DetailHeading>{t('Formula 2-5')}</DetailHeading>
                    <DetailRow>
                      <span>{t('Fall')}</span>
                      <strong>{saku25a.total}</strong>
                    </DetailRow>
                    <DetailRow>
                      <span>{t('Legacy')}</span>
                      <strong>{saku25.total}</strong>
                    </DetailRow>
                  </>
                )}
              </DetailPanel>
            }
          >
            <MetricTrigger type="button" data-los-trigger="">
              <MetricLabel>{t('LOS')}</MetricLabel>
              <MetricValue>
                {los.value.toFixed(2)}
                {los.source === 'formula33'
                  ? ''
                  : ` (${t(los.source === 'legacy' ? 'Legacy' : 'Fall')})`}
              </MetricValue>
            </MetricTrigger>
          </Popover>
        )}
      </MetricsBar>
    )
  },
)
FleetDetails.displayName = 'FleetDetails'
