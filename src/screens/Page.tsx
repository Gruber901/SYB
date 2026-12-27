import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { shared, targets } from './style';

/** Where a page's top left leads. */
export type PageLink = {
  /** The name of the page it opens. */
  label: string;
  disabled?: boolean;
  onPress: () => void;
};

type PageProps = {
  /** Given for a page that was opened from another. */
  back?: PageLink;
  /** The group's name, in place of Back on Play. */
  group?: PageLink;
  /** The one main button at the bottom, or what stands in for it, such as `<Missing>`. */
  main?: ReactNode;
  /** Uses the whole width of a wide window, for what is wider than a column. */
  isWide?: boolean;
  /** A `<PageScroll>`, then anything that stays in view above the main button. */
  children: ReactNode;
};

/** The layout of every page: Back at the top left, and one main button at the bottom. */
export function Page({ back, group, main, isWide, children }: PageProps) {
  return (
    <View style={[shared.screen, !isWide && shared.column]}>
      {back && (
        <TopLink link={back} text={`‹ ${back.label}`} accessibleLabel={`Back to ${back.label}`} />
      )}
      {group && (
        <TopLink link={group} text={`${group.label} ›`} accessibleLabel={`Open ${group.label}`} />
      )}
      {children}
      {main}
    </View>
  );
}

type PageScrollProps = {
  /** Left out by a page that shows its own, such as a `<TitleRow>`. */
  title?: string;
  children?: ReactNode;
};

/** The title and the part of a page that scrolls. */
export function PageScroll({ title, children }: PageScrollProps) {
  return (
    <ScrollView
      style={shared.scroll}
      contentContainerStyle={shared.content}
      keyboardShouldPersistTaps="handled"
    >
      {title !== undefined && (
        <Text role="heading" style={shared.title}>
          {title}
        </Text>
      )}
      {children}
    </ScrollView>
  );
}

/** A title with a button beside it, in place of the `title` of a `<PageScroll>`. */
export function TitleRow({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={shared.titleRow}>
      <Text role="heading" style={[shared.title, shared.besideButton]}>
        {title}
      </Text>
      {children}
    </View>
  );
}

type TopLinkProps = { link: PageLink; text: string; accessibleLabel: string };

function TopLink({ link, text, accessibleLabel }: TopLinkProps) {
  const { disabled = false, onPress } = link;
  return (
    <Pressable
      role="button"
      aria-label={accessibleLabel}
      disabled={disabled}
      onPress={onPress}
      style={[styles.topLink, disabled && shared.buttonDisabled]}
    >
      <Text numberOfLines={1} style={shared.heading}>
        {text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topLink: {
    minHeight: targets.other,
    minWidth: targets.other,
    maxWidth: '100%',
    alignSelf: 'flex-start',
    justifyContent: 'center',
    // Reaches into the space around it, so that it is easy to tap but takes little room.
    marginVertical: -8,
  },
});
