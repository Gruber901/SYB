import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { GroupSession, GroupType } from '../session/groupSession';
import { Button } from './Button';
import { GroupTypeCard } from './GroupTypeCard';
import { GROUP_TYPES } from './groupTypes';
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
  /** Given when there is no group, since the account is otherwise opened from Groups. */
  onOpenAccount?: () => void;
};

export function CreateGroupScreen({ session, back, onOpenAccount }: CreateGroupScreenProps) {
  const [type, setType] = useState<GroupType>();
  const [groupName, setGroupName] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [isCreated, setIsCreated] = useState(false);
  const [inviteLink, setInviteLink] = useState('');
  const [isLinkWrong, setIsLinkWrong] = useState(false);
  const saving = useSaving();

  // Once created, the new group is about to open in place of this screen.
  const isBusy = saving.isSaving || isCreated;
  const missing = describeMissing();
  const canCreate = !isBusy && missing === undefined;

  function describeMissing(): string | undefined {
    if (!type) return 'Choose what your group plays';
    if (groupName.trim() === '') return 'Name the group to create it';
    if (playerName.trim() === '') return 'Type your name to create the group';
    return undefined;
  }

  async function create() {
    if (!canCreate || !type) return;
    setIsCreated(
      await saving.save(() => session.createGroup({ type, groupName, playerName })),
    );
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
          A group is your friends, with the results and leaderboard you share.
        </Text>
        <View role="group" aria-label="Type of group" style={styles.types}>
          {(Object.keys(GROUP_TYPES) as GroupType[]).map((each) => (
            <GroupTypeCard
              key={each}
              type={each}
              isChosen={each === type}
              disabled={isBusy}
              onPress={() => setType(each)}
            />
          ))}
        </View>
        <Text style={shared.body}>
          You can’t change the type later. For another one, create another group.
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
        {onOpenAccount && (
          <Button label="Account" look="plain" disabled={isBusy} onPress={onOpenAccount} />
        )}
      </PageScroll>
      <SavingProblem saving={saving} failure="The group wasn’t created." />
    </Page>
  );
}

const styles = StyleSheet.create({ types: { gap: 8 } });
