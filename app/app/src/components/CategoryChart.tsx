import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { CategoryStat } from '../types';
import { Colors, FontSize, Spacing, BorderRadius } from '../theme';

interface CategoryChartProps {
  stats: CategoryStat[];
  isDarkMode: boolean;
}

export const CategoryChart: React.FC<CategoryChartProps> = ({ stats, isDarkMode }) => {
  const maxCount = Math.max(...stats.map(s => s.count), 1);
  const textColor = isDarkMode ? Colors.textDark : Colors.text;
  const textSecondary = isDarkMode ? Colors.textSecondaryDark : Colors.textSecondary;
  const bg = isDarkMode ? Colors.surfaceDark : Colors.surface;

  return (
    <View style={[styles.card, { backgroundColor: bg }]}>
      <Text style={[styles.title, { color: textColor }]}>Problemas por Categoria</Text>
      {stats.map(stat => (
        <View key={stat.category} style={styles.row}>
          <Text style={[styles.label, { color: textSecondary }]} numberOfLines={1}>
            {stat.category}
          </Text>
          <View style={styles.barContainer}>
            <View
              style={[
                styles.bar,
                {
                  width: `${(stat.count / maxCount) * 100}%`,
                  backgroundColor: stat.color,
                },
              ]}
            />
          </View>
          <Text style={[styles.count, { color: textColor }]}>{stat.count}</Text>
        </View>
      ))}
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
  title: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    marginBottom: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  label: {
    width: 110,
    fontSize: FontSize.sm,
  },
  barContainer: {
    flex: 1,
    height: 12,
    backgroundColor: '#F1F5F9',
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
    marginHorizontal: Spacing.sm,
  },
  bar: {
    height: '100%',
    borderRadius: BorderRadius.full,
    minWidth: 4,
  },
  count: {
    width: 24,
    fontSize: FontSize.sm,
    fontWeight: '600',
    textAlign: 'right',
  },
});
