import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { Header } from '../components/Header';
import { ProblemCard } from '../components/ProblemCard';
import { Colors, FontSize, Spacing, BorderRadius } from '../theme';
import { ProblemCategory, ProblemStatus } from '../types';

type StatusFilter = ProblemStatus | 'Todos';
type CategoryFilter = ProblemCategory | 'Todos';

export const ProblemsScreen: React.FC = () => {
  const { problems, isDarkMode, isLoading, refreshProblems, toggleLike } = useApp();
  const navigation = useNavigation<any>();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('Todos');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('Todos');
  const [showFilters, setShowFilters] = useState(false);

  const bg = isDarkMode ? Colors.backgroundDark : Colors.background;
  const cardBg = isDarkMode ? Colors.surfaceDark : Colors.surface;
  const textColor = isDarkMode ? Colors.textDark : Colors.text;
  const inputBg = isDarkMode ? Colors.backgroundDark : '#F8F9FA';
  const borderColor = isDarkMode ? Colors.borderDark : Colors.border;

  useEffect(() => { refreshProblems(); }, []);

  const filteredProblems = useMemo(() => {
    return problems.filter(p => {
      const matchSearch =
        search.trim() === '' ||
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.neighborhood.toLowerCase().includes(search.toLowerCase()) ||
        p.category.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'Todos' || p.status === statusFilter;
      const matchCategory = categoryFilter === 'Todos' || p.category === categoryFilter;
      return matchSearch && matchStatus && matchCategory;
    });
  }, [problems, search, statusFilter, categoryFilter]);

  const statuses: StatusFilter[] = ['Todos', 'Reportado', 'Em Análise', 'Em Andamento', 'Resolvido'];
  const categories: CategoryFilter[] = [
    'Todos', 'Buraco', 'Lâmpada Queimada', 'Lixo Acumulado',
    'Calçada Danificada', 'Esgoto', 'Outros',
  ];

  const renderStatusChip = (status: StatusFilter) => {
    const active = statusFilter === status;
    const color = status === 'Todos' ? Colors.primary : Colors.statusColors[status] ?? Colors.primary;
    return (
      <TouchableOpacity
        key={status}
        style={[
          styles.chip,
          { backgroundColor: active ? color : color + '22', borderColor: color },
        ]}
        onPress={() => setStatusFilter(status)}
      >
        <Text style={[styles.chipText, { color: active ? '#fff' : color }]}>{status}</Text>
      </TouchableOpacity>
    );
  };

  const renderCategoryChip = (cat: CategoryFilter) => {
    const active = categoryFilter === cat;
    const color = cat === 'Todos' ? Colors.primary : Colors.categoryColors[cat] ?? Colors.primary;
    return (
      <TouchableOpacity
        key={cat}
        style={[
          styles.chip,
          { backgroundColor: active ? color : color + '22', borderColor: color },
        ]}
        onPress={() => setCategoryFilter(cat)}
      >
        <Text style={[styles.chipText, { color: active ? '#fff' : color }]}>{cat}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bg }]} edges={['bottom']}>
      <Header />
      <View style={[styles.searchBar, { backgroundColor: cardBg, borderBottomColor: borderColor }]}>
        <View style={[styles.searchInput, { backgroundColor: inputBg, borderColor }]}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={[styles.input, { color: textColor }]}
            placeholder="Buscar por título, bairro..."
            placeholderTextColor={Colors.textSecondary}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={{ color: Colors.textSecondary, fontSize: 18, paddingRight: 4 }}>×</Text>
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={[styles.filterToggle, { backgroundColor: showFilters ? Colors.primary : inputBg, borderColor }]}
          onPress={() => setShowFilters(f => !f)}
        >
          <Text style={{ fontSize: 16, color: showFilters ? '#fff' : textColor }}>⚙️</Text>
        </TouchableOpacity>
      </View>

      {showFilters && (
        <View style={[styles.filtersPanel, { backgroundColor: cardBg, borderBottomColor: borderColor }]}>
          <Text style={[styles.filterLabel, { color: textColor }]}>Status</Text>
          <View style={styles.chipRow}>
            {statuses.map(renderStatusChip)}
          </View>
          <Text style={[styles.filterLabel, { color: textColor }]}>Categoria</Text>
          <View style={styles.chipRow}>
            {categories.map(renderCategoryChip)}
          </View>
        </View>
      )}

      <View style={[styles.resultsBar, { backgroundColor: bg }]}>
        <Text style={[styles.resultsText, { color: Colors.textSecondary }]}>
          {filteredProblems.length} {filteredProblems.length === 1 ? 'problema' : 'problemas'} encontrado{filteredProblems.length !== 1 ? 's' : ''}
        </Text>
        <TouchableOpacity
          style={styles.reportFab}
          onPress={() => navigation.navigate('Report')}
        >
          <Text style={styles.reportFabText}>+ Reportar</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredProblems}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <ProblemCard
            problem={item}
            isDarkMode={isDarkMode}
            onLike={() => toggleLike(item.id)}
          />
        )}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refreshProblems}
            colors={[Colors.primary]}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={[styles.emptyText, { color: textColor }]}>Nenhum problema encontrado</Text>
            <Text style={[styles.emptySub, { color: Colors.textSecondary }]}>
              Tente ajustar os filtros ou reportar um novo problema
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  searchBar: {
    flexDirection: 'row',
    padding: Spacing.md,
    gap: Spacing.sm,
    borderBottomWidth: 1,
  },
  searchInput: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.sm,
  },
  searchIcon: { fontSize: 16, marginRight: 4 },
  input: { flex: 1, fontSize: FontSize.md, paddingVertical: Spacing.sm },
  filterToggle: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filtersPanel: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
  },
  filterLabel: { fontSize: FontSize.sm, fontWeight: '700', marginTop: Spacing.sm, marginBottom: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: { fontSize: FontSize.xs, fontWeight: '600' },
  resultsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  resultsText: { fontSize: FontSize.sm },
  reportFab: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  reportFabText: { color: '#fff', fontWeight: '700', fontSize: FontSize.sm },
  listContent: { paddingBottom: 32 },
  empty: { alignItems: 'center', paddingVertical: 64 },
  emptyIcon: { fontSize: 48, marginBottom: Spacing.md },
  emptyText: { fontSize: FontSize.lg, fontWeight: '600', marginBottom: Spacing.xs },
  emptySub: { fontSize: FontSize.sm, textAlign: 'center', paddingHorizontal: Spacing.xl },
});
