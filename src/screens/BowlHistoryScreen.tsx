import { Text } from 'react-native';

import type { BracketView } from '../session/groupSession';
import { BracketCard } from './BracketCard';
import { Button } from './Button';
import { type GroupLink, Page, PageScroll } from './Page';
import { shared } from './style';

type BowlHistoryScreenProps = {
  /** The last one finished first. */
  finishedBowls: BracketView[];
  /** Whether there is anything to see in Recently deleted. */
  hasDeleted: boolean;
  onOpen: (bowlId: string) => void;
  onOpenDeleted: () => void;
  groupLink: GroupLink;
};

/** Lists the bowls that have a champion. */
export function BowlHistoryScreen(props: BowlHistoryScreenProps) {
  const { finishedBowls, hasDeleted, onOpen, onOpenDeleted, groupLink } = props;
  return (
    <Page group={groupLink}>
      <PageScroll title="History" icon="history">
        {finishedBowls.length === 0 && (
          <Text style={shared.body}>
            No finished bowls yet. A bowl is here once it has a champion.
          </Text>
        )}
        {finishedBowls.map((bowl) => (
          <BracketCard key={bowl.id} bracket={bowl} onPress={() => onOpen(bowl.id)} />
        ))}
        {hasDeleted && (
          <Button label="Recently deleted" look="plain" onPress={onOpenDeleted} />
        )}
      </PageScroll>
    </Page>
  );
}
