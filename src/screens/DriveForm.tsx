import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { DriveResult, PlayerView } from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { Choice } from './Choice';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';

type DriveFormProps = {
  /** The name of whoever has the drive. */
  quarterback: string;
  /** Counts from 0. */
  order: number;
  /** Counts from 1. Missing in regulation. */
  overtimeRound?: number;
  offense: PlayerView[];
  disabled: boolean;
  onSave: (result: DriveResult) => Promise<void>;
};

/** Says whose drive is next, and records how it ended. */
export function DriveForm(props: DriveFormProps) {
  const { quarterback, order, overtimeRound, offense, disabled, onSave } = props;
  const [isTouchdown, setIsTouchdown] = useState<boolean>();
  /** A player's ID, or null for no catch. */
  const [caughtBy, setCaughtBy] = useState<string | null>();
  const saving = useSaving();
  const isBusy = disabled || saving.isSaving;
  const result = readResult();
  const turn = overtimeRound === undefined ? 'drive' : 'try';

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
          {overtimeRound === undefined
            ? `Drive ${order + 1}: ${quarterback}`
            : `Overtime round ${overtimeRound}: ${quarterback}`}
        </Text>
        {overtimeRound !== undefined && (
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
      <Button
        label={saving.isSaving ? 'Saving…' : `Save ${turn}`}
        disabled={isBusy || !result}
        onPress={() => result && saving.save(() => onSave(result))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 8 },
  catchers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  // Two or more side by side, so that a long list still fits.
  catcher: { flexGrow: 1, flexBasis: '30%' },
});
