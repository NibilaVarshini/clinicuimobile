import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Search, X, SlidersHorizontal } from 'lucide-react-native';
import { colors, radius, shadows, spacing } from '../theme';

export default function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search',
  onFilterPress,
  filterActive = false,
  style,
  autoFocus,
}) {
  return (
    <View style={[styles.row, style]}>
      <View style={styles.field}>
        <Search size={18} color={colors.textMuted} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          autoFocus={autoFocus}
        />
        {value ? (
          <Pressable onPress={() => onChangeText('')} hitSlop={10} accessibilityLabel="Clear search">
            <X size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {onFilterPress ? (
        <Pressable
          onPress={onFilterPress}
          style={[styles.filter, filterActive && styles.filterActive]}
          accessibilityLabel="Filters">
          <SlidersHorizontal size={20} color={filterActive ? colors.white : colors.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...shadows.sm,
  },
  input: {
    flex: 1,
    marginHorizontal: spacing.sm,
    fontSize: 15,
    color: colors.text,
  },
  filter: {
    width: 48,
    height: 48,
    marginLeft: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  filterActive: {
    backgroundColor: colors.primary,
  },
});
