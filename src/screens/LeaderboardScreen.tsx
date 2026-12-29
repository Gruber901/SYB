import { Text } from 'react-native';

import type { GroupSession, Period } from '../session/groupSession';
import { describeDate } from './calendarDate';
import { LeaderTable, RECORD_COLUMNS, RING_COLUMNS } from './LeaderTable';
import { type GroupLink, Page, PageScroll } from './Page';
import { describeNone, PeriodChoices } from './PeriodChoices';
import { shared } from './style';

type LeaderboardScreenProps = {
  session: GroupSession;
  /** Whether it ranks Mario Kart players by rings. */
  isKart: boolean;
  period: Period;
  onChangePeriod: (period: Period) => void;
  onOpenPlayer: (playerId: string) => void;
  groupLink: GroupLink;
};

/** Shows everyone's record from the games that count, for all time or lately. */
export function LeaderboardScreen(props: LeaderboardScreenProps) {
  const { session, isKart, period, onChangePeriod, onOpenPlayer, groupLink } = props;
  const title = isKart ? 'Rings' : 'Leaderboard';
  const everything = isKart ? 'All games' : 'All games and starting totals';
  const { rows, from } = session.leaderboardFor(period);

  return (
    <Page group={groupLink}>
      <PageScroll title={title}>
        <Text role="status" style={shared.small}>
          {from === undefined ? everything : `${describeDate(from)} to today`}
        </Text>
        {rows.length === 0 ? (
          <Text role="status" style={shared.body}>
            {describeNone('games', period)}
          </Text>
        ) : (
          <LeaderTable
            label={title}
            rows={rows}
            columns={isKart ? RING_COLUMNS : RECORD_COLUMNS}
            onOpenPlayer={onOpenPlayer}
          />
        )}
      </PageScroll>
      <PeriodChoices period={period} onChange={onChangePeriod} />
    </Page>
  );
}
