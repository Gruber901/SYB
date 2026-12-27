import { ScrollView, Text, View } from 'react-native';

import type { BracketView } from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { ListRow } from './ListRow';
import { shared } from './style';

type BracketsScreenProps = {
  /** The latest one made first. */
  brackets: BracketView[];
  onOpen: (bracketId: string) => void;
  onCreate: () => void;
  onBack: () => void;
};

export function BracketsScreen({ brackets, onOpen, onCreate, onBack }: BracketsScreenProps) {
  return (
    <View style={shared.screen}>
      <ScrollView style={shared.scroll} contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          Brackets
        </Text>
        {brackets.length === 0 && <Text style={shared.body}>No brackets yet.</Text>}
        <View>
          {brackets.map(({ id, name, isBowl, teams, champion }) => (
            <ListRow
              key={id}
              name={name}
              note={
                champion
                  ? `Won by ${champion.players.map((player) => player.name).join(', ')}`
                  : isBowl
                    ? `Steve Young Bowl, ${teams.length} players`
                    : `${teams.length} teams`
              }
              onPress={() => onOpen(id)}
            />
          ))}
        </View>
      </ScrollView>
      <ButtonPair
        left={<Button label="Back" look="plain" onPress={onBack} />}
        right={<Button label="New bracket" onPress={onCreate} />}
      />
    </View>
  );
}
