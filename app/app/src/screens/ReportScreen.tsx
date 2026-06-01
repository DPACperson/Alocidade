import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';
import { v4 as uuidv4 } from 'uuid';
import { useApp } from '../context/AppContext';
import { Header } from '../components/Header';
import { Colors, FontSize, Spacing, BorderRadius } from '../theme';
import { ProblemCategory, Priority } from '../types';

const CATEGORIES: Array<{ label: ProblemCategory; icon: string; color: string }> = [
  { label: 'Buraco', icon: '🕳️', color: Colors.categoryColors['Buraco'] },
  { label: 'Lâmpada Queimada', icon: '💡', color: Colors.categoryColors['Lâmpada Queimada'] },
  { label: 'Lixo Acumulado', icon: '🗑️', color: Colors.categoryColors['Lixo Acumulado'] },
  { label: 'Calçada Danificada', icon: '🚧', color: Colors.categoryColors['Calçada Danificada'] },
  { label: 'Esgoto', icon: '💧', color: Colors.categoryColors['Esgoto'] },
  { label: 'Outros', icon: '❓', color: Colors.categoryColors['Outros'] },
];

const PRIORITIES: Priority[] = ['Baixa', 'Média', 'Alta'];

const STEPS = ['Categoria', 'Detalhes', 'Localização'];

