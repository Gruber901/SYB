import { useState } from 'react';

import { type GroupSession, type GroupView, MIN_TEAMS } from '../session/groupSession';
import { AttendanceList } from './AttendanceList';
import { Button } from './Button';
import { Page, type PageLink, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { TeamCount } from './TeamCount';
import { useAttendance } from './useAttendance';
import { useSaving } from './useSaving';

type AttendanceScreenProps = {
  session: GroupSession;
  group: GroupView;
  /** Whether to begin with nobody chosen, rather than everyone on the current teams. */
  startsOver: boolean;
  onMade: () => void;
  /** Missing when it is the first page of Play, which has the group’s name instead. */
  back?: PageLink;
  groupLink?: PageLink;
};

/** Where an organizer taps who showed up and chooses how many teams to make. */
export function AttendanceScreen(props: AttendanceScreenProps) {
  const { session, group, startsOver, onMade, back, groupLink } = props;
  const lastTeams = startsOver ? undefined : group.currentTeams?.teams;
  // Starts from the last teams, since mostly the same people are still there.
  const attendance = useAttendance(session, group, lastTeams);
  const { present, adding } = attendance;
  const [teamCount, setTeamCount] = useState(lastTeams?.length ?? MIN_TEAMS);
  const making = useSaving();

  const canMake = !making.isSaving && !adding.isSaving && present.length >= teamCount;

  async function make() {
    const presentIds = present.map(({ id }) => id);
    if (await making.save(() => session.makeTeams(presentIds, teamCount))) onMade();
  }

  return (
    <Page
      back={back}
      group={groupLink}
      main={
        <Button
          label={making.isSaving ? 'Making teams…' : 'Make teams'}
          disabled={!canMake}
          onPress={make}
        />
      }
    >
      <PageScroll title="Who showed up?">
        <AttendanceList players={group.players} attendance={attendance} />
      </PageScroll>
      <TeamCount
        teamCount={teamCount}
        playerCount={present.length}
        label={`${teamCount} teams, ${present.length} here`}
        onChange={setTeamCount}
      />
      <SavingProblem saving={making} failure="The teams weren’t made." />
    </Page>
  );
}
