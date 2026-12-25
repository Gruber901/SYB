import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { GroupView, PlayerView } from '../session/groupSession';
import { colors, shared } from './style';

export function GroupScreen({ group }: { group: GroupView }) {
  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          {group.name}
        </Text>
        <Text style={shared.heading}>Players</Text>
        <View>
          {group.players.map((player) => (
            <View key={player.id} style={styles.player}>
              <Text style={[shared.body, styles.name]}>{player.name}</Text>
              <Text style={shared.body}>{playerLabels(player)}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function playerLabels({ isYou, isCreator }: PlayerView): string {
  return [isYou && 'You', isCreator && 'Creator'].filter(Boolean).join(', ');
}

const styles = StyleSheet.create({
  player: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  name: { flexShrink: 1, fontWeight: '700' },
});
