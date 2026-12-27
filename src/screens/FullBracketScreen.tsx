import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  type BracketMatchView,
  type BracketView,
  type MatchPosition,
  previousPosition,
  type SideKey,
} from '../session/groupSession';
import { Button } from './Button';
import { nameMatch, nameRound } from './matchNames';
import { Page, type PageLink, PageScroll } from './Page';
import { colors, shared } from './style';

type FullBracketScreenProps = {
  bracket: BracketView;
  /** The match to show first. Unless given, the one being played or next, or the champion. */
  start?: MatchPosition;
  /** Whether to say that a match was just saved from its page. */
  isGameSaved: boolean;
  /** Opens a match to give it a score or correct it, or in a bowl to record its drives. */
  onOpenMatch: (position: MatchPosition) => void;
  /** Opens a match in a bowl to pick its sides. */
  onPickSides: (position: MatchPosition) => void;
  onShowRounds: () => void;
  back: PageLink;
};

/** Shows a whole bracket, with a column for each round and lines from match to match. */
export function FullBracketScreen(props: FullBracketScreenProps) {
  const { bracket, start, isGameSaved, onOpenMatch, onPickSides, onShowRounds, back } = props;
  const { name, rounds, playing, champion } = bracket;
  // Kept, so that the page doesn't move by itself when a result comes in.
  const [first] = useState(() => start ?? findStart(bracket));

  return (
    <Page back={back} isWide>
      <PageScroll>
        <View style={shared.titleRow}>
          <Text role="heading" style={[shared.title, shared.besideButton]}>
            {name}
          </Text>
          <Button label="Rounds" look="plain" onPress={onShowRounds} />
        </View>
        <ScrollView horizontal style={styles.scroll} contentContainerStyle={styles.columns}>
          {rounds.map((matches, round) => (
            <View key={round} style={styles.column}>
              <Text role="heading" aria-level={2} style={shared.heading}>
                {nameRound(round, rounds.length)}
              </Text>
              {matches.map((match, slot) => {
                const position = { round, slot };
                const isFinal = round === rounds.length - 1;
                return (
                  <View key={slot} style={styles.cell}>
                    {round > 0 && <View style={[styles.line, styles.lineIn]} />}
                    {!isFinal && (
                      <View
                        style={[styles.line, slot % 2 === 0 ? styles.lineDown : styles.lineUp]}
                      />
                    )}
                    <View ref={isSame(position, first) ? scrollIntoView : undefined}>
                      <Match
                        match={match}
                        position={position}
                        roundCount={rounds.length}
                        isPlaying={isSame(position, playing)}
                        onOpen={() =>
                          match.matchup?.canPickSides && !match.matchup.sides
                            ? onPickSides(position)
                            : onOpenMatch(position)
                        }
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          ))}
          {champion && (
            <View style={styles.championColumn}>
              {/* As tall as the names of the rounds. The word is by the box instead. */}
              <Text aria-hidden style={shared.heading}>
                {' '}
              </Text>
              <View style={styles.cell}>
                <View style={[styles.line, styles.lineToChampion]} />
                <View ref={first ? undefined : scrollIntoView}>
                  <Text style={[shared.small, styles.name, styles.strongName]}>Champion</Text>
                  <View style={[styles.box, styles.champion]}>
                    <Text numberOfLines={2} style={shared.heading}>
                      {champion.name}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      </PageScroll>
      {/* In view however far down the bracket opens. */}
      {isGameSaved && (
        <Text role="status" style={shared.body}>
          ✓ Game saved
        </Text>
      )}
    </Page>
  );
}

type MatchProps = {
  match: BracketMatchView;
  position: MatchPosition;
  roundCount: number;
  isPlaying: boolean;
  onOpen: () => void;
};

/** The two sides of a match, one above the other. Opens it if there is something to open. */
function Match({ match, position, roundCount, isPlaying, onOpen }: MatchProps) {
  const { sides, forfeitWinner, matchup } = match;
  const name = nameMatch(position, roundCount);
  const a = readSide(match, 'a', position, roundCount);
  const b = readSide(match, 'b', position, roundCount);
  const description = `${name}${isPlaying ? ', playing now' : ''}: ${describe(a)} VS ${describe(b)}`;
  // Nothing was played if a quarterback left before the first drive.
  const canOpen = sides.a && sides.b && !(forfeitWinner && !matchup);
  const boxStyle = [styles.box, isPlaying && styles.playing];
  const contents = (
    <>
      <Side side={a} />
      <View style={[styles.divider, isPlaying && styles.playingDivider]} />
      <Side side={b} />
    </>
  );
  return (
    <>
      {canOpen ? (
        <Pressable role="button" aria-label={description} onPress={onOpen} style={boxStyle}>
          {contents}
        </Pressable>
      ) : (
        <View role="group" aria-label={description} style={boxStyle}>
          {contents}
        </View>
      )}
      <Text
        aria-hidden
        numberOfLines={1}
        style={[shared.small, styles.name, isPlaying && styles.strongName]}
      >
        {isPlaying ? 'Playing now' : name}
      </Text>
    </>
  );
}

type SideInfo = {
  /** The team, or what stands in for it: "Bye", or whose winner it waits for. */
  text: string;
  isTeam: boolean;
  outcome?: 'won' | 'lost' | 'left';
  score?: number;
};

function readSide(
  match: BracketMatchView,
  key: SideKey,
  position: MatchPosition,
  roundCount: number,
): SideInfo {
  const { sides, isBye, game, forfeitWinner, matchup } = match;
  const team = sides[key];
  if (!team) {
    const earlier = () => nameMatch(previousPosition(position, key), roundCount);
    return { text: isBye ? 'Bye' : `Winner of ${earlier()}`, isTeam: false };
  }
  const side = { text: team.name, isTeam: true };
  if (game) {
    const outcome = game.result === key ? 'won' : 'lost';
    return { ...side, outcome, score: game.score?.[key] };
  }
  if (forfeitWinner) return { ...side, outcome: forfeitWinner === key ? 'won' : 'left' };
  // They left before their opponent was known. A bye was already behind them.
  if (team.hasLeft && !isBye) return { ...side, outcome: 'left' };
  return { ...side, score: matchup?.drives.length ? matchup.touchdowns[key] : undefined };
}

function describe({ text, outcome, score }: SideInfo): string {
  return [score === undefined ? text : `${text} ${score}`, outcome].filter(Boolean).join(', ');
}

function Side({ side }: { side: SideInfo }) {
  const { text, isTeam, outcome, score } = side;
  const outcomeStyle = outcome && (outcome === 'won' ? styles.winner : styles.loser);
  return (
    <View style={styles.side}>
      <Text
        numberOfLines={1}
        style={[
          isTeam ? shared.body : shared.small,
          styles.sideName,
          outcomeStyle,
          outcome && outcome !== 'won' && styles.crossedOut,
        ]}
      >
        {text}
      </Text>
      {(score !== undefined || outcome === 'left') && (
        <Text style={[shared.body, styles.score, outcomeStyle]}>
          {outcome === 'left' ? 'Left' : score}
        </Text>
      )}
    </View>
  );
}

/** The match being played, or the first left to play. Missing once there is a champion. */
function findStart({ rounds, playing }: BracketView): MatchPosition | undefined {
  if (playing) return playing;
  return rounds
    .flatMap((matches, round) => matches.map((match, slot) => ({ match, round, slot })))
    .filter(({ match }) => !match.isBye && !match.game && !match.forfeitWinner)
    .map(({ round, slot }) => ({ round, slot }))[0];
}

function isSame(one: MatchPosition, other: MatchPosition | undefined): boolean {
  return one.round === other?.round && one.slot === other.slot;
}

/** Brings a match's round to the left, and moves down only if the match is out of view. */
function scrollIntoView(view: unknown) {
  // In a browser it is an element.
  (view as HTMLElement | null)?.scrollIntoView({ block: 'nearest', inline: 'start' });
}

const COLUMN_GAP = 32;
const LINE = 2;

const styles = StyleSheet.create({
  // As tall as the bracket, so that only the page scrolls down.
  scroll: { flexGrow: 0, flexShrink: 0 },
  columns: { gap: COLUMN_GAP },
  column: { width: 224 },
  // Narrower, so that more of the final is in view beside it.
  championColumn: { width: 180 },
  // All as tall as each other in a round, so that each match is midway between the two
  // that feed it. Has room above the box for the match's name, and as much below.
  cell: { flexGrow: 1, flexBasis: 'auto', minHeight: 106, justifyContent: 'center' },
  name: { position: 'absolute', left: 0, right: 0, bottom: '100%' },
  strongName: { fontWeight: '700', color: colors.text },
  box: {
    minHeight: 66,
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.background,
  },
  playing: { borderWidth: 3, borderColor: colors.text, backgroundColor: colors.current },
  champion: { paddingHorizontal: 10, backgroundColor: colors.champion },
  divider: { height: 1, backgroundColor: colors.line },
  playingDivider: { backgroundColor: colors.text },
  side: {
    minHeight: 30,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sideName: { flex: 1 },
  score: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  winner: { fontWeight: '700', color: colors.winner },
  loser: { color: colors.loser },
  crossedOut: { textDecorationLine: 'line-through' },
  line: { position: 'absolute', borderColor: colors.border },
  lineIn: {
    right: '100%',
    top: '50%',
    width: COLUMN_GAP / 2,
    marginTop: -LINE / 2,
    borderTopWidth: LINE,
  },
  // From the upper of two matches down to where they meet, and from the lower one up.
  lineDown: {
    left: '100%',
    top: '50%',
    bottom: 0,
    width: COLUMN_GAP / 2,
    marginTop: -LINE / 2,
    borderTopWidth: LINE,
    borderRightWidth: LINE,
  },
  lineUp: {
    left: '100%',
    top: 0,
    bottom: '50%',
    width: COLUMN_GAP / 2,
    marginBottom: -LINE / 2,
    borderBottomWidth: LINE,
    borderRightWidth: LINE,
  },
  lineToChampion: {
    right: '100%',
    top: '50%',
    width: COLUMN_GAP,
    marginTop: -LINE / 2,
    borderTopWidth: LINE,
  },
});