export const ReportScreen: React.FC = () => {
  const { isDarkMode, addProblem } = useApp();
  const navigation = useNavigation<any>();

  const [step, setStep] = useState(0);
  const [category, setCategory] = useState<ProblemCategory | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [priority, setPriority] = useState<Priority>('Média');
  const [photo, setPhoto] = useState<string | null>(null);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const bg = isDarkMode ? Colors.backgroundDark : Colors.background;
  const cardBg = isDarkMode ? Colors.surfaceDark : Colors.surface;
  const textColor = isDarkMode ? Colors.textDark : Colors.text;
  const inputBg = isDarkMode ? Colors.backgroundDark : '#F8F9FA';
  const borderColor = isDarkMode ? Colors.borderDark : Colors.border;

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão negada', 'Precisamos de acesso à galeria para adicionar fotos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      base64: false,
    });
    if (!result.canceled && result.assets[0]) {
      setPhoto(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão negada', 'Precisamos de acesso à câmera para tirar fotos.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.7,
      base64: false,
    });
    if (!result.canceled && result.assets[0]) {
      setPhoto(result.assets[0].uri);
    }
  };

  const getLocation = async () => {
    setLoadingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permissão negada', 'Precisamos da sua localização para registrar o problema.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setLatitude(loc.coords.latitude);
      setLongitude(loc.coords.longitude);

      // Reverse geocode to get neighborhood
      const [address] = await Location.reverseGeocodeAsync({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });
      if (address) {
        setNeighborhood(address.district ?? address.subregion ?? address.city ?? '');
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível obter a localização.');
    } finally {
      setLoadingLocation(false);
    }
  };

  const applyManualLocation = () => {
    const lat = parseFloat(manualLat.replace(',', '.'));
    const lng = parseFloat(manualLng.replace(',', '.'));
    if (isNaN(lat) || isNaN(lng)) {
      Alert.alert('Erro', 'Coordenadas inválidas. Use o formato: -21.5513');
      return;
    }
    setLatitude(lat);
    setLongitude(lng);
  };

  const canProceedStep0 = category !== null;
  const canProceedStep1 = title.trim().length >= 5;
  const canSubmit = latitude !== null && longitude !== null;

  const handleSubmit = async () => {
    if (!category || !canSubmit) return;
    setSubmitting(true);
    try {
      await addProblem({
        id: uuidv4(),
        title: title.trim(),
        description: description.trim(),
        category,
        status: 'Reportado',
        photo: photo ?? undefined,
        latitude: latitude!,
        longitude: longitude!,
        neighborhood: neighborhood.trim(),
        priority,
        userId: 'user-1',
        createdAt: new Date().toISOString(),
        likes: 0,
      });
      Alert.alert('Sucesso!', 'Problema reportado com sucesso. Obrigado pela sua contribuição!', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch {
      Alert.alert('Erro', 'Não foi possível salvar o reporte. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStepIndicator = () => (
    <View style={styles.stepRow}>
      {STEPS.map((s, i) => (
        <React.Fragment key={s}>
          <View style={styles.stepItem}>
            <View
              style={[
                styles.stepCircle,
                {
                  backgroundColor: i <= step ? Colors.primary : borderColor,
                },
              ]}
            >
              <Text style={[styles.stepNum, { color: i <= step ? '#fff' : Colors.textSecondary }]}>
                {i + 1}
              </Text>
            </View>
            <Text style={[styles.stepLabel, { color: i <= step ? Colors.primary : Colors.textSecondary }]}>
              {s}
            </Text>
          </View>
          {i < STEPS.length - 1 && (
            <View style={[styles.stepLine, { backgroundColor: i < step ? Colors.primary : borderColor }]} />
          )}
        </React.Fragment>
      ))}
    </View>
  );

  const renderStep0 = () => (
    <View>
      <Text style={[styles.stepTitle, { color: textColor }]}>Categoria *</Text>
      <View style={styles.categoryGrid}>
        {CATEGORIES.map(cat => {
          const active = category === cat.label;
          return (
            <TouchableOpacity
              key={cat.label}
              style={[
                styles.categoryCard,
                {
                  backgroundColor: active ? cat.color + '22' : cardBg,
                  borderColor: active ? cat.color : borderColor,
                  borderWidth: active ? 2 : 1,
                },
              ]}
              onPress={() => setCategory(cat.label)}
            >
              <Text style={styles.categoryIcon}>{cat.icon}</Text>
              <Text style={[styles.categoryLabel, { color: active ? cat.color : textColor }]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const renderStep1 = () => (
    <View>
      <Text style={[styles.fieldLabel, { color: textColor }]}>Título *</Text>
      <TextInput
        style={[styles.input, { backgroundColor: inputBg, borderColor, color: textColor }]}
        placeholder="Ex: Buraco enorme na Rua das Flores"
        placeholderTextColor={Colors.textSecondary}
        value={title}
        onChangeText={setTitle}
        maxLength={100}
      />

      <Text style={[styles.fieldLabel, { color: textColor }]}>Descrição</Text>
      <TextInput
        style={[styles.input, styles.textArea, { backgroundColor: inputBg, borderColor, color: textColor }]}
        placeholder="Descreva o problema com mais detalhes..."
        placeholderTextColor={Colors.textSecondary}
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
        maxLength={500}
      />

      <View style={styles.row2}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.fieldLabel, { color: textColor }]}>Bairro</Text>
          <TextInput
            style={[styles.input, { backgroundColor: inputBg, borderColor, color: textColor }]}
            placeholder="Nome do bairro"
            placeholderTextColor={Colors.textSecondary}
            value={neighborhood}
            onChangeText={setNeighborhood}
          />
        </View>
        <View style={{ flex: 1, marginLeft: Spacing.sm }}>
          <Text style={[styles.fieldLabel, { color: textColor }]}>Prioridade</Text>
          <View style={styles.priorityRow}>
            {PRIORITIES.map(p => {
              const active = priority === p;
              const color = Colors.priorityColors[p];
              return (
                <TouchableOpacity
                  key={p}
                  style={[
                    styles.priorityChip,
                    { backgroundColor: active ? color : color + '22', flex: 1 },
                  ]}
                  onPress={() => setPriority(p)}
                >
                  <Text style={[styles.priorityText, { color: active ? '#fff' : color }]}>{p}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>

      <Text style={[styles.fieldLabel, { color: textColor }]}>Foto (opcional)</Text>
      {photo ? (
        <View>
          <Image source={{ uri: photo }} style={styles.previewPhoto} resizeMode="cover" />
          <TouchableOpacity onPress={() => setPhoto(null)} style={styles.removePhoto}>
            <Text style={styles.removePhotoText}>Remover foto</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.photoRow}>
          <TouchableOpacity
            style={[styles.photoBtn, { backgroundColor: cardBg, borderColor }]}
            onPress={takePhoto}
          >
            <Text style={styles.photoBtnIcon}>📷</Text>
            <Text style={[styles.photoBtnText, { color: textColor }]}>Câmera</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.photoBtn, { backgroundColor: cardBg, borderColor }]}
            onPress={pickImage}
          >
            <Text style={styles.photoBtnIcon}>🖼️</Text>
            <Text style={[styles.photoBtnText, { color: textColor }]}>Galeria</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  const renderStep2 = () => (
    <View>
      <Text style={[styles.fieldLabel, { color: textColor }]}>Localização do problema</Text>

      <TouchableOpacity
        style={[styles.gpsBtn, { backgroundColor: Colors.primary }]}
        onPress={getLocation}
        disabled={loadingLocation}
      >
        {loadingLocation ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <Text style={styles.gpsBtnText}>📍 Usar minha localização atual (GPS)</Text>
        )}
      </TouchableOpacity>

      {latitude !== null && longitude !== null && (
        <View style={[styles.locationInfo, { backgroundColor: Colors.success + '22', borderColor: Colors.success }]}>
          <Text style={[styles.locationText, { color: Colors.success }]}>
            ✅ Localização capturada{'\n'}
            Lat: {latitude.toFixed(6)} | Lng: {longitude.toFixed(6)}
            {neighborhood ? `\nBairro: ${neighborhood}` : ''}
          </Text>
        </View>
      )}

      <View style={[styles.dividerRow, { marginVertical: Spacing.md }]}>
        <View style={[styles.divider, { backgroundColor: borderColor }]} />
        <Text style={[styles.dividerText, { color: Colors.textSecondary }]}>ou informe manualmente</Text>
        <View style={[styles.divider, { backgroundColor: borderColor }]} />
      </View>

      <View style={styles.row2}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.fieldLabel, { color: textColor }]}>Latitude</Text>
          <TextInput
            style={[styles.input, { backgroundColor: inputBg, borderColor, color: textColor }]}
            placeholder="-21.5513"
            placeholderTextColor={Colors.textSecondary}
            value={manualLat}
            onChangeText={setManualLat}
            keyboardType="numeric"
          />
        </View>
        <View style={{ flex: 1, marginLeft: Spacing.sm }}>
          <Text style={[styles.fieldLabel, { color: textColor }]}>Longitude</Text>
          <TextInput
            style={[styles.input, { backgroundColor: inputBg, borderColor, color: textColor }]}
            placeholder="-45.4308"
            placeholderTextColor={Colors.textSecondary}
            value={manualLng}
            onChangeText={setManualLng}
            keyboardType="numeric"
          />
        </View>
      </View>
      {(manualLat || manualLng) && (
        <TouchableOpacity
          style={[styles.applyBtn, { backgroundColor: Colors.info + '22', borderColor: Colors.info }]}
          onPress={applyManualLocation}
        >
          <Text style={[styles.applyBtnText, { color: Colors.info }]}>Aplicar coordenadas manuais</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bg }]} edges={['bottom']}>
      <Header title="Reportar Problema" showBack onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={{ backgroundColor: bg }}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.card, { backgroundColor: cardBg }]}>
            {renderStepIndicator()}
            <View style={styles.stepContent}>
              {step === 0 && renderStep0()}
              {step === 1 && renderStep1()}
              {step === 2 && renderStep2()}
            </View>
          </View>
        </ScrollView>

        {/* Navigation buttons */}
        <View style={[styles.navBar, { backgroundColor: cardBg, borderTopColor: borderColor }]}>
          {step > 0 && (
            <TouchableOpacity
              style={[styles.navBtn, styles.backBtn, { borderColor }]}
              onPress={() => setStep(s => s - 1)}
            >
              <Text style={[styles.navBtnText, { color: textColor }]}>← Voltar</Text>
            </TouchableOpacity>
          )}
          {step < 2 ? (
            <TouchableOpacity
              style={[
                styles.navBtn,
                styles.nextBtn,
                {
                  backgroundColor: (step === 0 ? canProceedStep0 : canProceedStep1)
                    ? Colors.primary
                    : Colors.border,
                  flex: step === 0 ? 1 : undefined,
                },
              ]}
              onPress={() => setStep(s => s + 1)}
              disabled={step === 0 ? !canProceedStep0 : !canProceedStep1}
            >
              <Text style={styles.nextBtnText}>Próximo →</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.navBtn,
                styles.nextBtn,
                { backgroundColor: canSubmit ? Colors.success : Colors.border },
              ]}
              onPress={handleSubmit}
              disabled={!canSubmit || submitting}
            >
              {submitting
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={styles.nextBtnText}>✅ Enviar Reporte</Text>
              }
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: Spacing.md, paddingBottom: 8 },
  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  stepItem: { alignItems: 'center' },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: { fontSize: FontSize.sm, fontWeight: '700' },
  stepLabel: { fontSize: FontSize.xs, marginTop: 2, fontWeight: '500' },
  stepLine: { flex: 1, height: 2, marginHorizontal: 4, marginBottom: 16 },
  stepContent: {},
  stepTitle: { fontSize: FontSize.lg, fontWeight: '700', marginBottom: Spacing.md },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  categoryCard: {
    width: '47%',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    alignItems: 'center',
  },
  categoryIcon: { fontSize: 28, marginBottom: Spacing.xs },
  categoryLabel: { fontSize: FontSize.sm, fontWeight: '600', textAlign: 'center' },
  fieldLabel: { fontSize: FontSize.sm, fontWeight: '600', marginBottom: 6, marginTop: Spacing.sm },
  input: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: Spacing.sm,
    fontSize: FontSize.md,
  },
  textArea: { height: 100 },
  row2: { flexDirection: 'row' },
  priorityRow: { flexDirection: 'row', gap: 4 },
  priorityChip: {
    borderRadius: BorderRadius.md,
    paddingVertical: 8,
    alignItems: 'center',
  },
  priorityText: { fontSize: FontSize.xs, fontWeight: '700' },
  photoRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: 4 },
  photoBtn: {
    flex: 1,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: Spacing.md,
    alignItems: 'center',
    gap: 4,
  },
  photoBtnIcon: { fontSize: 28 },
  photoBtnText: { fontSize: FontSize.sm, fontWeight: '500' },
  previewPhoto: {
    width: '100%',
    height: 180,
    borderRadius: BorderRadius.md,
    marginTop: 4,
  },
  removePhoto: {
    alignSelf: 'center',
    marginTop: 6,
    padding: 6,
  },
  removePhotoText: { color: Colors.danger, fontSize: FontSize.sm, fontWeight: '600' },
  gpsBtn: {
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  gpsBtnText: { color: '#fff', fontWeight: '700', fontSize: FontSize.md },
  locationInfo: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: Spacing.sm,
  },
  locationText: { fontSize: FontSize.sm, fontWeight: '500', lineHeight: 20 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  divider: { flex: 1, height: 1 },
  dividerText: { fontSize: FontSize.xs },
  applyBtn: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: Spacing.sm,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  applyBtnText: { fontWeight: '600', fontSize: FontSize.sm },
  navBar: {
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderTopWidth: 1,
  },
  navBtn: {
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtn: { borderWidth: 1, paddingHorizontal: Spacing.lg },
  nextBtn: { flex: 1 },
  navBtnText: { fontSize: FontSize.md, fontWeight: '600' },
  nextBtnText: { color: '#fff', fontSize: FontSize.md, fontWeight: '700' },
});
