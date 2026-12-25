import { Button, Tag } from '@blueprintjs/core'
import React, { memo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import { Popover } from 'views/components/etc/overlay'

import type { SearchIndexEntry } from '../../search'
import { RecordList } from './record-list'

const PickerWrap = styled.div`
  flex: 1 1 auto;
  min-width: 0;

  > span {
    display: flex;
    width: 100%;
    min-width: 0;
  }
`

const TriggerButton = styled(Button)`
  && {
    width: 100%;
    min-width: 0;
    justify-content: space-between;
  }
`

const TriggerContent = styled.span`
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
`

const TriggerTitle = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: left;
  font-weight: 600;
`

const CountPill = styled(Tag)`
  && {
    min-width: 34px;
    justify-content: center;
    text-align: center;
    font-variant-numeric: tabular-nums;
    font-size: 12px;
    padding: 0 6px;
    flex-shrink: 0;
  }
`

const Panel = styled.div`
  width: min(380px, 90vw);
  max-height: 70vh;
  display: flex;
  flex-direction: column;
  padding: 10px;
  font-size: 14px;
  background: ${(props) =>
    props.theme.variant === 'light'
      ? props.theme.LIGHT_GRAY5
      : props.theme.DARK_GRAY2};
  color: ${(props) =>
    props.theme.variant === 'light'
      ? props.theme.DARK_GRAY1
      : props.theme.LIGHT_GRAY5};
`

export interface RecordPickerProps {
  index: readonly SearchIndexEntry[]
  activeTitle: string
  onSelect: (title: string) => void
}

export const RecordPicker: React.FC<RecordPickerProps> = memo(
  ({ index, activeTitle, onSelect }) => {
    const { t } = useTranslation('poi-plugin-hensei-nikki')
    const [isOpen, setIsOpen] = useState(false)
    const totalCount = index.length

    const handleSelect = (title: string) => {
      onSelect(title)
      setIsOpen(false)
    }

    const panel = isOpen ? (
      <Panel data-record-picker-panel="">
        <RecordList
          index={index}
          activeTitle={activeTitle}
          onSelect={handleSelect}
          maxHeight={360}
        />
      </Panel>
    ) : (
      <div />
    )

    return (
      <PickerWrap>
        <Popover
          content={panel}
          fill
          hasBackdrop
          isOpen={isOpen}
          onInteraction={(nextOpen) => setIsOpen(nextOpen)}
          placement="bottom-start"
        >
          <TriggerButton
            rightIcon="caret-down"
            disabled={totalCount === 0}
            aria-label={activeTitle || t('Composition record')}
            data-record-picker-trigger=""
          >
            <TriggerContent>
              <TriggerTitle>
                {activeTitle || t('No compositions saved')}
              </TriggerTitle>
              <CountPill minimal round aria-hidden="true">
                {totalCount}
              </CountPill>
            </TriggerContent>
          </TriggerButton>
        </Popover>
      </PickerWrap>
    )
  },
)
RecordPicker.displayName = 'RecordPicker'
