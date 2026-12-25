import { StyleSheet, Text, View } from 'react-native';

import { Button } from './Button';
import { colors, shared } from './style';
import { useIsSlow } from './useIsSlow';

/** With signal, sharing a change is quicker than this, so nothing flashes by. */
const SHOW_AFTER_MS = 1500;

type SharingNoticeProps = {
  hasUnsharedChanges: boolean;
  wasChangeRefused: boolean;
  onDismissRefused: () => void;
};

/** Says when changes made on this phone haven't reached everyone else. */
export function SharingNotice(props: SharingNoticeProps) {
  const { hasUnsharedChanges, wasChangeRefused, onDismissRefused } = props;
  const isWaiting = useIsSlow(hasUnsharedChanges, SHOW_AFTER_MS);
  if (!isWaiting && !wasChangeRefused) return null;
  return (
    <View style={styles.notice}>
      {isWaiting && (
        <Text role="status" style={styles.text}>
          Not shared yet. Your changes are saved on this phone and will be sent when the app
          is open and has signal.
        </Text>
      )}
      {wasChangeRefused && (
        <>
          <Text role="alert" style={shared.problem}>
            A change you made couldn’t be saved, so it was undone. Someone may have deleted
            what you changed.
          </Text>
          <Button label="OK" look="plain" onPress={onDismissRefused} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
    borderBottomWidth: 2,
    borderColor: colors.border,
  },
  text: { fontSize: 16, lineHeight: 22, fontWeight: '700', color: colors.text },
});
