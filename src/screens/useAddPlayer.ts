import { useState } from 'react';

import type { GroupSession } from '../session/groupSession';
import { useSaving } from './useSaving';

/** Holds the name of a player being added, and clears it once they are. */
export function useAddPlayer(session: GroupSession) {
  const [name, setName] = useState('');
  const saving = useSaving();
  const canAdd = !saving.isSaving && name.trim() !== '';

  /** Returns the new player, unless adding failed or the person left the screen. */
  async function add(): Promise<{ id: string; name: string } | undefined> {
    if (!canAdd) return undefined;
    let id = '';
    const isAdded = await saving.save(async () => {
      id = await session.addPlayer(name);
    });
    if (!isAdded) return undefined;
    setName('');
    return { id, name: name.trim() };
  }

  return { name, setName, saving, canAdd, add };
}
