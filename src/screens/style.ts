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
    padding: 20,
    gap: 20,
  },
  content: { flexGrow: 1, gap: 20 },
  title: { fontSize: 34, fontWeight: '800', color: colors.text },
  heading: { fontSize: 22, fontWeight: '700', color: colors.text },
  body: { fontSize: 20, lineHeight: 28, color: colors.text },
  problem: { fontSize: 20, lineHeight: 28, fontWeight: '600', color: colors.problem },
  input: {
    minHeight: 60,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    fontSize: 22,
    color: colors.text,
    backgroundColor: colors.background,
  },
  button: {
    minHeight: 64,
    paddingHorizontal: 20,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.action,
  },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { fontSize: 22, fontWeight: '700', color: colors.actionText },
});
