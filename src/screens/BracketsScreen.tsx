import { StyleSheet, Text, View } from 'react-native';

import type { BracketView } from '../session/groupSession';
import { BracketCard } from './BracketCard';
import { Button } from './Button';
import { type GroupLink, Page, PageScroll } from './Page';
import { shared } from './style';

type BracketsScreenProps = {
  /** The latest one made first. */
  brackets: BracketView[];
  /** The last one finished first. */
  finishedBrackets: BracketView[];
  /** Whether there is anything to see in Recently deleted. */
  hasDeleted: boolean;
  onOpen: (bracketId: string) => void;
  onOpenDeleted: () => void;
  onCreate: () => void;
  groupLink: GroupLink;
};

/** Lists the group's brackets, those still being played first. */
export function BracketsScreen(props: BracketsScreenProps) {
  const { brackets, finishedBrackets, hasDeleted } = props;
  const { onOpen, onOpenDeleted, onCreate, groupLink } = props;
  const section = (title: string, listed: BracketView[]) =>
    listed.length > 0 && (
      <View style={styles.section}>
        <Text role="heading" aria-level={2} style={shared.heading}>
          {title}
        </Text>
        {listed.map((bracket) => (
          <BracketCard key={bracket.id} bracket={bracket} onPress={() => onOpen(bracket.id)} />
        ))}
      </View>
    );
  return (
    <Page group={groupLink} main={<Button label="New bracket" onPress={onCreate} />}>
      <PageScroll title="Brackets" icon="bracket">
        {brackets.length === 0 && (
          <Text style={shared.body}>
            No brackets yet. A bracket is a tournament: winners move on until one is left.
          </Text>
        )}
        {section('In progress', brackets.filter(({ champion }) => !champion))}
        {section('Finished', finishedBrackets)}
        {hasDeleted && (
          <Button label="Recently deleted" look="plain" onPress={onOpenDeleted} />
        )}
      </PageScroll>
    </Page>
  );
}

const styles = StyleSheet.create({ section: { gap: 8 } });
