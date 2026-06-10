import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NeighborhoodStat } from '../types';
import { Colors, FontSize, Spacing, BorderRadius } from '../theme';

interface Props {
  stats: NeighborhoodStat[];
  isDarkMode: boolean;
}

const MEDAL_COLORS = ['#F59E0B', '#94A3B8', '#CD7C3F', '#6B4EFF', '#22C55E'];

export const NeighborhoodRanking: React.FC<Props> = ({ stats, isDarkMode }) => {
  const textColor = isDarkMode ? Colors.textDark : Colors.text;
  const textSecondary = isDarkMode ? Colors.textSecondaryDark : Colors.textSecondary;
  const bg = isDarkMode ? Colors.surfaceDark : Colors.surface;
  const rowBg = isDarkMode ? Colors.backgroundDark : Colors.background;

  return (
    <View style={[styles.card, { backgroundColor: bg }]}>
      <View style={styles.header}>
        <Text style={[styles.pin, { color: Colors.primary }]}>📍</Text>
        <View>
          <Text style={[styles.title, { color: textColor }]}>Ranking de Bairros</Text>
          <Text style={[styles.subtitle, { color: textSecondary }]}>
            Bairros com mais problemas reportados
          </Text>
        </View>
      </View>

      {stats.map((stat, index) => {
        const isPositive = stat.percentage > 0;
        const badgeColor = isPositive ? '#FEE2E2' : '#DCFCE7';
        const badgeTextColor = isPositive ? Colors.danger : Colors.success;
        const arrow = isPositive ? '↗' : '↗';

        return (
          <View key={stat.neighborhood} style={[styles.row, { backgroundColor: rowBg }]}>
            <View
              style={[
                styles.medal,
                { backgroundColor: MEDAL_COLORS[index] ?? Colors.primary + '22' },
              ]}
            >
              <Text style={styles.medalText}>{index + 1}</Text>
            </View>

            <View style={styles.info}>
              <Text style={[styles.name, { color: textColor }]}>{stat.neighborhood}</Text>
              <Text style={[styles.count, { color: textSecondary }]}>
                {stat.total} {stat.total === 1 ? 'problema' : 'problemas'}
              </Text>
            </View>

            <View style={[styles.badge, { backgroundColor: badgeColor }]}>
              <Text style={[styles.badgeText, { color: badgeTextColor }]}>
                {stat.percentage > 0 ? `↗ ${stat.percentage}% resolvido` : '↗ 0% resolvido'}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.md,
  },
  pin: { fontSize: 20 },
  title: {
    fontSize: FontSize.lg,
    fontWeight: '700',
  },
  subtitle: { fontSize: FontSize.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    marginBottom: 6,
  },
  medal: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  medalText: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: '#fff',
  },
  info: { flex: 1 },
  name: { fontSize: FontSize.md, fontWeight: '600' },
  count: { fontSize: FontSize.sm },
  badge: {
    borderRadius: BorderRadius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: { fontSize: FontSize.xs, fontWeight: '600' },
});
