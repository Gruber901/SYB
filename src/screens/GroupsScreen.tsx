import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import type { GroupSession, GroupSummary, GroupView } from '../session/groupSession';
import { Button } from './Button';
import { ButtonWithWarning } from './ButtonWithWarning';
import { ListRow } from './ListRow';
import { NameField } from './NameField';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';

type GroupsScreenProps = {
  session: GroupSession;
  group: GroupView;
  groups: GroupSummary[];
  onCreate: () => void;
  onDone: () => void;
};

/** Switches between groups, and renames or deletes the open one. */
export function GroupsScreen(props: GroupsScreenProps) {
  const { session, group, groups, onCreate, onDone } = props;
  const [name, setName] = useState(group.name);
  const saving = useSaving();
  const canRename = !saving.isSaving && name.trim() !== '' && name.trim() !== group.name;

  async function rename() {
    if (canRename && (await saving.save(() => session.renameGroup(name)))) onDone();
  }

  return (
    <View style={shared.screen}>
      <ScrollView style={shared.scroll} contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
        <Text role="heading" style={shared.title}>
          Your groups
        </Text>
        <View>
          {groups.map(({ id, name }) => (
            <ListRow
              key={id}
              name={name}
              note={id === group.id ? 'Open' : undefined}
              onPress={() => (id === group.id ? onDone() : session.openGroup(id))}
            />
          ))}
        </View>
        <NameField
          label="Name of the open group"
          value={name}
          onChangeText={setName}
          autoComplete="off"
          onSubmitEditing={rename}
        />
        <Button
          label={saving.isSaving ? 'Saving…' : 'Save name'}
          look="plain"
          disabled={!canRename}
          onPress={rename}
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
      </ScrollView>
      <SavingProblem saving={saving} failure="The change wasn’t saved." />
      <Button label={`Back to ${group.name}`} look="plain" onPress={onDone} />
      <Button label="Create another group" onPress={onCreate} />
    </View>
  );
}
