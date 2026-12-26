import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { DriveChange, DriveResult, DriveView, PlayerView } from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { Choice } from './Choice';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';
import { Warning } from './Warning';

type DriveFormProps = {
  /** The name of whoever has the drive. */
  quarterback: string;
  /** Counts from 0. */
  order: number;
  /** Counts from 1. Missing in regulation. */
  overtimeRound?: number;
  offense: PlayerView[];
  disabled: boolean;
  /** Given to correct a drive that was recorded, rather than record the next one. */
  correction?: {
    drive: DriveView;
    check: (result: DriveResult) => DriveChange;
    /** Warns what the change takes away, if anything. */
    describe: (change: DriveChange) => string | undefined;
    onCancel: () => void;
  };
  /** For a correction, also given what the person was warned of. */
  onSave: (result: DriveResult, change?: DriveChange) => Promise<void>;
};

/** Says whose drive is next, and records how it ended. Or corrects one. */
export function DriveForm(props: DriveFormProps) {
  const { quarterback, order, overtimeRound, offense, disabled, correction, onSave } = props;
  const [isTouchdown, setIsTouchdown] = useState(correction?.drive.isTouchdown);
  /** A player's ID, or null for no catch. */
  const [caughtBy, setCaughtBy] = useState(readCatcher(correction?.drive));
  const [isAsking, setIsAsking] = useState(false);
  const saving = useSaving();
  const isBusy = disabled || saving.isSaving;
  const result = readResult();
  const turn = overtimeRound === undefined ? 'drive' : 'try';
  const title =
    overtimeRound === undefined
      ? `Drive ${order + 1}: ${quarterback}`
      : `Overtime round ${overtimeRound}: ${quarterback}`;
  const isUnchanged =
    correction !== undefined &&
    isTouchdown === correction.drive.isTouchdown &&
    (!isTouchdown || caughtBy === readCatcher(correction.drive));
  const canSave = !isBusy && result !== undefined && !isUnchanged;
  const change = result && !isUnchanged ? correction?.check(result) : undefined;
  const warning = change && correction?.describe(change);
  const save = () => result && saving.save(() => onSave(result, change));

  function readResult(): DriveResult | undefined {
    if (isTouchdown === false) return { isTouchdown };
    if (!isTouchdown || caughtBy === undefined) return undefined;
    return { isTouchdown, caughtBy: caughtBy ?? undefined };
  }

  const outcome = (label: string, value: boolean) => (
    <Choice
      label={label}
      isChosen={isTouchdown === value}
      disabled={isBusy}
      onPress={() => setIsTouchdown(value)}
    />
  );
  const catcher = (label: string, value: string | null) => (
    <View key={value} style={styles.catcher}>
      <Choice
        label={label}
        isChosen={caughtBy === value}
        disabled={isBusy}
        onPress={() => setCaughtBy(value)}
      />
    </View>
  );
  return (
    <View style={styles.form}>
      <View role="status">
        <Text style={shared.heading}>
          {correction ? `Correction to ${title}` : title}
        </Text>
        {overtimeRound !== undefined && !correction && (
          <Text style={shared.body}>One try from the 10-yard line.</Text>
        )}
      </View>
      <ButtonPair left={outcome('Touchdown', true)} right={outcome('No touchdown', false)} />
      {isTouchdown && (
        <View role="group" aria-label="Who caught it?" style={styles.form}>
          <Text style={shared.heading}>Who caught it?</Text>
          <View style={styles.catchers}>
            {offense.map(({ id, name }) => catcher(name, id))}
            {catcher('No catch', null)}
          </View>
        </View>
      )}
      <SavingProblem saving={saving} failure={`The ${turn} wasn’t saved.`} />
      {isAsking && warning ? (
        <Warning
          warning={warning}
          confirmLabel={`Yes, correct the ${turn}`}
          canConfirm={canSave}
          canCancel={!saving.isSaving}
          onConfirm={save}
          onCancel={() => setIsAsking(false)}
        />
      ) : (
        <>
          <Button
            label={saving.isSaving ? 'Saving…' : `Save ${turn}`}
            disabled={!canSave}
            onPress={warning ? () => setIsAsking(true) : save}
          />
          {correction && (
            <Button
              label="Cancel"
              look="plain"
              disabled={saving.isSaving}
              onPress={correction.onCancel}
            />
          )}
        </>
      )}
    </View>
  );
}

/** Who caught a touchdown, or null for no catch. Missing without a touchdown. */
function readCatcher(drive: DriveView | undefined): string | null | undefined {
  return drive?.isTouchdown ? (drive.caughtBy?.id ?? null) : undefined;
}

const styles = StyleSheet.create({
  form: { gap: 8 },
  catchers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  // Two or more side by side, so that a long list still fits.
  catcher: { flexGrow: 1, flexBasis: '30%' },
});
