import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { Colors, FontSize, Spacing } from '../theme';

interface HeaderProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ title = 'Alô Cidade', showBack, onBack }) => {
  const { isDarkMode, toggleDarkMode } = useApp();
  const insets = useSafeAreaInsets();

  const bg = isDarkMode ? Colors.surfaceDark : Colors.surface;
  const textColor = isDarkMode ? Colors.textDark : Colors.text;
  const borderColor = isDarkMode ? Colors.borderDark : Colors.border;

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8, backgroundColor: bg, borderBottomColor: borderColor }]}>
      <View style={styles.row}>
        {showBack ? (
          <TouchableOpacity onPress={onBack} style={styles.iconBtn}>
            <Text style={[styles.icon, { color: Colors.primary }]}>{'←'}</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.logoRow}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoText}>📍</Text>
            </View>
            <Text style={[styles.appName, { color: textColor }]}>{title}</Text>
          </View>
        )}

        <View style={styles.actions}>
          <TouchableOpacity style={styles.iconBtn}>
            <Text style={styles.icon}>🔔</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={toggleDarkMode}>
            <Text style={styles.icon}>{isDarkMode ? '☀️' : '🌙'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}>
            <Text style={styles.icon}>☰</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { fontSize: 16 },
  appName: {
    fontSize: FontSize.lg,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    padding: Spacing.xs,
    marginLeft: 4,
  },
  icon: { fontSize: 20 },
});
