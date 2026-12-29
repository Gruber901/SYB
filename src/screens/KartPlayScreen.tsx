import { useState } from 'react';
import { Text } from 'react-native';

import { bothSides, type GroupSession, type GroupView } from '../session/groupSession';
import { AttendanceList } from './AttendanceList';
import { describeMissingRacers, toKartGame } from './kartGame';
import { MainButton } from './MainButton';
import { type GroupLink, Page, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useAttendance } from './useAttendance';
import { useSaving } from './useSaving';
import { WinnerChoices } from './WinnerChoices';

type KartPlayScreenProps = {
  session: GroupSession;
  group: GroupView;
  groupLink: GroupLink;
};

/** Records Mario Kart games one after another. The racers stay chosen for the next one. */
export function KartPlayScreen({ session, group, groupLink }: KartPlayScreenProps) {
  const latest = group.games[0];
  const attendance = useAttendance(session, group, latest && bothSides(latest.sides));
  const { present: racers, adding } = attendance;
  const [winnerId, setWinnerId] = useState<string>();
  /** Who got the last ring here, until the next one is chosen. */
  const [savedFor, setSavedFor] = useState<string>();
  const saving = useSaving();
  const winner = racers.find(({ id }) => id === winnerId);

  function choose(playerId: string) {
    setWinnerId(playerId);
    setSavedFor(undefined);
  }

  async function save() {
    if (!winner) return;
    const isSaved = await saving.save(() =>
      session.recordGame({ date: session.today(), ...toKartGame(racers, winner) }),
    );
    if (!isSaved) return;
    setWinnerId(undefined);
    setSavedFor(winner.name);
  }

  return (
    <Page
      group={groupLink}
      main={
        <MainButton
          label="Save"
          missing={describeMissingRacers(racers, winner)}
          isSaving={saving.isSaving}
          disabled={adding.isSaving}
          onPress={save}
        />
      }
    >
      <PageScroll title="Who’s racing?">
        <AttendanceList players={group.players} attendance={attendance} chosen="racing" />
      </PageScroll>
      {savedFor !== undefined && (
        <Text role="status" style={shared.body}>
          ✓ Game saved, with a ring for {savedFor}
        </Text>
      )}
      <WinnerChoices racers={racers} winner={winner} onChoose={choose} />
      <SavingProblem saving={saving} failure="The game wasn’t saved." />
    </Page>
  );
}
