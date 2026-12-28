import { useState } from 'react';
import { Text } from 'react-native';

import type { GroupSession } from '../session/groupSession';
import { Button } from './Button';
import { MainButton } from './MainButton';
import { NameField } from './NameField';
import { Page, type PageLink, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';

type CreateGroupScreenProps = {
  session: GroupSession;
  /** Given when there is a group to go back to. */
  back?: PageLink;
};

export function CreateGroupScreen({ session, back }: CreateGroupScreenProps) {
  const [groupName, setGroupName] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [isCreated, setIsCreated] = useState(false);
  const [inviteLink, setInviteLink] = useState('');
  const [isLinkWrong, setIsLinkWrong] = useState(false);
  const [key, setKey] = useState('');
  const saving = useSaving();

  // Once created, the new group is about to open in place of this screen.
  const isBusy = saving.isSaving || isCreated;
  const missing = describeMissing();
  const canCreate = !isBusy && missing === undefined;

  function describeMissing(): string | undefined {
    if (groupName.trim() === '') return 'Name the group to create it';
    if (playerName.trim() === '') return 'Type your name to create the group';
    return undefined;
  }

  async function create() {
    if (!canCreate) return;
    setIsCreated(await saving.save(() => session.createGroup({ groupName, playerName })));
  }

  /** Links open in the browser, so the home screen app needs its own way to follow one. */
  function openInvite() {
    setIsLinkWrong(!session.openInviteLink(inviteLink));
  }

  return (
    <Page
      back={back && { ...back, disabled: isBusy && !saving.isSlow }}
      main={
        <MainButton
          label="Create group"
          missing={missing}
          isSaving={isBusy}
          savingLabel="Creating group…"
          onPress={create}
        />
      }
    >
      <PageScroll title="Create a group" icon="group">
        <Text style={shared.body}>
          A group is your friends, with the games, brackets and leaderboard you share.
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
        {!back && (
          <>
            <Text role="heading" style={shared.heading}>
              Or be yourself from another copy
            </Text>
            <NameField
              label="Paste your key"
              value={key}
              onChangeText={setKey}
              maxLength={undefined}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Text style={shared.body}>
              Copy it where you have your groups. On your group’s page, open “Add to home
              screen”, or “Your key” in the home screen app.
            </Text>
            <Button
              label="Use key"
              look="plain"
              disabled={isBusy || key.trim() === ''}
              onPress={() => session.openKey(key)}
            />
          </>
        )}
      </PageScroll>
      <SavingProblem saving={saving} failure="The group wasn’t created." />
    </Page>
  );
}
