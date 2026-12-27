import type { GroupSession, GroupView } from '../session/groupSession';
import { ButtonWithWarning } from './ButtonWithWarning';
import { Page, type PageLink, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { useRename } from './useRename';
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
  const saving = useSaving();
  const rename = useRename({
    current: group.name,
    label: 'Group name',
    empty: 'Type a name for the group',
    saving,
    onSave: async (name) => {
      if (await saving.save(() => session.renameGroup(name))) onDone();
    },
  });

  return (
    <Page back={back} main={rename.button}>
      <PageScroll title="Group settings">
        {rename.field}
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
