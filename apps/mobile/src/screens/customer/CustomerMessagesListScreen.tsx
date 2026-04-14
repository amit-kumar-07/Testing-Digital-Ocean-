// ════════════════════════════════════════════════════════════
//  Customer Messages List Screen
//  Shows salon conversations / empty state
// ════════════════════════════════════════════════════════════

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
  FlatList,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { spacing } from '../../theme';
import { useTheme } from '../../hooks/useTheme';
import { ChatIcon, PersonIcon } from '../../components/Icons';
import { apiClient } from '../../services/api';
import { API_ROUTES } from '@quick-cuts/shared';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { Routes } from '../../navigation/routes';
import { useTranslation } from '../../i18n';

interface Conversation {
  id: string;
  salon?: { name: string; coverImageUrl?: string };
  lastMessage?: { content: string; createdAt: string };
  unreadCount: number;
}

export default function CustomerMessagesListScreen({ navigation }: any) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setLoading(true);
      apiClient
        .get(API_ROUTES.CONVERSATIONS)
        .then(res => { if (!cancelled) setConversations(res.data ?? []); })
        .catch(() => { /* API not yet implemented */ })
        .finally(() => { if (!cancelled) setLoading(false); });
      return () => { cancelled = true; };
    }, []),
  );

  const formatTime = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  const renderItem = ({ item }: { item: Conversation }) => (
    <Pressable
      style={styles.chatRow}
      onPress={() => navigation.navigate(Routes.CUSTOMER.CHAT, { conversationId: item.id })}
    >
      {item.salon?.coverImageUrl ? (
        <Image
          source={{ uri: resolveImageUrl(item.salon.coverImageUrl) || undefined }}
          style={styles.avatar}
        />
      ) : (
        <View style={[styles.avatar, styles.avatarPlaceholder]}>
          <PersonIcon size={20} color={colors.textMuted} />
        </View>
      )}
      <View style={styles.chatContent}>
        <Text style={styles.chatName} numberOfLines={1}>
          {item.salon?.name || 'Salon'}
        </Text>
        <Text style={styles.chatPreview} numberOfLines={1}>
          {item.lastMessage?.content || 'No messages yet'}
        </Text>
      </View>
      <View style={styles.chatMeta}>
        <Text style={styles.chatTime}>{formatTime(item.lastMessage?.createdAt)}</Text>
        {item.unreadCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{item.unreadCount}</Text>
          </View>
        )}
      </View>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('messages.title')}</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : conversations.length === 0 ? (
        <View style={styles.center}>
          <View style={styles.emptyIcon}>
            <ChatIcon size={40} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>{t('messages.noMessages')}</Text>
          <Text style={styles.emptySubtitle}>
            When you book with a salon, you'll be able to chat with them here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={c => c.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDark },
  header: {
    paddingTop: 56, paddingBottom: 16, paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: colors.textPrimary },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 14 },
  emptyIcon: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: 'rgba(60, 188, 176, 0.12)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
  emptySubtitle: {
    fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20, maxWidth: 280,
  },
  list: { paddingHorizontal: spacing.lg },
  chatRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: colors.subtleBg,
  },
  avatar: { width: 48, height: 48, borderRadius: 24, overflow: 'hidden' },
  avatarPlaceholder: {
    backgroundColor: colors.cardBg,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.subtleBorder,
  },
  chatContent: { flex: 1, gap: 3 },
  chatName: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  chatPreview: { fontSize: 13, color: colors.textMuted },
  chatMeta: { alignItems: 'flex-end', gap: 6 },
  chatTime: { fontSize: 11, color: colors.textMuted },
  badge: {
    minWidth: 20, height: 20, borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: colors.textPrimary },
});
