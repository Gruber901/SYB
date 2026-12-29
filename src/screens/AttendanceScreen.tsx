import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { type GroupSession, type GroupView, MIN_TEAMS } from '../session/groupSession';
import { AttendanceList } from './AttendanceList';
import { MainButton } from './MainButton';
import { OpenBracketLine } from './OpenBracketLine';
import { type GroupLink, Page, type PageLink, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { TeamCount } from './TeamCount';
import { useAttendance } from './useAttendance';
import { useSaving } from './useSaving';

type AttendanceScreenProps = {
  session: GroupSession;
  group: GroupView;
  onMade: () => void;
  /** Missing when it is the first page of Play. */
  back?: PageLink;
  /** Given when it is the first page of Play, as it is until there are teams. */
  play?: {
    groupLink: GroupLink;
    /** Called once there is something here to lose, and again on each change. */
    onChoosing: () => void;
    onOpenBracket: (bracketId: string) => void;
  };
};

/** Where an organizer taps who showed up and chooses how many teams to make. */
export function AttendanceScreen(props: AttendanceScreenProps) {
  const { session, group, onMade, back, play } = props;
  const lastTeams = group.currentTeams?.teams;
  // Starts from the last teams, since mostly the same people are still there.
  const attendance = useAttendance(
    session,
    group,
    lastTeams?.flatMap(({ players }) => players),
  );
  const { present, newName, adding } = attendance;
  const [teamCount, setTeamCount] = useState(lastTeams?.length ?? MIN_TEAMS);
  const making = useSaving();

  const hasChoices = present.length > 0 || newName !== '' || teamCount !== MIN_TEAMS;
  // Runs on every render, since tapping the Play tab forgets it but leaves this open.
  useEffect(() => {
    if (hasChoices) play?.onChoosing();
  });

  async function make() {
    const presentIds = present.map(({ id }) => id);
    if (await making.save(() => session.makeTeams(presentIds, teamCount))) onMade();
  }

  return (
    <Page
      back={back}
      group={play?.groupLink}
      main={
        <MainButton
          label="Make teams"
          missing={
            present.length < teamCount
              ? `Tap at least ${teamCount} players to make ${teamCount} teams`
              : undefined
          }
          isSaving={making.isSaving}
          savingLabel="Making teams…"
          disabled={adding.isSaving}
          onPress={make}
        />
      }
    >
      <PageScroll title="Who showed up?">
        {play && group.currentTeams && !making.isSaving && (
          <Text role="status" style={shared.body}>
            Teams were just made on another phone. Tap Play to see them. Making teams here
            replaces them.
          </Text>
        )}
        <AttendanceList players={group.players} attendance={attendance} />
      </PageScroll>
      {play && <OpenBracketLine brackets={group.brackets} onOpen={play.onOpenBracket} />}
      <TeamCount
        teamCount={teamCount}
        playerCount={present.length}
        label={`${teamCount} teams`}
        onChange={setTeamCount}
      />
      <SavingProblem saving={making} failure="The teams weren’t made." />
    </Page>
  );
}
