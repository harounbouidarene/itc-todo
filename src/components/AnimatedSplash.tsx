import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import { colors } from '../theme';

/**
 * The ITC intro: four logo pieces fall from above, snap together, the mark pulses red once, then fades into the app.
 *
 * HOW IT WORKS (read this once, it's the whole trick):
 *  - The logo was cut into 4 transparent PNGs that all have the SAME size.
 *  - Stacked on top of each other at the same position they rebuild the logo.
 *  - We only move each piece vertically (translateY) and fade it in, so the animation is smooth.
 *  - `useNativeDriver: true` runs the animation on the phone's UI thread instead of JavaScript.
 *
 * Total time is about 2.1 seconds.
 */
const FALL_MS = 430; // how long a piece takes to fall
const SNAP_MS = 110; // the quick "click" into place
const SNAP_PX = 9; // pieces overshoot by this much, then snap back
const EXIT_AT_MS = 1650; // when the fade-out starts
const FADE_MS = 420;

interface PieceSpec {
  source: number;
  delay: number; // ms to wait before this piece starts falling
  fromY: number; // how far above its place it starts
  fromX: number;
  tilt: number; // degrees; straightens while falling
}

// Order of landing: red "i", then "T", then "C", then the little top accent.
const PIECES: PieceSpec[] = [
  { source: require('../../assets/logo/piece-i.png'), delay: 0, fromY: -620, fromX: -26, tilt: -14 },
  { source: require('../../assets/logo/piece-t.png'), delay: 150, fromY: -720, fromX: 0, tilt: 9 },
  { source: require('../../assets/logo/piece-c.png'), delay: 300, fromY: -820, fromX: 22, tilt: -11 },
  { source: require('../../assets/logo/piece-accent.png'), delay: 450, fromY: -920, fromX: 10, tilt: 20 },
];

function Piece({ spec, reduceMotion }: { spec: PieceSpec; reduceMotion: boolean }) {
  // An Animated.Value is a number that React Native can change 60 times per second without re-rendering.
  const fall = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const snap = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) return;
    Animated.sequence([
      Animated.delay(spec.delay),
      Animated.timing(fall, { toValue: 1, duration: FALL_MS, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      Animated.timing(snap, { toValue: 1, duration: SNAP_MS, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  }, [reduceMotion, spec.delay, fall, snap]);

  // interpolate = "turn the 0..1 progress number into the real value we want".
  const translateY = Animated.add(
    fall.interpolate({ inputRange: [0, 1], outputRange: [spec.fromY, SNAP_PX] }),
    snap.interpolate({ inputRange: [0, 1], outputRange: [0, -SNAP_PX] }),
  );
  const translateX = fall.interpolate({ inputRange: [0, 1], outputRange: [spec.fromX, 0] });
  const rotate = fall.interpolate({ inputRange: [0, 1], outputRange: [`${spec.tilt}deg`, '0deg'] });
  const opacity = fall.interpolate({ inputRange: [0, 0.12], outputRange: [0, 1], extrapolate: 'clamp' });

  return (
    <Animated.Image
      source={spec.source}
      resizeMode="contain"
      style={[styles.piece, { opacity, transform: [{ translateY }, { translateX }, { rotate }] }]}
    />
  );
}

export function AnimatedSplash({ onDone }: { onDone: () => void }) {
  const { width } = useWindowDimensions();
  const size = Math.min(260, width * 0.62);
  const overlay = useRef(new Animated.Value(1)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    if (reduceMotion === null) return; // still asking the phone about "reduce motion"
    const landedAt = reduceMotion ? 0 : PIECES[PIECES.length - 1].delay + FALL_MS + SNAP_MS;
    const exitAt = reduceMotion ? 600 : EXIT_AT_MS;

    if (!reduceMotion) {
      Animated.sequence([
        Animated.delay(landedAt),
        Animated.timing(pulse, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start();
    }
    Animated.sequence([
      Animated.delay(exitAt),
      Animated.timing(overlay, { toValue: 0, duration: FADE_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]).start(({ finished }) => { if (finished) onDone(); });
  }, [reduceMotion, onDone, overlay, pulse]);

  const ringStyle = {
    opacity: pulse.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.55, 0] }),
    transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.7] }) }],
  };

  return (
    // Full-screen black layer on top of the app. While it plays, taps are swallowed (pointerEvents="auto").
    <Animated.View pointerEvents="auto" style={[StyleSheet.absoluteFill, styles.overlay, { opacity: overlay }]}>
      <View style={{ width: size, height: size }}>
        <Animated.View pointerEvents="none" style={[styles.ring, ringStyle]} />
        {reduceMotion === null ? null : PIECES.map((p, i) => <Piece key={i} spec={p} reduceMotion={reduceMotion} />)}
      </View>
    </Animated.View>
  );
}

// Respect the phone's "Reduce motion" accessibility setting: skip the falling, just show the logo.
function useReduceMotion(): boolean | null {
  const [value, setValue] = useState<boolean | null>(null); // null = we haven't asked the phone yet
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setValue).catch(() => setValue(false));
  }, []);
  return value;
}

const styles = StyleSheet.create({
  overlay: { backgroundColor: colors.black, alignItems: 'center', justifyContent: 'center', zIndex: 50 },
  piece: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  ring: {
    position: 'absolute', top: '10%', left: '10%', width: '80%', height: '80%',
    borderRadius: 999, borderWidth: 2, borderColor: colors.primary,
  },
});
