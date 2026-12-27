import { Text, View } from 'react-native';

import type { BracketView } from '../session/groupSession';
import { Button } from './Button';
import { ListRow } from './ListRow';
import { Page, PageScroll } from './Page';
import { shared } from './style';

type BracketsScreenProps = {
  /** The latest one made first. */
  brackets: BracketView[];
  onOpen: (bracketId: string) => void;
  onCreate: () => void;
};

export function BracketsScreen({ brackets, onOpen, onCreate }: BracketsScreenProps) {
  return (
    <Page main={<Button label="New bracket" onPress={onCreate} />}>
      <PageScroll title="Brackets">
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
      </PageScroll>
    </Page>
  );
}
