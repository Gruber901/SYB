import { useState } from 'react';
import { Text, View } from 'react-native';

import {
  canStartBowl,
  type GroupSession,
  type GroupView,
  MAX_BOWL_PLAYERS,
  MIN_BOWL_PLAYERS,
} from '../session/groupSession';
import { AttendanceList } from './AttendanceList';
import { BracketKind } from './BracketKind';
import { Button } from './Button';
import { count } from './count';
import { Missing } from './Missing';
import { NameField } from './NameField';
import { Page, type PageLink, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useAttendance } from './useAttendance';
import { useSaving } from './useSaving';

type NewBowlScreenProps = {
  session: GroupSession;
  group: GroupView;
  /** Called on choosing a bracket between teams instead. */
  onChooseTeams: () => void;
  onCreated: (bracketId: string) => void;
  back: PageLink;
};

/** Where an organizer names a Steve Young Bowl and taps who showed up. */
export function NewBowlScreen(props: NewBowlScreenProps) {
  const { session, group, onChooseTeams, onCreated, back } = props;
  const [name, setName] = useState('');
  // Starts from the current teams, since mostly the same people are still there.
  const attendance = useAttendance(session, group, group.currentTeams?.teams);
  const { present, adding } = attendance;
  const starting = useSaving();

  const missing = describeMissing();
  const canStart = !starting.isSaving && !adding.isSaving && missing === undefined;

  function describeMissing(): string | undefined {
    if (!canStartBowl(present.length)) {
      return `Tap ${MIN_BOWL_PLAYERS} to ${MAX_BOWL_PLAYERS} players to start a bowl`;
    }
    if (name.trim() === '') return 'Name the bowl to start it';
    return undefined;
  }

  async function start() {
    let bracketId = '';
    const isStarted = await starting.save(async () => {
      bracketId = await session.createBowl({
        name,
        playerIds: present.map(({ id }) => id),
      });
    });
    if (isStarted) onCreated(bracketId);
  }

  return (
    <Page
      back={back}
      main={
        missing !== undefined ? (
          <Missing text={missing} />
        ) : (
          <Button
            label={starting.isSaving ? 'Starting…' : 'Start bowl'}
            disabled={!canStart}
            onPress={start}
          />
        )
      }
    >
      <PageScroll title="New bracket">
        <BracketKind isBowl disabled={starting.isSaving} onChange={onChooseTeams} />
        <NameField
          label="Bowl name"
          value={name}
          onChangeText={setName}
          autoComplete="off"
        />
        <View>
          <Text role="heading" style={shared.heading}>
            Who showed up?
          </Text>
          <Text style={shared.body}>Everyone you tap is entered as a quarterback.</Text>
        </View>
        <AttendanceList players={group.players} attendance={attendance} />
      </PageScroll>
      {missing === undefined && (
        <Text style={shared.body}>
          {count(present.length, 'quarterback')}. The order is drawn at random. You can change
          it afterwards.
        </Text>
      )}
      <SavingProblem saving={starting} failure="The bowl wasn’t started." />
    </Page>
  );
}
