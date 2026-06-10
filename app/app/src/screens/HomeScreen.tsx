import React, { useEffect, useMemo } from 'react';
import { ScrollView, View, Text, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { Header } from '../components/Header';
import { CategoryChart } from '../components/CategoryChart';
import { NeighborhoodRanking } from '../components/NeighborhoodRanking';
import { ProblemCard } from '../components/ProblemCard';
import { Colors, FontSize, Spacing, BorderRadius } from '../theme';
import { CategoryStat, NeighborhoodStat, ProblemCategory } from '../types';

export const HomeScreen: React.FC = () => {
  const { problems, isDarkMode, isLoading, refreshProblems, toggleLike } = useApp();

  useEffect(() => { refreshProblems(); }, []);

  const bg = isDarkMode ? Colors.backgroundDark : Colors.background;
  const textColor = isDarkMode ? Colors.textDark : Colors.text;
  const cardBg = isDarkMode ? Colors.surfaceDark : Colors.surface;

  const inProgress = useMemo(
    () => problems.filter(p => p.status === 'Em Andamento' || p.status === 'Em Análise').length,
    [problems],
  );
  const resolved = useMemo(
    () => problems.filter(p => p.status === 'Resolvido').length,
    [problems],
  );

  const categoryStats = useMemo<CategoryStat[]>(() => {
    const categories: ProblemCategory[] = [
      'Buraco', 'Lâmpada Queimada', 'Lixo Acumulado',
      'Calçada Danificada', 'Esgoto', 'Outros',
    ];
    return categories.map(cat => ({
      category: cat,
      count: problems.filter(p => p.category === cat).length,
      color: Colors.categoryColors[cat],
    }));
  }, [problems]);

  const neighborhoodStats = useMemo<NeighborhoodStat[]>(() => {
    const map = new Map<string, { total: number; resolved: number }>();
    for (const p of problems) {
      const key = p.neighborhood || 'Sem bairro';
      const existing = map.get(key) ?? { total: 0, resolved: 0 };
      map.set(key, {
        total: existing.total + 1,
        resolved: existing.resolved + (p.status === 'Resolvido' ? 1 : 0),
      });
    }
    return Array.from(map.entries())
      .map(([neighborhood, { total, resolved }]) => ({
        neighborhood,
        total,
        resolved,
        percentage: total > 0 ? Math.round((resolved / total) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);
  }, [problems]);

  const recentProblems = useMemo(() => problems.slice(0, 5), [problems]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bg }]} edges={['bottom']}>
      <Header />
      <ScrollView
        style={{ backgroundColor: bg }}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refreshProblems} colors={[Colors.primary]} />
        }
      >
        {/* Stats cards */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: cardBg }]}>
            <View style={styles.statTop}>
              <Text style={[styles.statLabel, { color: Colors.textSecondary }]}>EM{'\n'}ANDAMENTO</Text>
              <View style={[styles.statIcon, { backgroundColor: Colors.primaryLight }]}>
                <Text style={styles.statIconText}>📈</Text>
              </View>
            </View>
            <Text style={[styles.statNumber, { color: textColor }]}>{inProgress}</Text>
            <View style={[styles.statBar, { backgroundColor: Colors.primary }]} />
          </View>

          <View style={[styles.statCard, { backgroundColor: cardBg }]}>
            <View style={styles.statTop}>
              <Text style={[styles.statLabel, { color: Colors.textSecondary }]}>RESOLVIDOS</Text>
              <View style={[styles.statIcon, { backgroundColor: '#DCFCE7' }]}>
                <Text style={styles.statIconText}>✅</Text>
              </View>
            </View>
            <Text style={[styles.statNumber, { color: textColor }]}>{resolved}</Text>
            <View style={[styles.statBar, { backgroundColor: Colors.success }]} />
          </View>
        </View>

        {/* Category chart */}
        <CategoryChart stats={categoryStats} isDarkMode={isDarkMode} />

        {/* Neighborhood ranking */}
        <NeighborhoodRanking stats={neighborhoodStats} isDarkMode={isDarkMode} />

        {/* Recent reports */}
        <Text style={[styles.sectionTitle, { color: textColor }]}>Últimos Reportes</Text>
        {recentProblems.map(problem => (
          <ProblemCard
            key={problem.id}
            problem={problem}
            isDarkMode={isDarkMode}
            onLike={() => toggleLike(problem.id)}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { paddingBottom: 32 },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.md,
  },
  statCard: {
    flex: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    overflow: 'hidden',
  },
  statTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  statLabel: { fontSize: FontSize.xs, fontWeight: '600', lineHeight: 16 },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statIconText: { fontSize: 18 },
  statNumber: { fontSize: FontSize.xxxl, fontWeight: '700', marginBottom: Spacing.sm },
  statBar: { height: 3, borderRadius: 2, width: '60%' },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    marginTop: Spacing.xs,
  },
});
