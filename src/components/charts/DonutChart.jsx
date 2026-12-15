import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { colors, spacing, typography } from '../../theme';

/** data: [{ label, value, color }] */
export default function DonutChart({ data = [], size = 140, thickness = 18, centerLabel = 'Total' }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const r = (size - thickness) / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  return (
    <View style={styles.row}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
            <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceAlt} strokeWidth={thickness} fill="none" />
            {total > 0 &&
              data.map(d => {
                const length = (d.value / total) * circumference;
                const circle = (
                  <Circle
                    key={d.label}
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    stroke={d.color}
                    strokeWidth={thickness}
                    fill="none"
                    strokeDasharray={`${length} ${circumference - length}`}
                    strokeDashoffset={-offset}
                  />
                );
                offset += length;
                return circle;
              })}
          </G>
        </Svg>
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <Text style={styles.total}>{total}</Text>
          <Text style={styles.centerLabel}>{centerLabel}</Text>
        </View>
      </View>
      <View style={styles.legend}>
        {data.map(d => (
          <View key={d.label} style={styles.legendRow}>
            <View style={[styles.swatch, { backgroundColor: d.color }]} />
            <Text style={styles.legendLabel}>{d.label}</Text>
            <Text style={styles.legendValue}>{d.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  total: {
    ...typography.h2,
  },
  centerLabel: {
    ...typography.small,
  },
  legend: {
    flex: 1,
    marginLeft: spacing.xl,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
    marginRight: spacing.sm,
  },
  legendLabel: {
    flex: 1,
    ...typography.caption,
    color: colors.textSecondary,
  },
  legendValue: {
    ...typography.label,
  },
});
