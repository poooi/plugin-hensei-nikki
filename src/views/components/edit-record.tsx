import {
  Button,
  Callout,
  Card,
  FormGroup,
  InputGroup,
  TextArea,
} from '@blueprintjs/core'
import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'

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

const CompactFormGroup = styled(FormGroup)`
  && {
    margin-bottom: 0;
  }
`

const ActionsRow = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 8px;
`

export interface EditRecordProps {
  title: string
  note: string
  noteEditable?: boolean
  existingTitles: readonly string[]
  onSave: (oldTitle: string, newTitle: string, note?: string) => void
  onCancel: () => void
}

export const EditRecord: React.FC<EditRecordProps> = ({
  title,
  note,
  noteEditable = true,
  existingTitles,
  onSave,
  onCancel,
}) => {
  const { t } = useTranslation('poi-plugin-hensei-nikki')
  const [draftTitle, setDraftTitle] = useState(title)
  const [draftNote, setDraftNote] = useState(note)

  useEffect(() => {
    setDraftTitle(title)
    setDraftNote(note)
  }, [title, note])

  const trimmedTitle = draftTitle.trim()
  const isDuplicate =
    trimmedTitle.length > 0 &&
    trimmedTitle !== title &&
    existingTitles.includes(trimmedTitle)
  const isEmpty = trimmedTitle.length === 0
  const isUnchanged =
    trimmedTitle === title && (!noteEditable || draftNote === note)
  const canSave = !isEmpty && !isDuplicate && !isUnchanged

  const handleSave = () => {
    if (!canSave) return
    onSave(title, trimmedTitle, noteEditable ? draftNote : undefined)
  }

  return (
    <PanelCard data-edit-record="">
      <CompactFormGroup label={t('Title')} labelFor="edit-title-input">
        <InputGroup
          id="edit-title-input"
          value={draftTitle}
          placeholder={t('Title')}
          onChange={(e) => setDraftTitle(e.currentTarget.value)}
        />
      </CompactFormGroup>

      {isEmpty && (
        <Callout intent="warning" compact>
          {t('Title required')}
        </Callout>
      )}
      {isDuplicate && (
        <Callout intent="danger" compact>
          {t('Duplicate title error', { title: trimmedTitle })}
        </Callout>
      )}

      {noteEditable && (
        <CompactFormGroup label={t('Note')} labelFor="edit-note-input">
          <TextArea
            id="edit-note-input"
            fill
            value={draftNote}
            placeholder={t('Note')}
            onChange={(e) => setDraftNote(e.currentTarget.value)}
          />
        </CompactFormGroup>
      )}

      <ActionsRow>
        <Button onClick={onCancel}>{t('Cancel')}</Button>
        <Button intent="primary" disabled={!canSave} onClick={handleSave}>
          {t('Save')}
        </Button>
      </ActionsRow>
    </PanelCard>
  )
}
