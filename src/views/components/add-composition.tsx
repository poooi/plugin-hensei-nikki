import {
  Button,
  Callout,
  Card,
  Checkbox,
  FormGroup,
  InputGroup,
  Tab,
  Tabs,
  TextArea,
} from '@blueprintjs/core'
import React, { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import styled from 'styled-components'

import {
  getHenseiDataByApi,
  hasValidShip,
  parseCodeInput,
  type Fleet,
  type SavedFleetData,
} from '../../calc'
import { readFromClipboard } from '../../host'
import {
  liveEquipsSelector,
  liveFleetsSelector,
  liveShipsSelector,
} from '../../selectors'
import { withAlpha } from '../styles'
import { FleetsView, type FleetMasterData } from './fleets-view'

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`

const TopBar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`

const Heading = styled.h2`
  margin: 0;
  font-size: 16px;
  font-weight: 600;
`

const PanelCard = styled(Card)`
  && {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 14px;
    background: ${(props) =>
      props.theme.variant === 'light'
        ? props.theme.LIGHT_GRAY5
        : withAlpha(props.theme.DARK_GRAY3, 0.5)};
    border: 1px solid
      ${(props) =>
        props.theme.variant === 'light'
          ? props.theme.LIGHT_GRAY1
          : withAlpha(props.theme.GRAY1, 0.35)};
    box-shadow: none;
  }
`

const FleetCheckGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 8px;
`

const FleetOption = styled.div<{ $checked: boolean; $disabled: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 4px;
  opacity: ${(props) => (props.$disabled ? 0.55 : 1)};
  border: 1px solid
    ${(props) =>
      props.$checked
        ? props.theme.BLUE5
        : props.theme.variant === 'light'
          ? props.theme.LIGHT_GRAY1
          : withAlpha(props.theme.GRAY1, 0.35)};
  background: ${(props) =>
    props.$checked
      ? withAlpha(props.theme.BLUE5, props.theme.variant === 'light' ? 0.12 : 0.2)
      : 'transparent'};
`

const FleetCheckbox = styled(Checkbox)`
  && {
    margin: 0;
    flex: 1;
    min-width: 0;
  }
`

const FleetMeta = styled.span`
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  opacity: 0.75;
  flex-shrink: 0;
`

const CodeInput = styled(TextArea)`
  && {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px;
    min-height: 110px;
  }
`

const CodeToolbar = styled.div`
  display: flex;
  justify-content: flex-end;
`

const ActionsRow = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 8px;
`

const CompactFormGroup = styled(FormGroup)`
  && {
    margin-bottom: 0;
  }
`

type AddMode = 'live' | 'code'

const countLiveFleetShips = (apiShip?: number[]): number =>
  (apiShip ?? []).filter((id) => id > 0).length

interface LiveFleetSelectorProps {
  checkedFleets: boolean[] | null
  onCheckedChange: (next: boolean[]) => void
  onFleetsChange: (fleets: Array<Fleet | undefined>) => void
}

/**
 * Isolated subscriber for live poi fleets/ships/equips so the main browsing
 * view never re-renders on every sortie/port update. Selection state is lifted
 * to `AddComposition` so switching tabs never drops checked fleets.
 */
const LiveFleetSelector: React.FC<LiveFleetSelectorProps> = ({
  checkedFleets,
  onCheckedChange,
  onFleetsChange,
}) => {
  const { t } = useTranslation('poi-plugin-hensei-nikki')
  const liveFleets = useSelector(liveFleetsSelector)
  const liveShips = useSelector(liveShipsSelector)
  const liveEquips = useSelector(liveEquipsSelector)

  const effectiveChecked = useMemo<boolean[]>(() => {
    if (checkedFleets !== null) {
      return liveFleets.map((_: unknown, i: number) =>
        Boolean(checkedFleets[i]),
      )
    }
    const firstNonEmpty = liveFleets.findIndex(
      (f: { api_ship?: number[] }) => countLiveFleetShips(f.api_ship) > 0,
    )
    return liveFleets.map((_: unknown, i: number) => i === firstNonEmpty)
  }, [checkedFleets, liveFleets])

  const previewFleets = useMemo<Array<Fleet | undefined>>(() => {
    const selected = liveFleets
      .filter(
        (fleet: { api_ship?: number[] }, index: number) =>
          Boolean(effectiveChecked[index]) &&
          countLiveFleetShips(fleet.api_ship) > 0,
      )
      .map((fleet: { api_ship?: number[] }) =>
        (fleet.api_ship ?? []).map((id) => ({ id })),
      )
    if (selected.length === 0) return []
    try {
      return getHenseiDataByApi(selected, liveShips, liveEquips)
    } catch {
      return []
    }
  }, [liveFleets, effectiveChecked, liveShips, liveEquips])

  useEffect(() => {
    onFleetsChange(previewFleets)
  }, [previewFleets, onFleetsChange])

  const handleToggleFleet = (index: number) => {
    const next = effectiveChecked.slice()
    next[index] = !next[index]
    onCheckedChange(next)
  }

  return (
    <FleetCheckGrid>
      {liveFleets.map(
        (fleet: { api_name?: string; api_ship?: number[] }, index: number) => {
          const shipCount = countLiveFleetShips(fleet.api_ship)
          const disabled = shipCount === 0
          const checked = !disabled && Boolean(effectiveChecked[index])
          return (
            <FleetOption key={index} $checked={checked} $disabled={disabled}>
              <FleetCheckbox
                checked={checked}
                disabled={disabled}
                label={fleet.api_name || `#${index + 1}`}
                onChange={() => handleToggleFleet(index)}
              />
              <FleetMeta>
                {shipCount > 0 ? shipCount : t('No ships in fleet')}
              </FleetMeta>
            </FleetOption>
          )
        },
      )}
    </FleetCheckGrid>
  )
}

