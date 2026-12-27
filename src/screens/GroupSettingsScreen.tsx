import { useState } from 'react';

import type { GroupSession, GroupView } from '../session/groupSession';
import { Button } from './Button';
import { ButtonWithWarning } from './ButtonWithWarning';
import { NameField } from './NameField';
import { Page, type PageLink, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { useSaving } from './useSaving';

type GroupSettingsScreenProps = {
  session: GroupSession;
  group: GroupView;
  /** Called once the group is renamed. */
  onDone: () => void;
  back: PageLink;
};

/** Renames or deletes the open group. */
export function GroupSettingsScreen(props: GroupSettingsScreenProps) {
  const { session, group, onDone, back } = props;
  const [name, setName] = useState(group.name);
  const saving = useSaving();
  const canRename = !saving.isSaving && name.trim() !== '' && name.trim() !== group.name;

  async function rename() {
    if (canRename && (await saving.save(() => session.renameGroup(name)))) onDone();
  }

  return (
    <Page
      back={back}
      main={
        <Button
          label={saving.isSaving ? 'Saving…' : 'Save name'}
          disabled={!canRename}
          onPress={rename}
        />
      }
    >
      <PageScroll title="Group settings">
        <NameField
          label="Group name"
          value={name}
          onChangeText={setName}
          autoComplete="off"
          onSubmitEditing={rename}
        />
        {group.canDelete && (
          <ButtonWithWarning
            label={`Delete ${group.name}`}
            warning={`Delete ${group.name} and everything in it, for everyone? This can’t be undone.`}
            confirmLabel="Yes, delete"
            disabled={saving.isSaving}
            onConfirm={() => saving.save(() => session.deleteGroup())}
          />
        )}
      </PageScroll>
      <SavingProblem saving={saving} failure="The change wasn’t saved." />
    </Page>
  );
}
