import { Button, InputGroup, NonIdealState } from '@blueprintjs/core'
import React, { memo, useDeferredValue, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'

import { filterSearchIndex, type SearchIndexEntry } from '../../search'
import { scrollbarStyle, withAlpha } from '../styles'

const ListWrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  flex: 1;
`

const ScrollList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow-y: auto;
  min-height: 0;
  flex: 1;
  padding-inline-end: 2px;
  ${scrollbarStyle}
`

const ListItemWrap = styled.div`
  display: block;
`

const RecordItem = styled.button<{ $active: boolean }>`
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  padding: 8px 10px;
  text-align: left;
  border-radius: 4px;
  cursor: pointer;
  color: inherit;
  font: inherit;
  border: 1px solid
    ${(props) =>
      props.$active
        ? props.theme.BLUE5
        : props.theme.variant === 'light'
          ? withAlpha(props.theme.LIGHT_GRAY1, 0.9)
          : withAlpha(props.theme.GRAY1, 0.3)};
  background: ${(props) =>
    props.$active
      ? withAlpha(props.theme.BLUE5, props.theme.variant === 'light' ? 0.14 : 0.22)
      : 'transparent'};

  &:hover {
    background: ${(props) =>
      props.$active
        ? withAlpha(
            props.theme.BLUE5,
            props.theme.variant === 'light' ? 0.18 : 0.28,
          )
        : props.theme.variant === 'light'
          ? withAlpha(props.theme.GRAY2, 0.1)
          : withAlpha(props.theme.GRAY1, 0.18)};
  }

  &:focus-visible {
    outline: 2px solid ${(props) => props.theme.BLUE5};
    outline-offset: -2px;
  }
`

const RecordTopRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
`

const RecordTitle = styled.span`
  flex: 1;
  min-width: 0;
  font-weight: 600;
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

const RecordMeta = styled.span`
  flex-shrink: 0;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  opacity: 0.78;
`

const RecordNote = styled.span`
  font-size: 12px;
  opacity: 0.76;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

export interface RecordListProps {
  index: readonly SearchIndexEntry[]
  activeTitle: string
  onSelect: (title: string) => void
  maxHeight?: number
}

export const RecordList: React.FC<RecordListProps> = memo(
  ({ index, activeTitle, onSelect, maxHeight }) => {
    const { t } = useTranslation('poi-plugin-hensei-nikki')
    const [query, setQuery] = useState('')
    const deferredQuery = useDeferredValue(query)

    const filteredEntries = useMemo(
      () => filterSearchIndex(index, deferredQuery),
      [index, deferredQuery],
    )

    const clearButton = query ? (
      <Button
        icon="cross"
        variant="minimal"
        aria-label={t('Clear search')}
        onClick={() => setQuery('')}
      />
    ) : undefined

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && filteredEntries.length > 0) {
        onSelect(filteredEntries[0].title)
      }
    }

    return (
      <ListWrap>
        <InputGroup
          leftIcon="search"
          type="text"
          value={query}
          placeholder={t('Search compositions')}
          aria-label={t('Search compositions')}
          rightElement={clearButton}
          onChange={(e) => setQuery(e.currentTarget.value)}
          onKeyDown={handleKeyDown}
        />
        {filteredEntries.length === 0 ? (
          <NonIdealState
            icon="search"
            title={t('No matching compositions')}
            action={
              query ? (
                <Button icon="cross" onClick={() => setQuery('')}>
                  {t('Clear search')}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ScrollList
            role="list"
            aria-label={t('Composition list')}
            style={maxHeight ? { maxHeight } : undefined}
          >
            {filteredEntries.map((entry) => {
              const active = entry.title === activeTitle
              return (
                <ListItemWrap role="listitem" key={entry.title}>
                  <RecordItem
                    type="button"
                    aria-current={active ? 'true' : undefined}
                    $active={active}
                    onClick={() => onSelect(entry.title)}
                  >
                    <RecordTopRow>
                      <RecordTitle title={entry.title}>
                        {entry.title}
                      </RecordTitle>
                      {entry.shipsCount > 0 && (
                        <RecordMeta>
                          {entry.fleetsCount}F · {entry.shipsCount}S
                        </RecordMeta>
                      )}
                    </RecordTopRow>
                    {entry.note && <RecordNote>{entry.note}</RecordNote>}
                  </RecordItem>
                </ListItemWrap>
              )
            })}
          </ScrollList>
        )}
      </ListWrap>
    )
  },
)
RecordList.displayName = 'RecordList'
