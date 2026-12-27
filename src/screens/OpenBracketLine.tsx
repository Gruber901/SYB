import type { BracketView } from '../session/groupSession';
import { BracketCard } from './BracketCard';

type OpenBracketLineProps = {
  /** The latest one made first. */
  brackets: BracketView[];
  onOpen: (bracketId: string) => void;
};

/** A card on Play that opens the latest bracket without a champion, if there is one. */
export function OpenBracketLine({ brackets, onOpen }: OpenBracketLineProps) {
  const bracket = brackets.find(({ champion }) => !champion);
  if (!bracket) return null;
  return <BracketCard bracket={bracket} onPress={() => onOpen(bracket.id)} />;
}
