import { useState } from 'react';

import type { GroupSession, GroupView, PlayerView, TeamView } from '../session/groupSession';
import type { Saving } from './useSaving';
import { useAddPlayer } from './useAddPlayer';

export type Attendance = {
  /** Those chosen who are still on the active list. */
  present: PlayerView[];
  toggle(playerId: string): void;
  clear(): void;
  newName: string;
  setNewName(name: string): void;
  adding: Saving;
  canAdd: boolean;
  /** Adds someone new to the group, and chooses them. */
  addNew(): Promise<void>;
};

/** Tracks who showed up, starting from everyone on the teams given. */
export function useAttendance(
  session: GroupSession,
  group: GroupView,
  teams: TeamView[] = [],
): Attendance {
  const [chosenIds, setChosenIds] = useState<ReadonlySet<string>>(
    () => new Set(teams.flatMap(({ players }) => players.map(({ id }) => id))),
  );
  const { name, setName, saving, canAdd, add } = useAddPlayer(session);
  return {
    // Someone chosen here may since have been hidden or deleted on another phone.
    present: group.players.filter(({ id }) => chosenIds.has(id)),
    toggle(playerId) {
      setChosenIds((ids) => {
        const next = new Set(ids);
        if (!next.delete(playerId)) next.add(playerId);
        return next;
      });
    },
    clear: () => setChosenIds(new Set()),
    newName: name,
    setNewName: setName,
    adding: saving,
    canAdd,
    async addNew() {
      const added = await add();
      if (added) setChosenIds((ids) => new Set(ids).add(added.id));
    },
  };
}
