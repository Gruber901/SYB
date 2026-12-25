import qrcode from 'qrcode-generator';
import { useEffect, useMemo, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { GroupSession, GroupView } from '../session/groupSession';
import { Button } from './Button';
import { SavingProblem } from './SavingProblem';
import { type ShareResult, shareLink } from './shareLink';
import { shared } from './style';
import { useSaving } from './useSaving';

type InviteScreenProps = { session: GroupSession; group: GroupView; onDone: () => void };

/** Shows the group's invite as a QR code and a link to share. */
export function InviteScreen({ session, group, onDone }: InviteScreenProps) {
  const { inviteLink } = group;
  const [shareResult, setShareResult] = useState<ShareResult>();
  const saving = useSaving();

  const prepare = () => saving.save(() => session.createInvite());
  useEffect(() => {
    if (inviteLink === undefined) prepare();
    // Only when the screen opens; after a failure, the person tries again.
  }, []);

  async function share(link: string) {
    setShareResult(undefined);
    setShareResult(await shareLink(`Join ${group.name}`, link));
  }

  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          Invite friends
        </Text>
        {inviteLink === undefined ? (
          !saving.hasFailed && <Text style={shared.body}>Preparing the invite…</Text>
        ) : (
          <>
            <Text style={shared.body}>
              Point a phone’s camera at this code, or share the link. Anyone who has it can
              join {group.name}.
            </Text>
            <QrCode link={inviteLink} />
            <Text selectable style={shared.body}>
              {inviteLink}
            </Text>
          </>
        )}
      </ScrollView>
      {inviteLink === undefined && (
        <SavingProblem saving={saving} failure="The invite wasn’t made." />
      )}
      {shareResult === 'copied' && (
        <Text role="status" style={shared.body}>
          The link was copied.
        </Text>
      )}
      {shareResult === 'failed' && (
        <Text role="alert" style={shared.problem}>
          The link couldn’t be shared. Select it above and copy it.
        </Text>
      )}
      <Button label="Back to players" look="plain" onPress={onDone} />
      {inviteLink === undefined ? (
        <Button label="Try again" disabled={!saving.hasFailed} onPress={prepare} />
      ) : (
        <Button label="Share link" onPress={() => share(inviteLink)} />
      )}
    </View>
  );
}

function QrCode({ link }: { link: string }) {
  const uri = useMemo(() => {
    const code = qrcode(0, 'M');
    code.addData(link);
    code.make();
    // Cameras need a blank margin of 4 cells around the code.
    const cellSize = 8;
    return code.createDataURL(cellSize, 4 * cellSize);
  }, [link]);
  return <Image source={{ uri }} alt="QR code of the invite link" style={styles.qrCode} />;
}

const styles = StyleSheet.create({
  qrCode: { width: '100%', maxWidth: 320, aspectRatio: 1, alignSelf: 'center' },
});
