import type { ReactNode } from 'react';
import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Rect, Stop } from 'react-native-svg';

let gradSeq = 0;

/**
 * Soft LinearGradient stand-in using react-native-svg so we avoid a native rebuild
 * when expo-linear-gradient is not linked into the current Android binary.
 *
 * Important: never size the SVG with percentage height against an unbounded parent —
 * that expands CTAs into full-screen purple blocks on Android. Measure the wrap instead,
 * and keep children out of the layout flow via absolute fill so minHeight/explicit size wins.
 */
export function Gradient({
  colors,
  start = { x: 0, y: 0.5 },
  end = { x: 1, y: 0.5 },
  style,
  children,
}: {
  colors: [string, string, ...string[]];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const id = `ps-grad-${++gradSeq}`;
  const [size, setSize] = useState({ w: 0, h: 0 });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    const w = Math.round(width);
    const h = Math.round(height);
    setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
  };

  return (
    <View style={[styles.wrap, style]} onLayout={onLayout}>
      {size.w > 0 && size.h > 0 ? (
        <Svg pointerEvents="none" width={size.w} height={size.h} style={StyleSheet.absoluteFill} preserveAspectRatio="none">
          <Defs>
            <SvgLinearGradient id={id} x1={start.x} y1={start.y} x2={end.x} y2={end.y}>
              {colors.map((c, i) => (
                <Stop key={`${c}-${i}`} offset={colors.length === 1 ? 0 : i / (colors.length - 1)} stopColor={c} />
              ))}
            </SvgLinearGradient>
          </Defs>
          <Rect x="0" y="0" width={size.w} height={size.h} fill={`url(#${id})`} />
        </Svg>
      ) : null}
      {children ? <View style={styles.content}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', position: 'relative' },
  // Absolute so label/icon centering does not inflate the wrap past minHeight / explicit size.
  content: {
    ...StyleSheet.absoluteFill,
    zIndex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
