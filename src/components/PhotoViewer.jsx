import React from 'react';
import { Image, Modal, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pencil, X } from 'lucide-react-native';
import Avatar from './Avatar';
import { colors, spacing } from '../theme';

/**
 * Full-screen photo, in the same style as a chat app preview. Pass `uri` for a
 * plain image, or `source` ({ uri, headers }) for one that needs the bearer token.
 */
export default function PhotoViewer({ visible, name, uri, source, onClose, onEdit }) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.screen}>
        <StatusBar barStyle="light-content" backgroundColor={colors.black} />
        <View style={[styles.top, { paddingTop: insets.top + spacing.sm }]}>
          <Pressable onPress={onClose} style={styles.iconBtn} hitSlop={10} accessibilityLabel="Close photo">
            <X size={24} color={colors.white} />
          </Pressable>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          {onEdit ? (
            <Pressable onPress={onEdit} style={styles.iconBtn} hitSlop={10} accessibilityLabel="Change profile photo">
              <Pencil size={22} color={colors.white} />
            </Pressable>
          ) : null}
        </View>
        <Pressable style={styles.body} onPress={onClose} accessibilityLabel="Close photo">
          {source?.uri || uri ? (
            <Image source={source?.uri ? source : { uri }} style={styles.photo} resizeMode="contain" />
          ) : (
            <Avatar name={name} size={220} />
          )}
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.black,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    flex: 1,
    color: colors.white,
    fontSize: 18,
    fontWeight: '600',
    marginHorizontal: spacing.sm,
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
});
