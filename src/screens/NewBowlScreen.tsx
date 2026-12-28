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
import { count } from './count';
import { MainButton } from './MainButton';
import { NameField } from './NameField';
import { type GroupLink, Page, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useAttendance } from './useAttendance';
import { useSaving } from './useSaving';

type NewBowlScreenProps = {
  session: GroupSession;
  group: GroupView;
  onCreated: (bracketId: string) => void;
  groupLink: GroupLink;
};

/** Where an organizer names a Steve Young Bowl and taps who showed up. */
export function NewBowlScreen(props: NewBowlScreenProps) {
  const { session, group, onCreated, groupLink } = props;
  const [name, setName] = useState('');
  const attendance = useAttendance(session, group);
  const { present, adding } = attendance;
  const starting = useSaving();

  const missing = describeMissing();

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
      group={groupLink}
      main={
        <MainButton
          label="Start bowl"
          missing={missing}
          isSaving={starting.isSaving}
          savingLabel="Starting…"
          disabled={adding.isSaving}
          onPress={start}
        />
      }
    >
      <PageScroll title="New bowl" icon="bowl">
        <Text style={shared.body}>
          A bowl is a bracket between quarterbacks, played with drives. Winners move on until
          one is left.
        </Text>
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
