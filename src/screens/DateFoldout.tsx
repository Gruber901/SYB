import { useState } from 'react';

import { describeDate } from './calendarDate';
import { DateField } from './DateField';
import { Foldout } from './Foldout';

type DateFoldoutProps = {
  /** Empty while the date is incomplete. */
  date: string;
  onChange: (date: string) => void;
};

/** When a game was played, on one line that opens. */
export function DateFoldout({ date, onChange }: DateFoldoutProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Foldout
      label="Date"
      value={date === '' ? 'Not chosen' : describeDate(date)}
      isOpen={isOpen}
      onToggle={() => setIsOpen(!isOpen)}
    >
      <DateField label="Date" hidesLabel value={date} onChange={onChange} />
    </Foldout>
  );
}
