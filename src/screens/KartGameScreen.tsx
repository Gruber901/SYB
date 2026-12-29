import { useState } from 'react';
import { Text, View } from 'react-native';

import {
  bothSides,
  type GameChanges,
  type GameView,
  type GroupSession,
  type GroupView,
} from '../session/groupSession';
import { ButtonWithWarning } from './ButtonWithWarning';
import { DateFoldout } from './DateFoldout';
import { describeMissingRacers, toKartGame } from './kartGame';
import { LastChangedBy } from './LastChangedBy';
import { MainButton } from './MainButton';
import { Page, type PageLink, PageScroll } from './Page';
import { PlayerChoices } from './PlayerChoices';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';
import { WinnerChoices } from './WinnerChoices';

type KartGameScreenProps = {
  session: GroupSession;
  group: GroupView;
  game: GameView;
  onSaved: () => void;
  onDeleted: () => void;
  back: PageLink;
};

/** Changes who raced in a saved Mario Kart game, who won or when it was, or deletes it. */
export function KartGameScreen(props: KartGameScreenProps) {
  const { session, group, game, onSaved, onDeleted, back } = props;
  // What was there on opening. Only what differs from it is saved, so that
  // changes made meanwhile on another phone aren't undone.
  const [opened] = useState(game);
  const openedRacers = bothSides(opened.sides);
  const openedIds = openedRacers.map(({ id }) => id);
  const openedWinnerId = opened.sides.a[0]?.id;
  const [racerIds, setRacerIds] = useState(openedIds);
  const [winnerId, setWinnerId] = useState(openedWinnerId);
  const [date, setDate] = useState(opened.date);
  const saving = useSaving();

  // Someone hidden is listed only if they are in the game.
  const selectable = [
    ...group.players,
    ...openedRacers.filter(({ id }) => !group.players.some((player) => player.id === id)),
  ];
  const racers = selectable.filter(({ id }) => racerIds.includes(id));
  const winner = racers.find(({ id }) => id === winnerId);
  const changes = listChanges();
  const missing = describeMissing();

  function listChanges(): GameChanges {
    const newDate = date === opened.date ? {} : { date };
    const areSameRacers =
      racers.length === openedIds.length && racers.every(({ id }) => openedIds.includes(id));
    if (!winner || (areSameRacers && winnerId === openedWinnerId)) return newDate;
    return { ...newDate, ...toKartGame(racers, winner) };
  }

  function describeMissing(): string | undefined {
    const missingRacers = describeMissingRacers(racers, winner);
    if (missingRacers !== undefined) return missingRacers;
    if (date === '') return 'Choose the date to save';
    if (Object.keys(changes).length === 0) return 'Nothing has changed yet';
    return undefined;
  }

  function toggle(playerId: string) {
    setRacerIds((ids) =>
      ids.includes(playerId) ? ids.filter((id) => id !== playerId) : [...ids, playerId],
    );
  }

  async function save() {
    if (await saving.save(() => session.editGame(game.id, changes))) onSaved();
  }

  async function deleteGame() {
    if (await saving.save(() => session.deleteGame(game.id))) onDeleted();
  }

  return (
    <Page
      back={back}
      main={
        <MainButton
          label="Save game"
          missing={missing}
          isSaving={saving.isSaving}
          onPress={save}
        />
      }
    >
      <PageScroll title="Change game" icon="ring">
        <LastChangedBy player={opened.lastChangedBy} />
        <WinnerChoices racers={racers} winner={winner} onChoose={setWinnerId} />
        <View style={{ gap: 8 }}>
          <Text role="heading" style={shared.heading}>
            Who raced?
          </Text>
          <PlayerChoices
            players={selectable}
            isChosen={(player) => racers.includes(player)}
            onPress={toggle}
          />
        </View>
        <DateFoldout date={date} onChange={setDate} />
        <ButtonWithWarning
          label="Delete game"
          warning="Delete this game? It stops counting for everyone. You can restore it from “Recently deleted” in History."
          confirmLabel="Yes, delete"
          disabled={saving.isSaving}
          onConfirm={deleteGame}
        />
      </PageScroll>
      <SavingProblem saving={saving} failure="The change wasn’t saved." />
    </Page>
  );
}
