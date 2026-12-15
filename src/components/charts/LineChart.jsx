import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Circle, Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { colors } from '../../theme';

/** data: [{ label, value }] — smooth area line chart. */
export default function LineChart({
  data = [],
  height = 180,
  color = colors.primary,
  labelColor = colors.textMuted,
  valueColor = colors.text,
  dotFill = colors.surface,
  formatValue = v => String(v),
}) {
  const [width, setWidth] = useState(0);
  const top = 24;
  const bottom = 24;
  const side = 16;
  const chartH = height - top - bottom;
  const max = Math.max(1, ...data.map(d => d.value));
  const min = Math.min(0, ...data.map(d => d.value));
  const step = data.length > 1 ? (width - side * 2) / (data.length - 1) : 0;

  const points = data.map((d, i) => ({
    x: side + step * i,
    y: top + chartH - ((d.value - min) / (max - min || 1)) * chartH,
    ...d,
  }));

  const line = points.reduce((path, p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    const prev = points[i - 1];
    const cx = (prev.x + p.x) / 2;
    return `${path} C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
  }, '');
  const area = points.length
    ? `${line} L ${points[points.length - 1].x} ${top + chartH} L ${points[0].x} ${top + chartH} Z`
    : '';

  return (
    <View style={styles.wrap} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && points.length ? (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.25} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={area} fill="url(#area)" />
          <Path d={line} stroke={color} strokeWidth={2.5} fill="none" />
          {points.map((p, i) => (
            <React.Fragment key={`${p.label}-${i}`}>
              <Circle cx={p.x} cy={p.y} r={4} fill={dotFill} stroke={color} strokeWidth={2} />
              {i === points.length - 1 ? (
                <SvgText x={p.x} y={p.y - 10} fontSize={10} fontWeight="700" fill={valueColor} textAnchor="end">
                  {formatValue(p.value)}
                </SvgText>
              ) : null}
              <SvgText x={p.x} y={height - 6} fontSize={11} fill={labelColor} textAnchor="middle">
                {p.label}
              </SvgText>
            </React.Fragment>
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
  },
});
