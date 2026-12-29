import { Text } from 'react-native';

import type { GroupSession, Period } from '../session/groupSession';
import { describeDate } from './calendarDate';
import { LeaderTable, RECORD_COLUMNS } from './LeaderTable';
import { type GroupLink, Page, PageScroll } from './Page';
import { describeNone, PeriodChoices } from './PeriodChoices';
import { shared } from './style';

type LeaderboardScreenProps = {
  session: GroupSession;
  period: Period;
  onChangePeriod: (period: Period) => void;
  onOpenPlayer: (playerId: string) => void;
  groupLink: GroupLink;
};

/** Shows everyone's record from the games that count, for all time or lately. */
export function LeaderboardScreen(props: LeaderboardScreenProps) {
  const { session, period, onChangePeriod, onOpenPlayer, groupLink } = props;
  const { rows, from } = session.leaderboardFor(period);

  return (
    <Page group={groupLink}>
      <PageScroll title="Leaderboard">
        <Text role="status" style={shared.small}>
          {from === undefined ? 'All games and starting totals' : `${describeDate(from)} to today`}
        </Text>
        {rows.length === 0 ? (
          <Text role="status" style={shared.body}>
            {describeNone('games', period)}
          </Text>
        ) : (
          <LeaderTable
            label="Leaderboard"
            rows={rows}
            columns={RECORD_COLUMNS}
            onOpenPlayer={onOpenPlayer}
          />
        )}
      </PageScroll>
      <PeriodChoices period={period} onChange={onChangePeriod} />
    </Page>
  );
}
