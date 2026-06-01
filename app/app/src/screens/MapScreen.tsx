import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_DEFAULT, Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { Header } from '../components/Header';
import { ProblemCard } from '../components/ProblemCard';
import { Colors, FontSize, Spacing, BorderRadius } from '../theme';
import { Problem, ProblemCategory } from '../types';

const CATEGORY_ICONS: Record<string, string> = {
  Buraco: '🕳️',
  'Lâmpada Queimada': '💡',
  'Lixo Acumulado': '🗑️',
  'Calçada Danificada': '🚧',
  Esgoto: '💧',
  Outros: '❓',
};

const INITIAL_REGION: Region = {
  latitude: -21.5513,
  longitude: -45.4308,
  latitudeDelta: 0.04,
  longitudeDelta: 0.04,
};

export const MapScreen: React.FC = () => {
  const { problems, isDarkMode, refreshProblems, toggleLike } = useApp();
  const navigation = useNavigation<any>();
  const mapRef = useRef<MapView>(null);

  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [locationLoading, setLocationLoading] = useState(true);
  const [selectedProblem, setSelectedProblem] = useState<Problem | null>(null);
  const [filterCategory, setFilterCategory] = useState<ProblemCategory | 'Todos'>('Todos');

  const bg = isDarkMode ? Colors.backgroundDark : Colors.background;
  const cardBg = isDarkMode ? Colors.surfaceDark : Colors.surface;
  const textColor = isDarkMode ? Colors.textDark : Colors.text;

  useEffect(() => {
    refreshProblems();
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setLocation(loc);
        mapRef.current?.animateToRegion({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }, 800);
      }
      setLocationLoading(false);
    })();
  }, []);

  const filteredProblems = useMemo(
    () => filterCategory === 'Todos'
      ? problems
      : problems.filter(p => p.category === filterCategory),
    [problems, filterCategory],
  );

  const categories: Array<ProblemCategory | 'Todos'> = [
    'Todos', 'Buraco', 'Lâmpada Queimada', 'Lixo Acumulado',
    'Calçada Danificada', 'Esgoto', 'Outros',
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bg }]} edges={['bottom']}>
      <Header />

      <View style={styles.mapWrapper}>
        {/* Map header */}
        <View style={[styles.mapHeader, { backgroundColor: cardBg }]}>
          <View>
            <Text style={[styles.mapTitle, { color: textColor }]}>Mapa</Text>
            <Text style={[styles.mapSub, { color: Colors.textSecondary }]}>
              {filteredProblems.length} problemas mapeados
            </Text>
          </View>
          <TouchableOpacity
            style={styles.reportBtn}
            onPress={() => navigation.navigate('Report')}
          >
            <Text style={styles.reportBtnText}>+ Reportar</Text>
          </TouchableOpacity>
        </View>

        {/* Filter chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={[styles.filterRow, { backgroundColor: cardBg }]}
          contentContainerStyle={styles.filterContent}
        >
          {categories.map(cat => {
            const active = filterCategory === cat;
            const color = cat === 'Todos' ? Colors.primary : Colors.categoryColors[cat] ?? Colors.primary;
            return (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.chip,
                  { backgroundColor: active ? color : color + '22', borderColor: color },
                ]}
                onPress={() => setFilterCategory(cat)}
              >
                {cat !== 'Todos' && <Text style={styles.chipIcon}>{CATEGORY_ICONS[cat]}</Text>}
                <Text style={[styles.chipText, { color: active ? '#fff' : color }]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Map */}
        <MapView
          ref={mapRef}
          style={styles.map}
          provider={PROVIDER_DEFAULT}
          initialRegion={INITIAL_REGION}
          showsUserLocation
          showsMyLocationButton
        >
          {filteredProblems.map(problem => (
            <Marker
              key={problem.id}
              coordinate={{ latitude: problem.latitude, longitude: problem.longitude }}
              onPress={() => setSelectedProblem(problem)}
            >
              <View
                style={[
                  styles.markerContainer,
                  { backgroundColor: Colors.categoryColors[problem.category] },
                ]}
              >
                <Text style={styles.markerIcon}>{CATEGORY_ICONS[problem.category] ?? '❓'}</Text>
              </View>
            </Marker>
          ))}
        </MapView>

        {locationLoading && (
          <View style={styles.locationLoader}>
            <ActivityIndicator color={Colors.primary} size="small" />
          </View>
        )}
      </View>

      {/* Problem detail modal */}
      <Modal
        visible={selectedProblem !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedProblem(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setSelectedProblem(null)}
        >
          <View style={[styles.modalContent, { backgroundColor: cardBg }]}>
            <View style={styles.modalHandle} />
            {selectedProblem && (
              <ProblemCard
                problem={selectedProblem}
                isDarkMode={isDarkMode}
                onLike={() => {
                  toggleLike(selectedProblem.id);
                  setSelectedProblem(null);
                }}
              />
            )}
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => setSelectedProblem(null)}
            >
              <Text style={[styles.closeBtnText, { color: Colors.primary }]}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  mapWrapper: { flex: 1 },
  mapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  mapTitle: { fontSize: FontSize.xl, fontWeight: '700' },
  mapSub: { fontSize: FontSize.sm },
  reportBtn: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  reportBtnText: { color: '#fff', fontWeight: '700', fontSize: FontSize.sm },
  filterRow: { maxHeight: 52 },
  filterContent: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    gap: 8,
    flexDirection: 'row',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    gap: 4,
  },
  chipIcon: { fontSize: 12 },
  chipText: { fontSize: FontSize.xs, fontWeight: '600' },
  map: { flex: 1 },
  markerContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  markerIcon: { fontSize: 18 },
  locationLoader: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: '#fff',
    borderRadius: BorderRadius.full,
    padding: 8,
    elevation: 4,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: Spacing.sm,
    paddingBottom: 32,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: Spacing.sm,
  },
  closeBtn: {
    alignSelf: 'center',
    marginTop: Spacing.sm,
    padding: Spacing.sm,
  },
  closeBtnText: { fontSize: FontSize.md, fontWeight: '600' },
});
