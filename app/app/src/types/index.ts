export type ProblemCategory =
  | 'Buraco'
  | 'Lâmpada Queimada'
  | 'Lixo Acumulado'
  | 'Calçada Danificada'
  | 'Esgoto'
  | 'Outros';

export type ProblemStatus =
  | 'Reportado'
  | 'Em Análise'
  | 'Em Andamento'
  | 'Resolvido';

export type Priority = 'Baixa' | 'Média' | 'Alta';

export interface Problem {
  id: string;
  title: string;
  description: string;
  category: ProblemCategory;
  status: ProblemStatus;
  photo?: string;
  latitude: number;
  longitude: number;
  neighborhood: string;
  priority: Priority;
  userId: string;
  createdAt: string;
  likes: number;
}

export interface Department {
  id: string;
  name: string;
  category: string;
  email: string;
  contactName: string;
  phone: string;
  isActive: boolean;
}

export interface IntegrationLog {
  id: string;
  problemId: string;
  problemTitle: string;
  departmentName: string;
  eventType: string;
  statusFrom: string;
  statusTo: string;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface CategoryStat {
  category: ProblemCategory;
  count: number;
  color: string;
}

export interface NeighborhoodStat {
  neighborhood: string;
  total: number;
  resolved: number;
  percentage: number;
}
