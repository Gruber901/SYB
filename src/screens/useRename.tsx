import { useState } from 'react';

import { MainButton } from './MainButton';
import { NameField } from './NameField';
import type { Saving } from './useSaving';

type Rename = {
  /** The name now. */
  current: string;
  label: string;
  /** What to say when the field is empty. */
  empty: string;
  saving: Saving;
  onSave: (name: string) => void;
};

/** The field and the main button for changing a name, which go in different parts of a page. */
export function useRename({ current, label, empty, saving, onSave }: Rename) {
  const [name, setName] = useState(current);
  const missing = describeMissing();

  function describeMissing(): string | undefined {
    if (name.trim() === '') return empty;
    if (name.trim() === current) return 'Change the name to save it';
    return undefined;
  }

  function save() {
    if (!saving.isSaving && missing === undefined) onSave(name);
  }

  return {
    field: (
      <NameField
        label={label}
        value={name}
        onChangeText={setName}
        autoComplete="off"
        onSubmitEditing={save}
      />
    ),
    button: (
      <MainButton
        label="Save name"
        missing={missing}
        isSaving={saving.isSaving}
        onPress={save}
      />
    ),
  };
}
