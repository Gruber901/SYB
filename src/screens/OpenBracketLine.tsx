import type { BracketView } from '../session/groupSession';
import { ListRow } from './ListRow';

type OpenBracketLineProps = {
  /** The latest one made first. */
  brackets: BracketView[];
  onOpen: (bracketId: string) => void;
};

/** One line on Play that opens the latest bracket without a champion, if there is one. */
export function OpenBracketLine({ brackets, onOpen }: OpenBracketLineProps) {
  const bracket = brackets.find(({ champion }) => !champion);
  if (!bracket) return null;
  return <ListRow name={bracket.name} note="Open ›" onPress={() => onOpen(bracket.id)} />;
}
