import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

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
import { ButtonPair } from './ButtonPair';
import { ButtonWithWarning } from './ButtonWithWarning';
import { DateField } from './DateField';
import { describeDeletingResult, describeDriveChange } from './describeClearing';
import { DriveForm } from './DriveForm';
import { ListRow } from './ListRow';
import { nameMatch } from './matchNames';
import { MatchupSides } from './MatchupSides';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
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
  onBack: () => void;
};

/** Where a recorder follows a matchup in a bowl drive by drive, and sees its result. */
export function MatchupScreen(props: MatchupScreenProps) {
  const { session, bowl, position, quarterbacks, matchup, game, forfeitWinner, onBack } = props;
  const { sides, drives, next, winnerIfEnded, canSwapFirst } = matchup;
  const saving = useSaving();
  /** The order of the drive being corrected. */
  const [correcting, setCorrecting] = useState<number>();
  const corrected = correcting === undefined ? undefined : drives[correcting];
  // A result from before the app had drives has none to count.
  const touchdowns = game && drives.length === 0 ? game.score : matchup.touchdowns;
  const winner = game && game.result !== 'tie' ? quarterbacks[game.result] : undefined;

  return (
    <View style={shared.screen}>
      <ScrollView style={shared.scroll} contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          {nameMatch(position, bowl.rounds.length)}
        </Text>
        <View>
          <Text style={shared.heading}>{bowl.name}</Text>
          <MatchupSides matchup={matchup} isOver={(game ?? forfeitWinner) !== undefined} />
        </View>
        {touchdowns && (
          <View>
            <Text style={shared.heading}>Touchdowns</Text>
            <Text style={[shared.number, styles.score]}>
              {quarterbacks.a.name} {touchdowns.a}, {quarterbacks.b.name} {touchdowns.b}
            </Text>
          </View>
        )}
        {drives.length > 0 && (
          <View>
            <Text style={shared.heading}>Drives</Text>
            <Text style={shared.body}>Tap one to correct it.</Text>
            {drives.map((drive, order) => (
              <ListRow
                key={order}
                name={`${nameTurn(drive, order)} ${quarterbacks[drive.side].name}`}
                note={describeOutcome(drive)}
                onPress={() => setCorrecting(order)}
              />
            ))}
          </View>
        )}
        {game && (
          <Result
            // Starts over if the date changes on another phone.
            key={`${game.id} ${game.date}`}
            session={session}
            bowl={bowl}
            game={game}
          />
        )}
      </ScrollView>
      {corrected && correcting !== undefined && sides ? (
        <DriveForm
          // Starts over for another drive, or if this one changes on another phone.
          key={`${correcting} ${corrected.isTouchdown} ${corrected.caughtBy?.id}`}
          quarterback={quarterbacks[corrected.side].name}
          order={correcting}
          overtimeRound={corrected.overtimeRound}
          offense={sides.offense}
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
        />
      ) : (
        <>
          {winner && (
            <Text role="status" style={shared.heading}>
              {winner.name} {position.round === bowl.rounds.length - 1 ? 'won the bowl' : 'won and goes on'}
            </Text>
          )}
          {forfeitWinner && (
            <Text role="status" style={shared.heading}>
              {quarterbacks[otherSide(forfeitWinner)].name} left, so{' '}
              {quarterbacks[forfeitWinner].name}{' '}
              {position.round === bowl.rounds.length - 1 ? 'won the bowl' : 'goes on'}
            </Text>
          )}
          {next && sides && (
            <DriveForm
              // Starts over once this drive is recorded, here or on another phone.
              key={`${next.order} ${next.side}`}
              quarterback={quarterbacks[next.side].name}
              order={next.order}
              overtimeRound={next.overtimeRound}
              offense={sides.offense}
              disabled={saving.isSaving}
              onSave={(result) => session.recordDrive(bowl.id, position, next.order, result)}
            />
          )}
          <SavingProblem saving={saving} failure="The matchup wasn’t changed." />
          {winnerIfEnded && (
            <Button
              label={`End matchup: ${quarterbacks[winnerIfEnded].name} wins`}
              look={next ? 'plain' : 'main'}
              disabled={saving.isSaving}
              onPress={() => saving.save(() => session.endMatchup(bowl.id, position))}
            />
          )}
          {canSwapFirst && next ? (
            <ButtonPair
              left={<Button label="Back" look="plain" onPress={onBack} />}
              right={
                <Button
                  label={`${quarterbacks[otherSide(next.side)].name} first`}
                  accessibleLabel={`Let ${quarterbacks[otherSide(next.side)].name} drive first`}
                  look="plain"
                  disabled={saving.isSaving}
                  onPress={() =>
                    saving.save(() =>
                      session.setFirstDrive(bowl.id, position, otherSide(next.side)),
                    )
                  }
                />
              }
            />
          ) : (
            <Button label="Back" look="plain" onPress={onBack} />
          )}
        </>
      )}
    </View>
  );
}

/** Which drive or overtime try it is. `order` counts from 0. */
function nameTurn({ overtimeRound }: DriveView, order: number): string {
  return overtimeRound === undefined ? `${order + 1}.` : `Overtime ${overtimeRound}:`;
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
  score: { fontSize: 24, lineHeight: 28 },
});
