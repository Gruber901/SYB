/** Fields every stored record has. Times are milliseconds since 1970. */
export type RecordFields = {
  id: string;
  createdAt: number;
  updatedAt: number;
  /** Sign-in ID of whoever last changed the record. */
  updatedBy: string;
  deleted: boolean;
};

export type GroupRecord = RecordFields & {
  kind: 'group';
  name: string;
  /** Sign-in ID of the member who created the group. */
  creatorId: string;
};

export type PlayerRecord = RecordFields & {
  kind: 'player';
  groupId: string;
  name: string;
};

/** A member's `id` is their sign-in ID, so a person has one per group. */
export type MemberRecord = RecordFields & {
  kind: 'member';
  groupId: string;
  playerId: string;
};

export type StoredRecord = GroupRecord | PlayerRecord | MemberRecord;

export type GroupData = {
  group: GroupRecord;
  players: PlayerRecord[];
  members: MemberRecord[];
};

export type Unsubscribe = () => void;

/** Everything the group session needs from the shared database. */
export interface Storage {
  /** Signs in without asking the person anything, and returns their sign-in ID. */
  signIn(): Promise<string>;

  /** Saves the records together: either all of them are saved or none are. */
  write(records: StoredRecord[]): Promise<void>;

  /** Reports the person's member records now and after every change. */
  watchMemberships(
    userId: string,
    onData: (members: MemberRecord[]) => void,
    onError: (error: Error) => void,
  ): Unsubscribe;

  /** Reports a group's records, once all are loaded and after every change. */
  watchGroup(
    groupId: string,
    onData: (data: GroupData) => void,
    onError: (error: Error) => void,
  ): Unsubscribe;
}
