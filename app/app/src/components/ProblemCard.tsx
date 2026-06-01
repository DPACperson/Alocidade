import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Problem } from '../types';
import { Colors, FontSize, Spacing, BorderRadius } from '../theme';

interface Props {
  problem: Problem;
  isDarkMode: boolean;
  onPress?: () => void;
  onLike?: () => void;
}

const CATEGORY_ICONS: Record<string, string> = {
  Buraco: '🕳️',
  'Lâmpada Queimada': '💡',
  'Lixo Acumulado': '🗑️',
  'Calçada Danificada': '🚧',
  Esgoto: '💧',
  Outros: '❓',
};

export const ProblemCard: React.FC<Props> = ({ problem, isDarkMode, onPress, onLike }) => {
  const bg = isDarkMode ? Colors.surfaceDark : Colors.surface;
  const textColor = isDarkMode ? Colors.textDark : Colors.text;
  const textSecondary = isDarkMode ? Colors.textSecondaryDark : Colors.textSecondary;

  const statusColor = Colors.statusColors[problem.status] ?? Colors.primary;
  const priorityColor = Colors.priorityColors[problem.priority] ?? Colors.warning;

  const formattedDate = new Date(problem.createdAt).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: bg }]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.topRow}>
        <View style={[styles.iconCircle, { backgroundColor: Colors.categoryColors[problem.category] + '22' }]}>
          <Text style={styles.categoryIcon}>{CATEGORY_ICONS[problem.category] ?? '❓'}</Text>
        </View>
        <View style={styles.info}>
          <Text style={[styles.title, { color: textColor }]} numberOfLines={2}>
            {problem.title}
          </Text>
          <Text style={[styles.category, { color: Colors.categoryColors[problem.category] }]}>
            {problem.category}
          </Text>
        </View>
      </View>

      {problem.photo ? (
        <Image source={{ uri: problem.photo }} style={styles.photo} resizeMode="cover" />
      ) : null}

      <View style={styles.metaRow}>
        <Text style={[styles.meta, { color: textSecondary }]}>📍 {problem.neighborhood}</Text>
        <Text style={[styles.meta, { color: textSecondary }]}>🕐 {formattedDate}</Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.badges}>
          <View style={[styles.badge, { backgroundColor: statusColor + '22' }]}>
            <Text style={[styles.badgeText, { color: statusColor }]}>{problem.status}</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: priorityColor + '22' }]}>
            <Text style={[styles.badgeText, { color: priorityColor }]}>{problem.priority}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.likeBtn} onPress={onLike}>
          <Text style={[styles.likeText, { color: textSecondary }]}>👍 {problem.likes}</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  categoryIcon: { fontSize: 22 },
  info: { flex: 1 },
  title: { fontSize: FontSize.md, fontWeight: '600', marginBottom: 2 },
  category: { fontSize: FontSize.sm, fontWeight: '500' },
  photo: {
    width: '100%',
    height: 160,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  meta: { fontSize: FontSize.xs },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badges: { flexDirection: 'row', gap: 6 },
  badge: {
    borderRadius: BorderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeText: { fontSize: FontSize.xs, fontWeight: '600' },
  likeBtn: { padding: 4 },
  likeText: { fontSize: FontSize.sm },
});
