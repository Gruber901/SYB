import { Text } from 'react-native';

import type { BracketView } from '../session/groupSession';
import { BracketCard } from './BracketCard';
import { type GroupLink, Page, PageScroll } from './Page';
import { shared } from './style';

type OpenBowlsScreenProps = {
  /** The latest one made first. */
  bowls: BracketView[];
  onOpen: (bowlId: string) => void;
  groupLink: GroupLink;
};

/** Lists the bowls being played, when phones without signal each started one. */
export function OpenBowlsScreen({ bowls, onOpen, groupLink }: OpenBowlsScreenProps) {
  return (
    <Page group={groupLink}>
      <PageScroll title="Bowls" icon="bowl">
        <Text style={shared.body}>
          More than one bowl is being played. Finish or delete them to start a new one.
        </Text>
        {bowls.map((bowl) => (
          <BracketCard key={bowl.id} bracket={bowl} onPress={() => onOpen(bowl.id)} />
        ))}
      </PageScroll>
    </Page>
  );
}
