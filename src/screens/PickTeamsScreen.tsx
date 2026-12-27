import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import type { Sides, TeamView } from '../session/groupSession';
import { Page, type PageLink, PageScroll } from './Page';
import { colors, shared, targets, teamColor } from './style';

type PickTeamsScreenProps = {
  /** The current teams that have players. */
  playable: TeamView[];
  /** Called on tapping the second team. The first one tapped is side A. */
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
    <Page back={back}>
      <PageScroll title="Which teams played?">
        <Text role="status" style={shared.body}>
          {first ? `Now tap the team that played Team ${first.number}.` : 'Tap two teams.'}
        </Text>
        {playable.map((team) => {
          const isChosen = team === first;
          const textColor = isChosen && styles.chosenText;
          return (
            <Pressable
              key={team.number}
              role="button"
              aria-pressed={isChosen}
              onPress={() => pick(team)}
              style={[
                styles.team,
                { backgroundColor: teamColor(team.number) },
                isChosen && styles.chosen,
              ]}
            >
              <Text style={[shared.heading, textColor]}>
                {isChosen && '✓ '}Team {team.number}
              </Text>
              <Text style={[shared.body, textColor]}>
                {team.players.map(({ name }) => name).join(', ')}
              </Text>
            </Pressable>
          );
        })}
      </PageScroll>
    </Page>
  );
}

const styles = StyleSheet.create({
  team: {
    minHeight: targets.playing,
    padding: 10,
    gap: 4,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
  },
  chosen: { borderColor: colors.action, backgroundColor: colors.action },
  chosenText: { color: colors.actionText },
});
