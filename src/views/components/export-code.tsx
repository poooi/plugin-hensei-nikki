import {
  Button,
  Card,
  FormGroup,
  HTMLSelect,
  TextArea,
} from '@blueprintjs/core'
import React, { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'

import { dataToThirdparty, type SavedFleetData } from '../../calc'
import { copyToClipboard, openExternalUrl } from '../../host'
import { withAlpha } from '../styles'

const PanelCard = styled(Card)`
  && {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px 14px;
    background: ${(props) =>
      props.theme.variant === 'light'
        ? props.theme.LIGHT_GRAY5
        : withAlpha(props.theme.DARK_GRAY3, 0.55)};
    border: 1px solid
      ${(props) =>
        props.theme.variant === 'light'
          ? props.theme.LIGHT_GRAY1
          : withAlpha(props.theme.GRAY1, 0.35)};
    box-shadow: none;
  }
`

const CodeBlock = styled(TextArea)`
  && {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px;
    min-height: 120px;
  }
`

const ControlsRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 8px;
`

const CompactFormGroup = styled(FormGroup)`
  && {
    margin-bottom: 0;
  }
`

const SupportRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  font-size: 12px;
  opacity: 0.85;
`

const ToolLink = styled.button`
  padding: 0;
  border: none;
  background: transparent;
  color: ${(props) => props.theme.BLUE5};
  cursor: pointer;
  font: inherit;
  text-decoration: underline;

  &:focus-visible {
    outline: 2px solid ${(props) => props.theme.BLUE5};
    outline-offset: 2px;
  }
`

export type ExportFormat = 'poi' | 'thirdparty'

export function buildExportCode(
  data: SavedFleetData,
  format: ExportFormat,
): string {
  const output =
    format === 'poi'
      ? { version: data.version, fleets: data.fleets }
      : dataToThirdparty(data.fleets)
  return JSON.stringify(output)
}

export interface ExportCodeProps {
  data: SavedFleetData
  onCancel: () => void
}

const EXTERNAL_TOOLS = [
  { label: '是谁呼叫舰队', url: 'https://fleet.diablohu.com' },
  {
    label: '艦載機厨デッキビルダー',
    url: 'https://kancolle-calc.net/deckbuilder.html',
  },
  { label: 'Aircalc', url: 'https://aircalc.page' },
]

export const ExportCode: React.FC<ExportCodeProps> = ({ data, onCancel }) => {
  const { t } = useTranslation('poi-plugin-hensei-nikki')
  const [format, setFormat] = useState<ExportFormat>('poi')
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>(
    'idle',
  )

  const code = useMemo(() => buildExportCode(data, format), [data, format])

  const handleCopy = async () => {
    const ok = await copyToClipboard(code)
    setCopyState(ok ? 'copied' : 'failed')
    setTimeout(() => {
      setCopyState((prev) =>
        prev === (ok ? 'copied' : 'failed') ? 'idle' : prev,
      )
    }, 2000)
  }

  return (
    <PanelCard data-export-code="">
      <ControlsRow>
        <CompactFormGroup label={t('Format')} labelFor="export-format-select">
          <HTMLSelect
            id="export-format-select"
            value={format}
            onChange={(e) => {
              setFormat(
                e.currentTarget.value === 'thirdparty' ? 'thirdparty' : 'poi',
              )
              setCopyState('idle')
            }}
          >
            <option value="poi">{t('Format poi')}</option>
            <option value="thirdparty">{t('Format DeckBuilder')}</option>
          </HTMLSelect>
        </CompactFormGroup>

        <Button
          icon={
            copyState === 'copied'
              ? 'tick'
              : copyState === 'failed'
                ? 'error'
                : 'clipboard'
          }
          intent={
            copyState === 'copied'
              ? 'success'
              : copyState === 'failed'
                ? 'danger'
                : 'primary'
          }
          onClick={() => {
            void handleCopy()
          }}
        >
          {t(
            copyState === 'copied'
              ? 'Copied'
              : copyState === 'failed'
                ? 'Copy failed'
                : 'Copy',
          )}
        </Button>

        <Button onClick={onCancel} style={{ marginInlineStart: 'auto' }}>
          {t('Cancel')}
        </Button>
      </ControlsRow>

      <CodeBlock
        fill
        readOnly
        value={code}
        aria-label={t('Export')}
        data-export-textarea=""
      />

      {format === 'thirdparty' && (
        <SupportRow>
          <span>{t('Support')}:</span>
          {EXTERNAL_TOOLS.map((tool) => (
            <ToolLink
              key={tool.url}
              type="button"
              onClick={() => openExternalUrl(tool.url)}
            >
              {tool.label}
            </ToolLink>
          ))}
        </SupportRow>
      )}
    </PanelCard>
  )
}
