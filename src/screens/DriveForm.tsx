import { type ReactNode, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { DriveChange, DriveResult, DriveView, PlayerView } from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { Choice } from './Choice';
import { Missing } from './Missing';
import { Page, type PageLink, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';
import { Warning } from './Warning';

type DriveFormProps = {
  title: string;
  back: PageLink;
  /** What the page shows above the questions. */
  children: ReactNode;
  /** Stays in view above the main button. */
  footer?: ReactNode;
  /** Whether it is one of overtime's tries. */
  isTry: boolean;
  offense: PlayerView[];
  /** Whether a touchdown has to say who caught it. */
  needsCatcher: boolean;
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

/** A page that asks how a drive ended and then who caught it. Or corrects one. */
export function DriveForm(props: DriveFormProps) {
  const { title, back, children, footer, isTry, offense, needsCatcher, disabled } = props;
  const { correction, onSave } = props;
  const recorded = correction?.drive;
  const [isTouchdown, setIsTouchdown] = useState(recorded?.isTouchdown);
  const [catcherId, setCatcherId] = useState(recorded?.caughtBy?.id);
  const [isAsking, setIsAsking] = useState(false);
  const saving = useSaving();
  const isBusy = disabled || saving.isSaving;
  // An earlier drive may have been caught by someone who has since left.
  const asksCatcher = needsCatcher || (correction !== undefined && offense.length > 0);
  const turn = isTry ? 'try' : 'drive';
  const result = readResult();
  const missing = describeMissing();
  const change = result && missing === undefined ? correction?.check(result) : undefined;
  const warning = change && correction?.describe(change);
  const save = () => result && saving.save(() => onSave(result, change));

  /** Missing until every question that needs an answer has one. */
  function readResult(): DriveResult | undefined {
    if (isTouchdown === undefined) return undefined;
    if (!isTouchdown || !asksCatcher) return { isTouchdown };
    // Another phone may have changed the sides since the catcher was tapped.
    const catcher = offense.find(({ id }) => id === catcherId);
    if (!catcher && needsCatcher) return undefined;
    return { isTouchdown, caughtBy: catcher?.id };
  }

  function describeMissing(): string | undefined {
    if (isTouchdown === undefined) return `Tap how the ${turn} ended to save`;
    if (!result) return 'Tap who caught it to save';
    const isSameCatch = !result.isTouchdown || result.caughtBy === recorded?.caughtBy?.id;
    if (recorded?.isTouchdown === isTouchdown && isSameCatch) return 'Nothing is changed yet';
    return undefined;
  }

  function describeMain() {
    if (isAsking && warning) {
      return (
        <Warning
          warning={warning}
          confirmLabel={`Yes, correct the ${turn}`}
          canConfirm={!isBusy}
          canCancel={!saving.isSaving}
          onConfirm={save}
          onCancel={() => setIsAsking(false)}
        />
      );
    }
    if (missing !== undefined) return <Missing text={missing} />;
    return (
      <Button
        label={saving.isSaving ? 'Saving…' : `Save ${turn}`}
        disabled={isBusy}
        onPress={warning ? () => setIsAsking(true) : save}
      />
    );
  }

  const outcome = (label: string, value: boolean) => (
    <Choice
      label={label}
      isChosen={isTouchdown === value}
      disabled={isBusy}
      onPress={() => setIsTouchdown(value)}
    />
  );
  return (
    <Page back={back} main={describeMain()}>
      <PageScroll title={title}>
        {children}
        <View role="group" aria-label={`How did the ${turn} end?`} style={styles.question}>
          <Text style={shared.heading}>How did the {turn} end?</Text>
          <ButtonPair
            left={outcome('Touchdown', true)}
            right={outcome('No touchdown', false)}
          />
        </View>
        {isTouchdown && asksCatcher && (
          <View role="group" aria-label="Who caught it?" style={styles.question}>
            <Text style={shared.heading}>Who caught it?</Text>
            <View style={styles.catchers}>
              {offense.map(({ id, name }) => (
                <View key={id} style={styles.catcher}>
                  <Choice
                    label={name}
                    isChosen={catcherId === id}
                    disabled={isBusy}
                    onPress={() => setCatcherId(id)}
                  />
                </View>
              ))}
            </View>
          </View>
        )}
      </PageScroll>
      {footer}
      <SavingProblem saving={saving} failure={`The ${turn} wasn’t saved.`} />
      {correction && !(isAsking && warning) && (
        <Button
          label="Cancel"
          look="plain"
          disabled={saving.isSaving}
          onPress={correction.onCancel}
        />
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  question: { gap: 8 },
  catchers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  // Two or more side by side, so that a long list still fits.
  catcher: {
    flexGrow: 1,
    flexBasis: '30%',
    maxWidth: '100%',
    // Wide enough for the longest word of a name, so that it isn’t split.
    ...({ minWidth: 'min-content' } as object),
  },
});
