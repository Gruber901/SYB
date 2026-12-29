import { StyleSheet, Text, View } from 'react-native';

import type { CountRow, GroupSession, Period, PlayerView } from '../session/groupSession';
import { describeDate } from './calendarDate';
import { Choice } from './Choice';
import {
  type LeaderColumn,
  LeaderTable,
  MAIN_WIDTH,
  RECORD_COLUMNS_WITHOUT_TIES,
} from './LeaderTable';
import { type GroupLink, Page, PageScroll } from './Page';
import { describeNone, PeriodChoices } from './PeriodChoices';
import { shared } from './style';

const VIEWS = [
  { view: 'bowls-won', label: 'Bowls won' },
  { view: 'wins', label: 'Wins' },
  { view: 'touchdowns', label: 'Touchdowns' },
] as const;

export type LeadersView = (typeof VIEWS)[number]['view'];

type BowlLeadersScreenProps = {
  session: GroupSession;
  view: LeadersView;
  onChangeView: (view: LeadersView) => void;
  period: Period;
  onChangePeriod: (period: Period) => void;
  onOpenPlayer: (playerId: string) => void;
  groupLink: GroupLink;
};

/** Ranks the players of a bowl group by bowls won, by wins and by touchdowns. */
export function BowlLeadersScreen(props: BowlLeadersScreenProps) {
  const { session, view, onChangeView, period, onChangePeriod, onOpenPlayer, groupLink } = props;
  const { rows, from } = session.leaderboardFor(period);
  const { bowlsWon, thrown, caught } = session.bowlLeadersFor(period);

  /** `things` are what is missing without any rows. */
  function renderList<Row extends { player: PlayerView; rank: number }>(
    label: string,
    listed: Row[],
    columns: LeaderColumn<Row>[],
    things: string,
  ) {
    return listed.length === 0 ? (
      <Text role="status" style={shared.body}>
        {describeNone(things, period)}
      </Text>
    ) : (
      <LeaderTable label={label} rows={listed} columns={columns} onOpenPlayer={onOpenPlayer} />
    );
  }

  return (
    <Page group={groupLink}>
      <PageScroll title="Leaders">
        <View role="group" aria-label="Leaders by" style={styles.views}>
          {VIEWS.map((choice) => (
            <View key={choice.view} style={styles.view}>
              <Choice
                label={choice.label}
                isChosen={choice.view === view}
                isCompact
                onPress={() => onChangeView(choice.view)}
              />
            </View>
          ))}
        </View>
        <Text role="status" style={shared.small}>
          {from === undefined ? 'All bowls' : `${describeDate(from)} to today`}
        </Text>
        {view === 'bowls-won' &&
          renderList('Bowls won', bowlsWon, countColumns('Bowls'), 'bowls won')}
        {view === 'wins' && renderList('Wins', rows, RECORD_COLUMNS_WITHOUT_TIES, 'matchups')}
        {view === 'touchdowns' && (
          <>
            <View>
              <Text role="heading" style={shared.heading}>Thrown</Text>
              {renderList('Thrown', thrown, TOUCHDOWN_COLUMNS, 'touchdowns thrown')}
            </View>
            <View>
              <Text role="heading" style={shared.heading}>Caught</Text>
              {renderList('Caught', caught, TOUCHDOWN_COLUMNS, 'touchdowns caught')}
            </View>
          </>
        )}
      </PageScroll>
      <PeriodChoices period={period} onChange={onChangePeriod} />
    </Page>
  );
}

function countColumns(label: string, spokenLabel?: string): LeaderColumn<CountRow>[] {
  return [{ label, spokenLabel, width: MAIN_WIDTH, isMain: true, valueOf: (row) => row.count }];
}

const TOUCHDOWN_COLUMNS = countColumns('TD', 'Touchdowns');

const styles = StyleSheet.create({
  views: { flexDirection: 'row', gap: 8 },
  view: { flexGrow: 1 },
});
