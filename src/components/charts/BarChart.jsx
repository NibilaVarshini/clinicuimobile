import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Rect, Text as SvgText, Line } from 'react-native-svg';
import { colors } from '../../theme';

/** data: [{ label, value }] */
export default function BarChart({ data = [], height = 180, color = colors.primary, formatValue = v => String(v) }) {
  const [width, setWidth] = useState(0);
  const max = Math.max(1, ...data.map(d => d.value));
  const top = 20;
  const bottom = 24;
  const chartH = height - top - bottom;
  const slot = data.length ? width / data.length : 0;
  const barW = Math.min(28, slot * 0.5);

  return (
    <View style={styles.wrap} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          {[0, 0.5, 1].map(f => (
            <Line
              key={f}
              x1={0}
              x2={width}
              y1={top + chartH * (1 - f)}
              y2={top + chartH * (1 - f)}
              stroke={colors.border}
              strokeDasharray="4 4"
              strokeWidth={1}
            />
          ))}
          {data.map((d, i) => {
            const h = (d.value / max) * chartH;
            const x = slot * i + (slot - barW) / 2;
            const y = top + chartH - h;
            const isMax = d.value === max && d.value > 0;
            return (
              <React.Fragment key={`${d.label}-${i}`}>
                <Rect x={x} y={top} width={barW} height={chartH} rx={barW / 2} fill={colors.surfaceAlt} />
                <Rect x={x} y={y} width={barW} height={Math.max(h, 0)} rx={barW / 2} fill={isMax ? color : colors.primaryLight} />
                {d.value > 0 ? (
                  <SvgText x={x + barW / 2} y={y - 6} fontSize={10} fontWeight="600" fill={colors.textSecondary} textAnchor="middle">
                    {formatValue(d.value)}
                  </SvgText>
                ) : null}
                <SvgText x={x + barW / 2} y={height - 6} fontSize={11} fill={colors.textMuted} textAnchor="middle">
                  {d.label}
                </SvgText>
              </React.Fragment>
            );
          })}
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
