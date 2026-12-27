import { Text, View } from 'react-native';

import { fontFamily, shared } from './style';

type DateFieldProps = {
  label: string;
  /** Whether what is around it already shows the label. It is still read aloud. */
  hidesLabel?: boolean;
  /** Such as "2026-12-25", or empty while the date is incomplete. */
  value: string;
  onChange: (date: string) => void;
};

/** Opens the phone's own calendar. React Native has no date field, so this is the browser's. */
export function DateField({ label, hidesLabel, value, onChange }: DateFieldProps) {
  return (
    <View style={{ gap: 8 }}>
      {!hidesLabel && <Text style={shared.heading}>{label}</Text>}
      <View style={boxStyle}>
        <input
          type="date"
          aria-label={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          style={inputStyle}
        />
      </View>
    </View>
  );
}

// Together these match `shared.input`, which only React Native's own fields can use.
// The border and padding are on a box around the field, because iPhones add a date
// field's own to its width, which pushes it off the screen.
const { fontFamily: _, fontSize, color, ...boxStyle } = shared.input;

const inputStyle = {
  appearance: 'none',
  boxSizing: 'border-box',
  width: '100%',
  minWidth: 0,
  // Fills the box inside its border, so that all of its height can be tapped.
  height: 45,
  margin: 0,
  padding: 0,
  border: 0,
  backgroundColor: 'transparent',
  fontSize,
  color,
  fontFamily,
} as const;
