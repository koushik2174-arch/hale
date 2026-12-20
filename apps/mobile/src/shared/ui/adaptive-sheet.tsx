import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from 'react-native-gesture-handler';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { colors, motion, radius, shadows, spacing } from '@/shared/theme';
import { haptics } from '../lib/haptics';
import { copy } from './copy';
import { Text } from './text';
import { useBreakpoint } from './use-breakpoint';

export interface AdaptiveSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

const SIDE_PANEL_WIDTH = 400;
const MODAL_MAX_WIDTH = 560;
const EASE_OUT = Easing.bezier(...motion.easeOut);

/** Where a flick would come to rest: velocity, not distance, decides a dismissal. */
function project(velocity: number): number {
  'worklet';
  const deceleration = 0.998;
  return ((velocity / 1000) * deceleration) / (1 - deceleration);
}

function rubberband(overshoot: number, dimension: number): number {
  'worklet';
  const c = 0.55;
  return (overshoot * dimension * c) / (dimension + c * Math.abs(overshoot));
}

/**
 * One surface, three shapes (docs/DESIGN.md "Adaptive surfaces"): a draggable bottom sheet on
 * phones, a centred modal on tablets, a right-hand side panel on desktop. Screens open it the same
 * way everywhere, so no screen ever branches on the platform or window size.
 */
export function AdaptiveSheet({ open, onClose, title, children }: AdaptiveSheetProps) {
  const shape = useBreakpoint();
  const reduceMotion = useReducedMotion();
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [mounted, setMounted] = useState(open);
  const progress = useSharedValue(0);
  const drag = useSharedValue(0);
  const dragStart = useSharedValue(0);
  const sheetHeight = useSharedValue(windowHeight);
  /** Mirrors `open` on the UI thread so a drag can't act on a closing sheet. */
  const isOpen = useSharedValue(open);
  const openRef = useRef(open);

  if (open && !mounted) setMounted(true);

  useEffect(() => {
    openRef.current = open;
    isOpen.set(open);
    if (!mounted) return;
    if (open) {
      drag.set(0);
      progress.set(
        reduceMotion
          ? withTiming(1, { duration: motion.fadeMs })
          : shape === 'phone'
            ? withSpring(1, { ...motion.sheetSpring, overshootClamping: true })
            : withTiming(1, { duration: motion.sheetMs, easing: EASE_OUT }),
      );
    } else {
      progress.set(
        withTiming(0, { duration: motion.fadeMs, easing: EASE_OUT }, (finished) => {
          if (finished) scheduleOnRN(setMounted, false);
        }),
      );
    }
  }, [open, mounted, shape, reduceMotion, progress, drag, isOpen]);

  /** Asks the parent to close; if it declines (e.g. unsaved changes), the sheet springs home. */
  const requestClose = () => {
    onClose();
    requestAnimationFrame(() => {
      if (openRef.current) drag.set(withSpring(0, motion.sheetSpring));
    });
  };

  const pan = usePanGesture({
    // Reduced motion: the sheet doesn't follow a finger, so it isn't draggable; Close remains.
    enabled: shape === 'phone' && !reduceMotion,
    activeOffsetY: [-10, 10],
    onActivate: () => {
      dragStart.set(drag.get());
    },
    onUpdate: (e) => {
      if (!isOpen.get()) return;
      const next = dragStart.get() + e.translationY;
      drag.set(next >= 0 ? next : rubberband(next, sheetHeight.get()));
    },
    onDeactivate: (e) => {
      if (!isOpen.get()) return;
      const projected = drag.get() + project(e.velocityY);
      if (projected > sheetHeight.get() * 0.4) {
        scheduleOnRN(requestClose);
      } else {
        drag.set(withSpring(0, { ...motion.sheetSpring, velocity: e.velocityY }));
      }
    },
  });

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.get() * interpolate(drag.get(), [0, sheetHeight.get()], [1, 0], 'clamp'),
  }));

  const surfaceStyle = useAnimatedStyle(() => {
    const p = progress.get();
    if (reduceMotion) return { opacity: p };
    if (shape === 'phone') {
      return { transform: [{ translateY: (1 - p) * sheetHeight.get() + drag.get() }] };
    }
    if (shape === 'desktop') {
      return { transform: [{ translateX: (1 - p) * SIDE_PANEL_WIDTH }] };
    }
    return { opacity: p, transform: [{ scale: 0.97 + 0.03 * p }] };
  });

  if (!mounted) return null;

  const surface =
    shape === 'phone'
      ? [
          styles.phone,
          { maxHeight: windowHeight * 0.9, paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]
      : shape === 'desktop'
        ? [styles.desktop, { paddingTop: insets.top + spacing.lg }]
        : styles.tablet;

  return (
    <Modal
      transparent
      visible
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={requestClose}
    >
      <GestureHandlerRootView style={StyleSheet.absoluteFill}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, backdropStyle]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={requestClose}
            accessibilityRole="button"
            accessibilityLabel={copy.close}
          />
        </Animated.View>
        <KeyboardAvoidingView
          behavior="padding"
          enabled={shape === 'phone'}
          pointerEvents="box-none"
          style={[StyleSheet.absoluteFill, shape === 'tablet' ? styles.center : styles.end]}
        >
          <Animated.View
            accessibilityViewIsModal
            onAccessibilityEscape={requestClose}
            onLayout={(e) => {
              sheetHeight.set(e.nativeEvent.layout.height);
            }}
            style={[styles.surface, surface, surfaceStyle]}
          >
            <GestureDetector gesture={pan}>
              <View style={styles.header}>
                {shape === 'phone' ? <View style={styles.handle} /> : null}
                <View style={styles.titleRow}>
                  <Text variant="heading" accessibilityRole="header" style={{ flex: 1 }}>
                    {title}
                  </Text>
                  {/* Visible at every size: screen readers can't reach the scrim behind a modal. */}
                  <Pressable
                    onPress={() => {
                      haptics.tap();
                      requestClose();
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={copy.close}
                    hitSlop={12}
                  >
                    <Text variant="callout" color="primary">
                      {copy.close}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </GestureDetector>
            {/* Long content (a full report, a big meal) scrolls inside the sheet's max height. */}
            <ScrollView
              style={styles.body}
              contentContainerStyle={styles.bodyContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { backgroundColor: colors.scrim },
  center: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  end: { justifyContent: 'flex-end', alignItems: 'flex-end' },
  surface: { backgroundColor: colors.surface, boxShadow: shadows.sheet },
  phone: {
    width: '100%',
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderCurve: 'continuous',
  },
  tablet: {
    width: '100%',
    maxWidth: MODAL_MAX_WIDTH,
    maxHeight: '85%',
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    paddingBottom: spacing.xl,
  },
  desktop: { width: SIDE_PANEL_WIDTH, height: '100%', paddingBottom: spacing.xl },
  header: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.md },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    marginBottom: spacing.sm,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.xs },
  body: { flexGrow: 0, flexShrink: 1 },
  bodyContent: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xs },
});
