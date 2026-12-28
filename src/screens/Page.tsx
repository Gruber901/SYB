import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { GroupType } from '../session/groupSession';
import { GroupBadge } from './GroupBadge';
import { GROUP_TYPES } from './groupTypes';
import { Icon, type IconName } from './Icon';
import { shared, targets } from './style';

/** Where a page's top left leads. */
export type PageLink = {
  /** The name of the page it opens. */
  label: string;
  disabled?: boolean;
  onPress: () => void;
};

/** Leads to the page of the open group. */
export type GroupLink = PageLink & { type: GroupType };

type PageProps = {
  /** Given for a page that was opened from another. */
  back?: PageLink;
  /** The group's name, in place of Back on the first page of a tab. */
  group?: GroupLink;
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
        <TopLink
          link={group}
          type={group.type}
          text={`${group.label} ›`}
          accessibleLabel={`Open ${group.label}`}
        />
      )}
      {children}
      {main}
    </View>
  );
}

type PageScrollProps = {
  /** Left out by a page that shows its own, such as a `<TitleRow>`. */
  title?: string;
  /** Beside the title, on a page about a group, a bracket or games. */
  icon?: IconName;
  /** Shows a group's type with the title, in place of an icon. */
  groupType?: GroupType;
  children?: ReactNode;
};

/** The title and the part of a page that scrolls. */
export function PageScroll({ title, icon, groupType, children }: PageScrollProps) {
  return (
    <ScrollView
      style={shared.scroll}
      contentContainerStyle={shared.content}
      keyboardShouldPersistTaps="handled"
    >
      {title !== undefined && (
        <View style={styles.title}>
          {icon && <Icon name={icon} size={30} />}
          {groupType && <GroupBadge type={groupType} />}
          <View style={styles.titleText}>
            {groupType && <Text style={shared.small}>{GROUP_TYPES[groupType].name}</Text>}
            <Text role="heading" style={shared.title}>
              {title}
            </Text>
          </View>
        </View>
      )}
      {children}
    </ScrollView>
  );
}

type TitleRowProps = {
  title: string;
  /** A small line over the title. */
  above: ReactNode;
  /** The button. */
  children: ReactNode;
};

/** A title with a button beside it, in place of the `title` of a `<PageScroll>`. */
export function TitleRow({ title, above, children }: TitleRowProps) {
  return (
    <View style={shared.titleRow}>
      <View style={shared.besideButton}>
        {above}
        <Text role="heading" style={shared.title}>
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

type TopLinkProps = {
  link: PageLink;
  /** Of the group it leads to. */
  type?: GroupType;
  text: string;
  accessibleLabel: string;
};

function TopLink({ link, type, text, accessibleLabel }: TopLinkProps) {
  const { disabled = false, onPress } = link;
  const look = type && GROUP_TYPES[type];
  return (
    <Pressable
      role="button"
      aria-label={accessibleLabel}
      disabled={disabled}
      onPress={onPress}
      style={[styles.topLink, disabled && shared.buttonDisabled]}
    >
      {look && <Icon name={look.icon} size={20} color={look.accent} />}
      <Text numberOfLines={1} style={[shared.heading, styles.topText, look && { color: look.accent }]}>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    // Reaches into the space around it, so that it is easy to tap but takes little room.
    marginVertical: -8,
  },
  topText: { flexShrink: 1 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  // Lets a long title wrap beside its icon.
  titleText: { flex: 1 },
});
