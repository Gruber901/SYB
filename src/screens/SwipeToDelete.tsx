import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { colors, targets } from './style';

type SwipeToDeleteProps = {
  /** Read aloud for the delete button, which only shows a trash can. */
  deleteLabel: string;
  disabled: boolean;
  onPress: () => void;
  /** Missing for a row that can't be deleted, which then doesn't slide. */
  onDelete?: () => void;
  children: ReactNode;
};

/**
 * A tappable row in a list that slides left to uncover a delete button. The
 * browser does the sliding: the row scrolls sideways, and snaps open or closed.
 */
export function SwipeToDelete(props: SwipeToDeleteProps) {
  const { deleteLabel, disabled, onPress, onDelete, children } = props;
  const row = useRef<HTMLDivElement>(null);
  const isOpen = () => (row.current?.scrollLeft ?? 0) > 0;

  // Touching anything else slides the row closed.
  useEffect(() => {
    const onTouch = (event: PointerEvent) => {
      if (isOpen() && !row.current?.contains(event.target as Node)) close();
    };
    document.addEventListener('pointerdown', onTouch);
    return () => document.removeEventListener('pointerdown', onTouch);
  }, []);

  function press() {
    if (isOpen()) close();
    else onPress();
  }

  function close() {
    const element = row.current;
    if (!element) return;
    // Any change to the page would otherwise snap the row open again midway.
    element.style.scrollSnapType = 'none';
    element.scrollTo({ left: 0, behavior: prefersLessMotion() ? 'instant' : 'smooth' });
    setTimeout(() => {
      // In case a slow phone hasn't finished, which would snap it open again.
      element.scrollLeft = 0;
      element.style.scrollSnapType = SNAP;
    }, CLOSING_MS);
  }

  return (
    <div ref={row} style={rowStyle}>
      <div style={contentStyle}>
        <Pressable role="button" onPress={press} style={styles.content}>
          {children}
        </Pressable>
      </div>
      {onDelete && (
        <div style={deleteStyle}>
          <Pressable
            role="button"
            aria-label={deleteLabel}
            disabled={disabled}
            onPress={onDelete}
            style={styles.delete}
          >
            <TrashCan />
          </Pressable>
        </div>
      )}
    </div>
  );
}

/** Whether the phone's Reduce Motion setting is on. */
function prefersLessMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function TrashCan() {
  return (
    <svg
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke={colors.actionText}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
    </svg>
  );
}

/** Makes the row stop only when it is fully open or closed. */
const SNAP = 'x mandatory';

/** About as long as browsers take to slide the row closed. */
const CLOSING_MS = 500;

const rowStyle: CSSProperties = {
  display: 'flex',
  overflowX: 'auto',
  overflowY: 'hidden',
  scrollSnapType: SNAP,
  scrollbarWidth: 'none',
  // Keeps a swipe from also going back a page.
  overscrollBehaviorX: 'contain',
  borderBottom: `1px solid ${colors.line}`,
};
const contentStyle: CSSProperties = { flex: '0 0 100%', scrollSnapAlign: 'start' };
const deleteStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  // Space between the game and the button.
  paddingLeft: 16,
  scrollSnapAlign: 'end',
};

const styles = StyleSheet.create({
  content: { width: '100%', minHeight: targets.playing, paddingVertical: 8, gap: 2 },
  delete: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.problem,
  },
});
