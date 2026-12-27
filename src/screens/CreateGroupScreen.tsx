import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import type { GroupSession } from '../session/groupSession';
import { Button } from './Button';
import { NameField } from './NameField';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';

type CreateGroupScreenProps = {
  session: GroupSession;
  /** Given when there is a group to go back to. */
  onCancel?: () => void;
};

export function CreateGroupScreen({ session, onCancel }: CreateGroupScreenProps) {
  const [groupName, setGroupName] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [isCreated, setIsCreated] = useState(false);
  const [inviteLink, setInviteLink] = useState('');
  const [isLinkWrong, setIsLinkWrong] = useState(false);
  const saving = useSaving();

  // Once created, the new group is about to open in place of this screen.
  const isBusy = saving.isSaving || isCreated;
  const canCreate = !isBusy && groupName.trim() !== '' && playerName.trim() !== '';

  async function create() {
    if (!canCreate) return;
    setIsCreated(await saving.save(() => session.createGroup({ groupName, playerName })));
  }

  /** Links open in the browser, so the home screen app needs its own way to follow one. */
  function openInvite() {
    setIsLinkWrong(!session.openInviteLink(inviteLink));
  }

  return (
    <View style={shared.screen}>
      <ScrollView style={shared.scroll} contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
        <Text role="heading" style={shared.title}>
          Create a group
        </Text>
        <Text style={shared.body}>
          A group keeps your friends, games and leaderboard together.
        </Text>
        <NameField
          label="Group name"
          value={groupName}
          onChangeText={setGroupName}
          autoComplete="off"
        />
        <NameField
          label="Your name"
          value={playerName}
          onChangeText={setPlayerName}
          autoComplete="given-name"
          onSubmitEditing={create}
        />
        <Text role="heading" style={shared.heading}>
          Or join your friends’ group
        </Text>
        <NameField
          label="Paste the invite link"
          value={inviteLink}
          onChangeText={setInviteLink}
          maxLength={undefined}
          autoComplete="off"
          onSubmitEditing={openInvite}
        />
        {isLinkWrong && (
          <Text role="alert" style={shared.problem}>
            That isn’t an invite link. Copy the whole link and paste it here.
          </Text>
        )}
        <Button
          label="Open invite"
          look="plain"
          disabled={isBusy || inviteLink.trim() === ''}
          onPress={openInvite}
        />
      </ScrollView>
      <SavingProblem saving={saving} failure="The group wasn’t created." />
      {onCancel && (
        <Button label="Cancel" look="plain" disabled={isBusy && !saving.isSlow} onPress={onCancel} />
      )}
      <Button
        label={isBusy ? 'Creating group…' : 'Create group'}
        disabled={!canCreate}
        onPress={create}
      />
    </View>
  );
}
