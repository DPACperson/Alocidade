export const Colors = {
  primary: '#6B4EFF',
  primaryLight: '#EDE9FF',
  secondary: '#FF6B6B',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
  info: '#3B82F6',

  background: '#F8F9FA',
  backgroundDark: '#0F172A',
  surface: '#FFFFFF',
  surfaceDark: '#1E293B',
  border: '#E2E8F0',
  borderDark: '#334155',

  text: '#1E293B',
  textSecondary: '#64748B',
  textDark: '#F1F5F9',
  textSecondaryDark: '#94A3B8',

  categoryColors: {
    Buraco: '#EF4444',
    'Lâmpada Queimada': '#F59E0B',
    'Lixo Acumulado': '#22C55E',
    'Calçada Danificada': '#A855F7',
    Esgoto: '#3B82F6',
    Outros: '#94A3B8',
  } as Record<string, string>,

  statusColors: {
    Reportado: '#F59E0B',
    'Em Análise': '#3B82F6',
    'Em Andamento': '#A855F7',
    Resolvido: '#22C55E',
  } as Record<string, string>,

  priorityColors: {
    Baixa: '#22C55E',
    Média: '#F59E0B',
    Alta: '#EF4444',
  } as Record<string, string>,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const FontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const BorderRadius = {
  sm: 6,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
};
