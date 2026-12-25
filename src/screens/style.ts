import { StyleSheet } from 'react-native';

export const colors = {
  background: '#ffffff',
  text: '#10151c',
  border: '#5b6572',
  action: '#0b4f2f',
  actionText: '#ffffff',
  problem: '#9b1c1c',
};

/** Shared by every screen: large, high contrast, main action at the bottom. */
export const shared = StyleSheet.create({
  screen: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    padding: 16,
    gap: 14,
  },
  content: { flexGrow: 1, gap: 14 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  heading: { fontSize: 18, fontWeight: '700', color: colors.text },
  body: { fontSize: 17, lineHeight: 24, color: colors.text },
  problem: { fontSize: 17, lineHeight: 24, fontWeight: '600', color: colors.problem },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    // Under 16, iPhones zoom in on a field when it is tapped.
    fontSize: 18,
    color: colors.text,
    backgroundColor: colors.background,
  },
  button: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.action,
  },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { fontSize: 18, fontWeight: '700', color: colors.actionText },
});
