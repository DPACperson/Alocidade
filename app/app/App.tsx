import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';

import { AppProvider, useApp } from './src/context/AppContext';
import { initDatabase } from './src/database/database';
import { seedDatabase } from './src/database/seed';
import { HomeScreen } from './src/screens/HomeScreen';
import { MapScreen } from './src/screens/MapScreen';
import { ProblemsScreen } from './src/screens/ProblemsScreen';
import { SummaryScreen } from './src/screens/SummaryScreen';
import { ReportScreen } from './src/screens/ReportScreen';
import { Colors } from './src/theme';

export type RootStackParamList = {
  Main: undefined;
  Report: undefined;
};

export type TabParamList = {
  Home: undefined;
  Map: undefined;
  Problems: undefined;
  Summary: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createStackNavigator<RootStackParamList>();

const TAB_ICONS: Record<string, string> = {
  Home: '🏠',
  Map: '🗺️',
  Problems: '📋',
  Summary: '📊',
};

const TAB_LABELS: Record<string, string> = {
  Home: 'Início',
  Map: 'Mapa',
  Problems: 'Problemas',
  Summary: 'Resumo',
};

const MainTabs: React.FC = () => {
  const { isDarkMode } = useApp();
  const tabBg = isDarkMode ? Colors.surfaceDark : Colors.surface;
  const borderColor = isDarkMode ? Colors.borderDark : Colors.border;
  const textSecondary = isDarkMode ? Colors.textSecondaryDark : Colors.textSecondary;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused }) => (
          <Text style={{ fontSize: focused ? 24 : 22 }}>
            {TAB_ICONS[route.name] ?? '?'}
          </Text>
        ),
        tabBarLabel: TAB_LABELS[route.name] ?? route.name,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: textSecondary,
        tabBarStyle: {
          backgroundColor: tabBg,
          borderTopColor: borderColor,
          borderTopWidth: 1,
          paddingBottom: 8,
          paddingTop: 6,
          height: 66,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Map" component={MapScreen} />
      <Tab.Screen name="Problems" component={ProblemsScreen} />
      <Tab.Screen name="Summary" component={SummaryScreen} />
    </Tab.Navigator>
  );
};

const RootNavigator: React.FC = () => {
  const { isDarkMode } = useApp();

  return (
    <>
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen
          name="Report"
          component={ReportScreen}
          options={{ presentation: 'modal' }}
        />
      </Stack.Navigator>
    </>
  );
};

// Separate bootstrap component so context is available before navigation renders
const BootstrappedApp: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        await initDatabase();
        await seedDatabase();
        setReady(true);
      } catch (e: any) {
        setError(e?.message ?? 'Erro ao inicializar o banco de dados');
      }
    })();
  }, []);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Carregando Alô Cidade...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <RootNavigator />
    </NavigationContainer>
  );
};

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider>
          <BootstrappedApp />
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    gap: 16,
  },
  errorIcon: { fontSize: 48 },
  errorText: {
    fontSize: 16,
    color: Colors.danger,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  loadingText: { fontSize: 16, color: Colors.textSecondary, marginTop: 12 },
});
