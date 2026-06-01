import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { Header } from '../components/Header';
import { getAllDepartments, getAllLogs } from '../database/database';
import { Colors, FontSize, Spacing, BorderRadius } from '../theme';
import { Department, IntegrationLog } from '../types';

export const SummaryScreen: React.FC = () => {
  const { problems, isDarkMode, isLoading, refreshProblems } = useApp();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [logs, setLogs] = useState<IntegrationLog[]>([]);

  const bg = isDarkMode ? Colors.backgroundDark : Colors.background;
  const cardBg = isDarkMode ? Colors.surfaceDark : Colors.surface;
  const textColor = isDarkMode ? Colors.textDark : Colors.text;
  const textSecondary = isDarkMode ? Colors.textSecondaryDark : Colors.textSecondary;
  const borderColor = isDarkMode ? Colors.borderDark : Colors.border;

  useEffect(() => {
    refreshProblems();
    getAllDepartments().then(setDepartments);
    getAllLogs().then(setLogs);
  }, []);

  const stats = useMemo(() => ({
    total: problems.length,
    reported: problems.filter(p => p.status === 'Reportado').length,
    inAnalysis: problems.filter(p => p.status === 'Em Análise').length,
    inProgress: problems.filter(p => p.status === 'Em Andamento').length,
    resolved: problems.filter(p => p.status === 'Resolvido').length,
    totalLikes: problems.reduce((sum, p) => sum + p.likes, 0),
    resolutionRate: problems.length > 0
      ? Math.round((problems.filter(p => p.status === 'Resolvido').length / problems.length) * 100)
      : 0,
  }), [problems]);

  const topCategory = useMemo(() => {
    const counts = new Map<string, number>();
    problems.forEach(p => counts.set(p.category, (counts.get(p.category) ?? 0) + 1));
    let top = '';
    let max = 0;
    counts.forEach((v, k) => { if (v > max) { max = v; top = k; } });
    return top;
  }, [problems]);

  const StatBox = ({
    label, value, color, icon,
  }: { label: string; value: string | number; color: string; icon: string }) => (
    <View style={[styles.statBox, { backgroundColor: cardBg }]}>
      <View style={[styles.statBoxIcon, { backgroundColor: color + '22' }]}>
        <Text style={styles.statBoxIconText}>{icon}</Text>
      </View>
      <Text style={[styles.statBoxValue, { color }]}>{value}</Text>
      <Text style={[styles.statBoxLabel, { color: textSecondary }]}>{label}</Text>
    </View>
  );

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
        <Text style={[styles.sectionTitle, { color: textColor }]}>Resumo Geral</Text>

        {/* Main stats grid */}
        <View style={styles.statsGrid}>
          <StatBox label="Total de Problemas" value={stats.total} color={Colors.primary} icon="📊" />
          <StatBox label="Resolvidos" value={stats.resolved} color={Colors.success} icon="✅" />
          <StatBox label="Em Andamento" value={stats.inProgress} color={Colors.warning} icon="⚙️" />
          <StatBox label="Reportados" value={stats.reported} color={Colors.danger} icon="🚨" />
          <StatBox label="Em Análise" value={stats.inAnalysis} color={Colors.info} icon="🔍" />
          <StatBox label="Taxa Resolução" value={`${stats.resolutionRate}%`} color={Colors.success} icon="📈" />
        </View>

        {/* Progress bar */}
        <View style={[styles.card, { backgroundColor: cardBg }]}>
          <Text style={[styles.cardTitle, { color: textColor }]}>Progresso de Resolução</Text>
          <View style={styles.progressBar}>
            {stats.total > 0 && (
              <>
                <View
                  style={[
                    styles.progressSegment,
                    {
                      flex: stats.reported / stats.total,
                      backgroundColor: Colors.danger,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.progressSegment,
                    {
                      flex: stats.inAnalysis / stats.total,
                      backgroundColor: Colors.info,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.progressSegment,
                    {
                      flex: stats.inProgress / stats.total,
                      backgroundColor: Colors.warning,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.progressSegment,
                    {
                      flex: stats.resolved / stats.total,
                      backgroundColor: Colors.success,
                    },
                  ]}
                />
              </>
            )}
          </View>
          <View style={styles.legendRow}>
            {[
              { label: 'Reportado', color: Colors.danger },
              { label: 'Em Análise', color: Colors.info },
              { label: 'Em Andamento', color: Colors.warning },
              { label: 'Resolvido', color: Colors.success },
            ].map(item => (
              <View key={item.label} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                <Text style={[styles.legendText, { color: textSecondary }]}>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Extra stats */}
        <View style={[styles.card, { backgroundColor: cardBg }]}>
          <Text style={[styles.cardTitle, { color: textColor }]}>Destaques</Text>
          <View style={[styles.highlightRow, { borderBottomColor: borderColor }]}>
            <Text style={[styles.highlightIcon]}>👍</Text>
            <Text style={[styles.highlightLabel, { color: textSecondary }]}>Total de apoios (likes)</Text>
            <Text style={[styles.highlightValue, { color: textColor }]}>{stats.totalLikes}</Text>
          </View>
          <View style={[styles.highlightRow, { borderBottomColor: borderColor }]}>
            <Text style={styles.highlightIcon}>🏆</Text>
            <Text style={[styles.highlightLabel, { color: textSecondary }]}>Categoria mais reportada</Text>
            <Text style={[styles.highlightValue, { color: textColor }]}>{topCategory || '—'}</Text>
          </View>
          <View style={styles.highlightRow}>
            <Text style={styles.highlightIcon}>🏢</Text>
            <Text style={[styles.highlightLabel, { color: textSecondary }]}>Departamentos ativos</Text>
            <Text style={[styles.highlightValue, { color: textColor }]}>
              {departments.filter(d => d.isActive).length}
            </Text>
          </View>
        </View>

        {/* Departments */}
        {departments.length > 0 && (
          <View style={[styles.card, { backgroundColor: cardBg }]}>
            <Text style={[styles.cardTitle, { color: textColor }]}>Departamentos</Text>
            {departments.map(dept => (
              <View
                key={dept.id}
                style={[styles.deptRow, { borderBottomColor: borderColor }]}
              >
                <View
                  style={[
                    styles.deptIconCircle,
                    { backgroundColor: dept.isActive ? Colors.success + '22' : Colors.danger + '22' },
                  ]}
                >
                  <Text style={styles.deptIcon}>🏢</Text>
                </View>
                <View style={styles.deptInfo}>
                  <Text style={[styles.deptName, { color: textColor }]}>{dept.name}</Text>
                  <Text style={[styles.deptMeta, { color: textSecondary }]}>
                    {dept.category} • {dept.contactName}
                  </Text>
                  <Text style={[styles.deptMeta, { color: textSecondary }]}>
                    📧 {dept.email}
                  </Text>
                  <Text style={[styles.deptMeta, { color: textSecondary }]}>
                    📞 {dept.phone}
                  </Text>
                </View>
                <View
                  style={[
                    styles.deptStatus,
                    {
                      backgroundColor: dept.isActive ? Colors.success + '22' : Colors.danger + '22',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.deptStatusText,
                      { color: dept.isActive ? Colors.success : Colors.danger },
                    ]}
                  >
                    {dept.isActive ? 'Ativo' : 'Inativo'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Recent logs */}
        {logs.length > 0 && (
          <View style={[styles.card, { backgroundColor: cardBg }]}>
            <Text style={[styles.cardTitle, { color: textColor }]}>Últimas Integrações</Text>
            {logs.slice(0, 8).map(log => (
              <View key={log.id} style={[styles.logRow, { borderBottomColor: borderColor }]}>
                <View style={[styles.logDot, { backgroundColor: Colors.statusColors[log.statusTo] ?? Colors.primary }]} />
                <View style={styles.logInfo}>
                  <Text style={[styles.logTitle, { color: textColor }]} numberOfLines={1}>
                    {log.problemTitle}
                  </Text>
                  <Text style={[styles.logMeta, { color: textSecondary }]}>
                    {log.statusFrom} → {log.statusTo} • {log.departmentName}
                  </Text>
                  <Text style={[styles.logDate, { color: textSecondary }]}>
                    {new Date(log.createdAt).toLocaleDateString('pt-BR')}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: Spacing.md, paddingBottom: 32 },
  sectionTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    marginBottom: Spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  statBox: {
    width: '31%',
    borderRadius: BorderRadius.lg,
    padding: Spacing.sm,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  statBoxIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  statBoxIconText: { fontSize: 20 },
  statBoxValue: { fontSize: FontSize.xl, fontWeight: '700' },
  statBoxLabel: { fontSize: FontSize.xs, textAlign: 'center', marginTop: 2 },
  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  cardTitle: { fontSize: FontSize.lg, fontWeight: '700', marginBottom: Spacing.md },
  progressBar: {
    flexDirection: 'row',
    height: 16,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
    backgroundColor: Colors.border,
    marginBottom: Spacing.sm,
  },
  progressSegment: { height: '100%' },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: FontSize.xs },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  highlightIcon: { fontSize: 20, width: 28 },
  highlightLabel: { flex: 1, fontSize: FontSize.sm },
  highlightValue: { fontSize: FontSize.md, fontWeight: '700' },
  deptRow: {
    flexDirection: 'row',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    alignItems: 'flex-start',
  },
  deptIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  deptIcon: { fontSize: 20 },
  deptInfo: { flex: 1 },
  deptName: { fontSize: FontSize.md, fontWeight: '600', marginBottom: 2 },
  deptMeta: { fontSize: FontSize.xs, marginBottom: 1 },
  deptStatus: {
    borderRadius: BorderRadius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  deptStatusText: { fontSize: FontSize.xs, fontWeight: '700' },
  logRow: {
    flexDirection: 'row',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    alignItems: 'flex-start',
  },
  logDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
    marginRight: Spacing.sm,
  },
  logInfo: { flex: 1 },
  logTitle: { fontSize: FontSize.sm, fontWeight: '600', marginBottom: 2 },
  logMeta: { fontSize: FontSize.xs, marginBottom: 2 },
  logDate: { fontSize: FontSize.xs },
});
