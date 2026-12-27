import { useState } from 'react';
import { View } from 'react-native';

import type { Sides, TeamView } from '../session/groupSession';
import { Missing } from './Missing';
import { Page, type PageLink, PageScroll } from './Page';
import { shared, teamColor } from './style';
import { TeamChoice } from './TeamChoice';

type PickTeamsScreenProps = {
  /** The current teams that have players. */
  playable: TeamView[];
  /** Called on tapping the second team. The first one tapped is shown first. */
  onPicked: (teams: Sides<TeamView>) => void;
  back: PageLink;
};

/** Asks which two of the current teams played. */
export function PickTeamsScreen({ playable, onPicked, back }: PickTeamsScreenProps) {
  const [firstNumber, setFirstNumber] = useState<number>();
  // Missing if another phone has since made fewer teams.
  const first = playable.find(({ number }) => number === firstNumber);

  function pick(team: TeamView) {
    if (!first) setFirstNumber(team.number);
    else if (team === first) setFirstNumber(undefined);
    else onPicked({ a: first, b: team });
  }

  return (
    <Page
      back={back}
      main={
        <Missing
          text={first ? `Tap the team that played Team ${first.number}` : 'Tap the two teams'}
        />
      }
    >
      <PageScroll title="Which teams played?">
        <View style={shared.grid}>
          {playable.map((team) => (
            <TeamChoice
              key={team.number}
              name={`Team ${team.number}`}
              players={team.players.map(({ name }) => name)}
              color={teamColor(team.number)}
              isChosen={team === first}
              onPress={() => pick(team)}
            />
          ))}
        </View>
      </PageScroll>
    </Page>
  );
}
