import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import type { GroupSession } from '../session/groupSession';
import { NameField } from './NameField';
import { shared } from './style';
import { useIsSlow } from './useIsSlow';

export function CreateGroupScreen({ session }: { session: GroupSession }) {
  const [groupName, setGroupName] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [progress, setProgress] = useState<'idle' | 'saving' | 'failed'>('idle');

  const isSlow = useIsSlow(progress === 'saving');

  const canCreate =
    progress !== 'saving' && groupName.trim() !== '' && playerName.trim() !== '';

  async function create() {
    if (!canCreate) return;
    setProgress('saving');
    try {
      await session.createGroup({ groupName, playerName });
    } catch {
      setProgress('failed');
    }
  }

  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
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
      </ScrollView>
      {progress === 'failed' && (
        <Text role="alert" style={shared.problem}>
          The group wasn’t created. Check your connection and try again.
        </Text>
      )}
      {isSlow && (
        <Text role="alert" style={shared.problem}>
          This is taking a while. Check your connection and keep this page open.
        </Text>
      )}
      <Pressable
        role="button"
        disabled={!canCreate}
        onPress={create}
        style={[shared.button, !canCreate && shared.buttonDisabled]}
      >
        <Text style={shared.buttonText}>
          {progress === 'saving' ? 'Creating group…' : 'Create group'}
        </Text>
      </Pressable>
    </View>
  );
}
