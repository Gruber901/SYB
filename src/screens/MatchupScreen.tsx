import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  type BracketTeamView,
  type BracketView,
  type DriveView,
  type GameView,
  type GroupSession,
  type MatchPosition,
  type MatchupView,
  otherSide,
  type SideKey,
  type Sides,
} from '../session/groupSession';
import { Button } from './Button';
import { ButtonWithWarning } from './ButtonWithWarning';
import { DateField } from './DateField';
import { describeDeletingResult, describeDriveChange } from './describeClearing';
import { DriveForm } from './DriveForm';
import { ListRow } from './ListRow';
import { nameMatch } from './matchNames';
import { MatchupSides } from './MatchupSides';
import { Page, type PageLink, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { colors, shared } from './style';
import { useSaving } from './useSaving';

type MatchupScreenProps = {
  session: GroupSession;
  bowl: BracketView;
  position: MatchPosition;
  quarterbacks: Sides<BracketTeamView>;
  matchup: MatchupView;
  /** Missing until the matchup is over. */
  game?: GameView;
  /** Who goes on because the other quarterback left. */
  forfeitWinner?: SideKey;
  back: PageLink;
};

/** Where a recorder follows a matchup in a bowl drive by drive, and sees its result. */
export function MatchupScreen(props: MatchupScreenProps) {
  const { session, bowl, position, quarterbacks, matchup, game, forfeitWinner, back } = props;
  const { sides, needsCatcher, drives, next, winnerIfEnded, canSwapFirst } = matchup;
  const saving = useSaving();
  /** The order of the drive being corrected. */
  const [correcting, setCorrecting] = useState<number>();
  /** Missing until it is tapped. */
  const [isListOpen, setIsListOpen] = useState<boolean>();
  const corrected = correcting === undefined ? undefined : drives[correcting];
  // Another phone deleted it. A later drive in its place isn't the one to correct.
  if (correcting !== undefined && !corrected) setCorrecting(undefined);
  // A result from before the app had drives has none to count.
  const touchdowns = game && drives.length === 0 ? game.score : matchup.touchdowns;
  const winner = game && game.result !== 'tie' ? quarterbacks[game.result] : undefined;
  const isOver = (game ?? forfeitWinner) !== undefined;
  const isFinal = position.round === bowl.rounds.length - 1;
  // Once nothing is left to record, the list isn't in the way.
  const showsList = isListOpen ?? !next;
  const title = nameMatch(position, bowl.rounds.length);

  const score = (
    <View>
      <Text style={shared.small}>
        {bowl.name}
        {touchdowns && ' · Touchdowns'}
      </Text>
      {touchdowns && (
        <View role="group" aria-label="Touchdowns" style={styles.scores}>
          {(['a', 'b'] as const).map((side) => (
            <View
              key={side}
              style={[styles.score, !corrected && next?.side === side && styles.driving]}
            >
              <Text style={[shared.heading, styles.name]}>{quarterbacks[side].name}</Text>
              <Text style={shared.number}>{touchdowns[side]}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
  const lineup = (
    <View>
      <MatchupSides matchup={matchup} isOver={isOver} />
    </View>
  );

  if (corrected && correcting !== undefined && sides) {
    return (
      <DriveForm
        // Starts over for another drive, or if this one changes on another phone.
        key={`${correcting} ${corrected.isTouchdown} ${corrected.caughtBy?.id}`}
        title={title}
        back={back}
        isTry={corrected.overtimeRound !== undefined}
        offense={sides.offense}
        needsCatcher={needsCatcher}
        disabled={saving.isSaving}
        correction={{
          drive: corrected,
          check: (result) => session.checkDriveChange(bowl.id, position, correcting, result),
          describe: (change) => describeDriveChange(bowl, quarterbacks, change),
          onCancel: () => setCorrecting(undefined),
        }}
        onSave={async (result, agreed) => {
          await session.changeDrive(bowl.id, position, correcting, result, agreed);
          setCorrecting(undefined);
        }}
      >
        {score}
        <Text role="status" style={shared.heading}>
          Correct {nameTurn(corrected, correcting)}: {quarterbacks[corrected.side].name}
        </Text>
        {lineup}
      </DriveForm>
    );
  }

  const earlierDrives = drives.length > 0 && (
    <View>
      <ListRow
        name={`${isOver ? 'Drives' : 'Earlier drives'}: ${drives.length}`}
        note={showsList ? 'Hide' : 'Show'}
        onPress={() => setIsListOpen(!showsList)}
      />
      {showsList && (
        <>
          <Text style={shared.small}>Tap one to correct it.</Text>
          {drives.map((drive, order) => (
            <ListRow
              key={order}
              name={`${nameTurn(drive, order)}: ${quarterbacks[drive.side].name}`}
              note={describeOutcome(drive)}
              onPress={() => setCorrecting(order)}
            />
          ))}
        </>
      )}
    </View>
  );
  const problem = <SavingProblem saving={saving} failure="The matchup wasn’t changed." />;
  const endButton = winnerIfEnded && (
    <Button
      label={`End matchup: ${quarterbacks[winnerIfEnded].name} wins`}
      look={next ? 'plain' : 'main'}
      disabled={saving.isSaving}
      onPress={() => saving.save(() => session.endMatchup(bowl.id, position))}
    />
  );

  if (next && sides) {
    const other = otherSide(next.side);
    return (
      <DriveForm
        // Starts over once this drive is recorded, here or on another phone.
        key={`${next.order} ${next.side}`}
        title={title}
        back={back}
        isTry={next.overtimeRound !== undefined}
        offense={sides.offense}
        needsCatcher={needsCatcher}
        disabled={saving.isSaving}
        footer={
          <>
            {problem}
            {endButton}
          </>
        }
        onSave={(result) => session.recordDrive(bowl.id, position, next.order, result)}
      >
        {score}
        <View role="status">
          <Text style={shared.heading}>
            {nameTurn(next, next.order)}: {quarterbacks[next.side].name}
          </Text>
          {next.overtimeRound !== undefined && (
            <Text style={shared.body}>One try from the 10-yard line.</Text>
          )}
        </View>
        {lineup}
        {canSwapFirst && (
          <Button
            label={`${quarterbacks[other].name} first`}
            accessibleLabel={`Let ${quarterbacks[other].name} drive first`}
            look="plain"
            disabled={saving.isSaving}
            onPress={() =>
              saving.save(() => session.setFirstDrive(bowl.id, position, other))
            }
          />
        )}
        {earlierDrives}
      </DriveForm>
    );
  }

  return (
    <Page back={back} main={endButton}>
      <PageScroll title={title}>
        {score}
        {winner && (
          <Text role="status" style={shared.heading}>
            {winner.name} {isFinal ? 'won the bowl' : 'won and goes on'}
          </Text>
        )}
        {forfeitWinner && (
          <Text role="status" style={shared.heading}>
            {quarterbacks[otherSide(forfeitWinner)].name} left, so{' '}
            {quarterbacks[forfeitWinner].name} {isFinal ? 'won the bowl' : 'goes on'}
          </Text>
        )}
        {lineup}
        {earlierDrives}
        {game && (
          <Result
            // Starts over if the date changes on another phone.
            key={`${game.id} ${game.date}`}
            session={session}
            bowl={bowl}
            game={game}
          />
        )}
      </PageScroll>
      {problem}
    </Page>
  );
}

/** Such as "Drive 3" or "Overtime 1". `order` counts from 0. */
function nameTurn({ overtimeRound }: { overtimeRound?: number }, order: number): string {
  return overtimeRound === undefined ? `Drive ${order + 1}` : `Overtime ${overtimeRound}`;
}

/** How a drive or overtime try ended. */
function describeOutcome({ isTouchdown, caughtBy }: DriveView): string {
  if (!isTouchdown) return 'No touchdown';
  return `Touchdown, ${caughtBy ? `caught by ${caughtBy.name}` : 'no catch'}`;
}

type ResultProps = {
  session: GroupSession;
  bowl: BracketView;
  game: GameView;
};

/** The parts of a finished matchup that can be changed. Once deleted, it is played again. */
function Result({ session, bowl, game }: ResultProps) {
  const [date, setDate] = useState(game.date);
  const saving = useSaving();

  return (
    <>
      {game.lastChangedBy && (
        <Text style={shared.body}>
          Last changed by {game.lastChangedBy.isYou ? 'you' : game.lastChangedBy.name}
        </Text>
      )}
      <DateField label="Date" value={date} onChange={setDate} />
      {date !== game.date && (
        <Button
          label="Save date"
          look="plain"
          disabled={saving.isSaving || date === ''}
          onPress={() => saving.save(() => session.editGame(game.id, { date }))}
        />
      )}
      <ButtonWithWarning
        label="Delete result"
        warning={describeDeletingResult(bowl, game.laterMatches)}
        confirmLabel="Yes, delete"
        disabled={saving.isSaving}
        onConfirm={() =>
          saving.save(() => session.deleteGame(game.id, game.laterMatches))
        }
      />
      <SavingProblem saving={saving} failure="The result wasn’t changed." />
    </>
  );
}

const styles = StyleSheet.create({
  scores: { flexDirection: 'row', gap: 8, marginTop: 4 },
  score: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
  },
  /** Whoever has the drive, which the line below says too. */
  driving: { backgroundColor: colors.current },
  // Long names wrap.
  name: { flexShrink: 1 },
});