export interface AddCompositionProps {
  existingTitles: readonly string[]
  master: FleetMasterData
  teitokuLv: number
  onSave: (title: string, data: SavedFleetData) => void
  onCancel: () => void
}

export const AddComposition: React.FC<AddCompositionProps> = ({
  existingTitles,
  master,
  teitokuLv,
  onSave,
  onCancel,
}) => {
  const { t } = useTranslation('poi-plugin-hensei-nikki')
  const [mode, setMode] = useState<AddMode>('live')
  const [checkedFleets, setCheckedFleets] = useState<boolean[] | null>(null)
  const [livePreviewFleets, setLivePreviewFleets] = useState<
    Array<Fleet | undefined>
  >([])
  const [codeText, setCodeText] = useState('')
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')

  const codeResult = useMemo(() => {
    if (!codeText.trim()) return undefined
    return parseCodeInput(codeText)
  }, [codeText])

  const previewFleets = useMemo<Array<Fleet | undefined>>(() => {
    if (mode === 'live') return livePreviewFleets
    return codeResult?.ok ? codeResult.fleets : []
  }, [mode, livePreviewFleets, codeResult])

  const trimmedTitle = title.trim()
  const willOverwrite =
    trimmedTitle.length > 0 && existingTitles.includes(trimmedTitle)
  const canSave = trimmedTitle.length > 0 && hasValidShip(previewFleets)

  const handleSave = () => {
    if (!canSave) return
    onSave(trimmedTitle, {
      version: 'poi-h-v1',
      fleets: previewFleets,
      note: note.trim(),
    })
  }

  const handlePasteClipboard = async () => {
    const text = await readFromClipboard()
    if (text !== null) {
      setCodeText(text)
    }
  }

  return (
    <Container data-add-composition="">
      <TopBar>
        <Button icon="arrow-left" variant="minimal" onClick={onCancel}>
          {t('Back')}
        </Button>
        <Heading>{t('Add')}</Heading>
      </TopBar>

      <PanelCard>
        <Tabs
          animate={false}
          renderActiveTabPanelOnly
          selectedTabId={mode}
          onChange={(id) => setMode(id === 'code' ? 'code' : 'live')}
        >
          <Tab
            id="live"
            title={t('From current fleets')}
            panel={
              <LiveFleetSelector
                checkedFleets={checkedFleets}
                onCheckedChange={setCheckedFleets}
                onFleetsChange={setLivePreviewFleets}
              />
            }
          />
          <Tab
            id="code"
            title={t('From code')}
            panel={
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <CodeToolbar>
                  <Button
                    icon="clipboard"
                    size="small"
                    onClick={() => {
                      void handlePasteClipboard()
                    }}
                  >
                    {t('Paste clipboard')}
                  </Button>
                </CodeToolbar>
                <CodeInput
                  fill
                  value={codeText}
                  placeholder={t('Code input placeholder')}
                  aria-label={t('From code')}
                  onChange={(e) => setCodeText(e.currentTarget.value)}
                />
                {codeResult && !codeResult.ok && (
                  <Callout intent="danger" compact>
                    {t(
                      codeResult.error === 'invalidJson'
                        ? 'Invalid JSON'
                        : 'Unsupported format',
                    )}
                  </Callout>
                )}
              </div>
            }
          />
        </Tabs>

        <CompactFormGroup label={t('Title')} labelFor="add-title-input">
          <InputGroup
            id="add-title-input"
            type="text"
            value={title}
            placeholder={t('Title')}
            onChange={(e) => setTitle(e.currentTarget.value)}
          />
        </CompactFormGroup>

        {willOverwrite && (
          <Callout intent="warning" compact data-overwrite-warning="">
            {t('Overwrite warning', { title: trimmedTitle })}
          </Callout>
        )}

        <CompactFormGroup label={t('Note')} labelFor="add-note-input">
          <TextArea
            id="add-note-input"
            fill
            value={note}
            placeholder={t('Note')}
            onChange={(e) => setNote(e.currentTarget.value)}
          />
        </CompactFormGroup>

        <ActionsRow>
          <Button onClick={onCancel}>{t('Cancel')}</Button>
          <Button intent="primary" disabled={!canSave} onClick={handleSave}>
            {t('Save')}
          </Button>
        </ActionsRow>
      </PanelCard>

      {hasValidShip(previewFleets) && (
        <FleetsView
          fleets={previewFleets}
          master={master}
          teitokuLv={teitokuLv}
          resetKey={`${mode}-${previewFleets.length}`}
        />
      )}
    </Container>
  )
}
