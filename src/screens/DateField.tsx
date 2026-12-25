import { StyleSheet, Text, View } from 'react-native';

import { shared } from './style';

type DateFieldProps = {
  label: string;
  /** Such as "2026-12-25", or empty while the date is incomplete. */
  value: string;
  onChange: (date: string) => void;
};

/** Opens the phone's own calendar. React Native has no date field, so this is the browser's. */
export function DateField({ label, value, onChange }: DateFieldProps) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={shared.heading}>{label}</Text>
      <input
        type="date"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        style={inputStyle}
      />
    </View>
  );
}

const inputStyle = {
  // Matches `shared.input`, which only React Native's own fields can use.
  ...StyleSheet.flatten(shared.input),
  boxSizing: 'border-box',
  width: '100%',
  minWidth: 0,
  padding: '0 16px',
  borderStyle: 'solid',
  fontFamily: 'system-ui, sans-serif',
} as const;
