import {
  Alert,
  Button,
  ButtonGroup,
  Callout,
  Card,
  Menu,
  MenuItem,
  NonIdealState,
  Tag,
} from '@blueprintjs/core'
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import styled from 'styled-components'
import { Popover } from 'views/components/etc/overlay'

import {
  countFleetShips,
  hasRecordKey,
  isSavedFleetData,
  type SavedFleetData,
} from '../calc'
import {
  openJsonFileDialog,
  readImportJsonFile,
  saveJsonFileDialog,
  writeExportJsonFile,
} from '../host'
import {
  findFreeTitle,
  mergeImportedRecords,
  onApplyImport,
  onDeleteData,
  onDuplicateData,
  onReplaceRecord,
  onSaveData,
} from '../redux'
import { buildSearchIndex } from '../search'
import {
  masterDataSelector,
  pluginStateSelector,
  recordTitlesSelector,
  savedRecordsSelector,
  teitokuLevelSelector,
} from '../selectors'
import { AddComposition } from './components/add-composition'
import { EditRecord } from './components/edit-record'
import { ExportCode } from './components/export-code'
import { FleetsView } from './components/fleets-view'
import { RecordList } from './components/record-list'
import { RecordPicker } from './components/record-picker'
import { poiSurface, scrollbarStyle, withAlpha } from './styles'

const WIDE_BREAKPOINT = 760

const RootContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  overflow: hidden;
  container-type: inline-size;
  font-size: 14px;
  line-height: 1.4;
  background-color: var(
    --poi-background-color,
    ${(props) =>
      props.theme.variant === 'light'
        ? props.theme.LIGHT_GRAY5
        : props.theme.DARK_GRAY2}
  );
  color: ${(props) =>
    props.theme.variant === 'light'
      ? props.theme.DARK_GRAY1
      : props.theme.LIGHT_GRAY5};
`

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  flex-shrink: 0;
  border-bottom: 1px solid
    ${(props) =>
      props.theme.variant === 'light'
        ? props.theme.LIGHT_GRAY1
        : withAlpha(props.theme.GRAY1, 0.35)};
  ${(props) =>
    poiSurface(
      props.theme.variant === 'light'
        ? props.theme.LIGHT_GRAY5
        : props.theme.DARK_GRAY2,
    )}
`

const ToolbarHeading = styled.span`
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

const SplitLayout = styled.div`
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
`

const Sidebar = styled.aside`
  width: 268px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  padding: 10px;
  min-height: 0;
  border-inline-end: 1px solid
    ${(props) =>
      props.theme.variant === 'light'
        ? props.theme.LIGHT_GRAY1
        : withAlpha(props.theme.GRAY1, 0.3)};
  background: ${(props) =>
    props.theme.variant === 'light'
      ? withAlpha(props.theme.LIGHT_GRAY4, 0.55)
      : withAlpha(props.theme.DARK_GRAY1, 0.35)};
`

const Body = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: 12px;
  ${scrollbarStyle}
`

const RecordHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
`

const TitleGroup = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  flex: 1 1 200px;
  min-width: 0;
`

const RecordTitle = styled.h1`
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

const NoteCard = styled(Card)`
  && {
    padding: 8px 12px;
    font-size: 13px;
    white-space: pre-wrap;
    word-break: break-word;
    background: ${(props) =>
      props.theme.variant === 'light'
        ? withAlpha(props.theme.LIGHT_GRAY4, 0.8)
        : withAlpha(props.theme.DARK_GRAY3, 0.45)};
    border: 1px solid
      ${(props) =>
        props.theme.variant === 'light'
          ? props.theme.LIGHT_GRAY1
          : withAlpha(props.theme.GRAY1, 0.3)};
    box-shadow: none;
  }
`

const StatusRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`

const EmptyActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
`

type ViewMode = 'browse' | 'add'
type RecordPanel = 'none' | 'edit' | 'export'

interface StatusNotice {
  intent: 'success' | 'warning' | 'danger'
  message: string
}

interface DeleteTarget {
  account: string | null
  title: string
}

export const HenseiNikkiApp: React.FC = () => {
  const { t } = useTranslation('poi-plugin-hensei-nikki')
  const { t: tRes } = useTranslation('resources')
  const dispatch = useDispatch()

  const pluginState = useSelector(pluginStateSelector)
  const records = useSelector(savedRecordsSelector)
  const titles = useSelector(recordTitlesSelector)
  const master = useSelector(masterDataSelector)
  const teitokuLv = useSelector(teitokuLevelSelector)

  const rootRef = useRef<HTMLDivElement>(null)
  const accountRef = useRef<string | null>(pluginState.account)
  const accountGenRef = useRef(0)

  const [isWide, setIsWide] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>('browse')
  const [selectedTitle, setSelectedTitle] = useState<string | null>(null)
  const [recordPanel, setRecordPanel] = useState<RecordPanel>('none')
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)
  const [status, setStatus] = useState<StatusNotice | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)

  const canMutate = pluginState.ready && !pluginState.error

  // Reset ephemeral UI state and invalidate in-flight async operations when account changes.
  useEffect(() => {
    if (accountRef.current !== pluginState.account) {
      accountRef.current = pluginState.account
      accountGenRef.current += 1
      setDeleteTarget(null)
      setRecordPanel('none')
      setViewMode('browse')
      setMenuOpen(false)
      setSelectedTitle(null)
    }
  }, [pluginState.account])

  useEffect(() => {
    const el = rootRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const update = (width: number) => {
      setIsWide(width >= WIDE_BREAKPOINT)
    }
    update(el.getBoundingClientRect().width)
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry) update(entry.contentRect.width)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const activeTitle: string | null = useMemo(() => {
    if (selectedTitle !== null && hasRecordKey(records, selectedTitle)) {
      return selectedTitle
    }
    return titles.length > 0 ? titles[0] : null
  }, [selectedTitle, records, titles])

  useEffect(() => {
    if (activeTitle !== selectedTitle) {
      setSelectedTitle(activeTitle)
      setRecordPanel('none')
    }
  }, [activeTitle, selectedTitle])

  const searchIndex = useMemo(
    () =>
      buildSearchIndex(records, master, (key) =>
        tRes(key, { keySeparator: 'chiba' }),
      ),
    [records, master, tRes],
  )

  const activeRecord = activeTitle !== null ? records[activeTitle] : undefined
  const activeSavedData = isSavedFleetData(activeRecord)
    ? activeRecord
    : undefined
  const activeCounts = countFleetShips(activeRecord)

  const handleSelectTitle = useCallback((title: string) => {
    setSelectedTitle(title)
    setRecordPanel('none')
    setViewMode('browse')
  }, [])

  const handleImportFile = useCallback(async () => {
    setMenuOpen(false)
    if (!canMutate) return
    const expectedAccount = accountRef.current
    const expectedGen = accountGenRef.current
    const filePath = await openJsonFileDialog(t('Import records file'))
    if (!filePath) return
    if (
      accountRef.current !== expectedAccount ||
      accountGenRef.current !== expectedGen
    ) {
      return
    }
    let parsed: unknown
    try {
      parsed = await readImportJsonFile(filePath)
    } catch {
      setStatus({ intent: 'danger', message: t('Import read error') })
      return
    }
    if (
      accountRef.current !== expectedAccount ||
      accountGenRef.current !== expectedGen
    ) {
      return
    }
    const result = mergeImportedRecords(records, parsed)
    if (result.error === 'invalidFormat') {
      setStatus({ intent: 'danger', message: t('Import invalid format') })
      return
    }
    if (result.error === 'empty') {
      setStatus({ intent: 'warning', message: t('Import empty') })
      return
    }
    dispatch(onApplyImport(result.nextData, expectedAccount))
    const message =
      result.skippedCount > 0
        ? t('Import success with skipped', {
            imported: result.importedCount,
            skipped: result.skippedCount,
          })
        : t('Import success', { count: result.importedCount })
    setStatus({ intent: 'success', message })
  }, [canMutate, dispatch, records, t])

  const handleExportFile = useCallback(async () => {
    setMenuOpen(false)
    const filePath = await saveJsonFileDialog(
      t('Export records file'),
      'HenseiNikki.json',
    )
    if (!filePath) return
    try {
      await writeExportJsonFile(filePath, records)
      setStatus({ intent: 'success', message: t('Export success') })
    } catch {
      setStatus({ intent: 'danger', message: t('Export error') })
    }
  }, [records, t])

  const handleSaveNew = useCallback(
    (title: string, data: SavedFleetData) => {
      if (!canMutate) return
      dispatch(onSaveData(title, data, pluginState.account))
      setSelectedTitle(title)
      setRecordPanel('none')
      setViewMode('browse')
    },
    [canMutate, dispatch, pluginState.account],
  )

  const handleSaveEdit = useCallback(
    (oldTitle: string, newTitle: string, note?: string) => {
      if (!canMutate) return
      dispatch(onReplaceRecord(oldTitle, newTitle, note, pluginState.account))
      setSelectedTitle(newTitle)
      setRecordPanel('none')
    },
    [canMutate, dispatch, pluginState.account],
  )

  const handleDuplicate = useCallback(() => {
    if (!canMutate || activeTitle === null) return
    const newTitle = findFreeTitle(records, activeTitle)
    dispatch(onDuplicateData(activeTitle, newTitle, pluginState.account))
    setSelectedTitle(newTitle)
    setRecordPanel('none')
  }, [canMutate, activeTitle, records, dispatch, pluginState.account])

  const handleConfirmDelete = useCallback(() => {
    if (deleteTarget && deleteTarget.account === pluginState.account) {
      dispatch(onDeleteData(deleteTarget.title, deleteTarget.account))
    }
    setDeleteTarget(null)
    setRecordPanel('none')
  }, [deleteTarget, dispatch, pluginState.account])

  const fileMenu = (
    <Menu>
      <MenuItem
        icon="add-to-folder"
        text={t('Import records file')}
        disabled={!canMutate}
        onClick={() => {
          void handleImportFile()
        }}
      />
      <MenuItem
        icon="folder-shared-open"
        text={t('Export records file')}
        disabled={titles.length === 0}
        onClick={() => {
          void handleExportFile()
        }}
      />
    </Menu>
  )

  const mainContent = (
    <Body>
      {pluginState.error && (
        <Callout intent="danger" compact data-load-error-banner="">
          {t('Load error banner')}
        </Callout>
      )}

      {!pluginState.ready && !pluginState.error && (
        <Callout intent="warning" compact data-waiting-account-banner="">
          {t('Waiting for account')}
        </Callout>
      )}

      {status && (
        <Callout intent={status.intent} compact data-status-banner="">
          <StatusRow>
            <span>{status.message}</span>
            <Button
              icon="cross"
              variant="minimal"
              size="small"
              aria-label={t('Dismiss')}
              onClick={() => setStatus(null)}
            />
          </StatusRow>
        </Callout>
      )}

      {viewMode === 'add' && canMutate ? (
        <AddComposition
          existingTitles={titles}
          master={master}
          teitokuLv={teitokuLv}
          onSave={handleSaveNew}
          onCancel={() => setViewMode('browse')}
        />
      ) : titles.length === 0 ? (
        <NonIdealState
          icon="folder-open"
          title={t('No compositions saved')}
          description={t('No compositions description')}
          action={
            <EmptyActions>
              <Button
                icon="plus"
                intent="primary"
                disabled={!canMutate}
                onClick={() => setViewMode('add')}
              >
                {t('Add')}
              </Button>
              <Button
                icon="add-to-folder"
                disabled={!canMutate}
                onClick={() => {
                  void handleImportFile()
                }}
              >
                {t('Import records file')}
              </Button>
            </EmptyActions>
          }
        />
      ) : (
        activeTitle !== null && (
          <>
            <RecordHeader>
              <TitleGroup>
                <RecordTitle data-active-title="">{activeTitle}</RecordTitle>
                {activeCounts.ships > 0 && (
                  <Tag minimal round>
                    {t('Fleets count', { count: activeCounts.fleets })} ·{' '}
                    {t('Ships count', { count: activeCounts.ships })}
                  </Tag>
                )}
              </TitleGroup>
              <ButtonGroup>
                <Button
                  icon="export"
                  active={recordPanel === 'export'}
                  disabled={!activeSavedData}
                  onClick={() =>
                    setRecordPanel((prev) =>
                      prev === 'export' ? 'none' : 'export',
                    )
                  }
                >
                  {t('Export')}
                </Button>
                <Button
                  icon="duplicate"
                  disabled={!canMutate}
                  onClick={handleDuplicate}
                >
                  {t('Duplicate')}
                </Button>
                <Button
                  icon="edit"
                  active={recordPanel === 'edit'}
                  disabled={!canMutate}
                  onClick={() =>
                    setRecordPanel((prev) =>
                      prev === 'edit' ? 'none' : 'edit',
                    )
                  }
                >
                  {t('Edit')}
                </Button>
                <Button
                  icon="trash"
                  intent="danger"
                  disabled={!canMutate}
                  onClick={() =>
                    setDeleteTarget({
                      account: pluginState.account,
                      title: activeTitle,
                    })
                  }
                >
                  {t('Delete')}
                </Button>
              </ButtonGroup>
            </RecordHeader>

            {recordPanel === 'export' && activeSavedData && (
              <ExportCode
                data={activeSavedData}
                onCancel={() => setRecordPanel('none')}
              />
            )}

            {recordPanel === 'edit' && canMutate && (
              <EditRecord
                title={activeTitle}
                note={activeSavedData?.note ?? ''}
                noteEditable={Boolean(activeSavedData)}
                existingTitles={titles}
                onSave={handleSaveEdit}
                onCancel={() => setRecordPanel('none')}
              />
            )}

            {activeSavedData?.note && (
              <NoteCard data-record-note="">{activeSavedData.note}</NoteCard>
            )}

            {activeSavedData && (
              <FleetsView
                fleets={activeSavedData.fleets}
                master={master}
                teitokuLv={teitokuLv}
                resetKey={activeTitle}
              />
            )}
          </>
        )
      )}
    </Body>
  )

  return (
    <RootContainer ref={rootRef} id="HenseiNikki" data-hensei-nikki="">
      <Toolbar role="toolbar" aria-label={t('Composition record')}>
        {isWide ? (
          <ToolbarHeading>{t('Composition record')}</ToolbarHeading>
        ) : (
          <RecordPicker
            index={searchIndex}
            activeTitle={activeTitle ?? ''}
            onSelect={handleSelectTitle}
          />
        )}
        <Button
          icon="plus"
          intent="primary"
          disabled={!canMutate}
          aria-label={t('Add')}
          onClick={() => {
            setRecordPanel('none')
            setViewMode('add')
          }}
        >
          {t('Add')}
        </Button>
        <Popover
          content={fileMenu}
          hasBackdrop
          isOpen={menuOpen}
          onInteraction={(next) => setMenuOpen(next)}
          placement="bottom-end"
        >
          <Button
            icon="more"
            aria-label={t('More actions')}
            data-more-actions=""
          />
        </Popover>
      </Toolbar>

      {/* Always keep `mainContent` at a stable position inside `SplitLayout` so
          resizing across the wide breakpoint never unmounts active form drafts. */}
      <SplitLayout data-split-layout={isWide ? '' : undefined}>
        {isWide && (
          <Sidebar aria-label={t('Composition list')}>
            <RecordList
              index={searchIndex}
              activeTitle={activeTitle ?? ''}
              onSelect={handleSelectTitle}
            />
          </Sidebar>
        )}
        {mainContent}
      </SplitLayout>

      <Alert
        isOpen={deleteTarget !== null}
        intent="danger"
        icon="trash"
        cancelButtonText={t('Cancel')}
        confirmButtonText={t('Delete')}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      >
        <p>
          {t('Delete confirmation message', {
            title: deleteTarget?.title ?? '',
          })}
        </p>
      </Alert>
    </RootContainer>
  )
}

export const reactClass = HenseiNikkiApp
export default HenseiNikkiApp
