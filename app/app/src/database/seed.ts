import { v4 as uuidv4 } from 'uuid';
import { insertProblem, insertDepartment, insertUser, getAllProblems } from './database';
import { Problem, Department, User } from '../types';

// Center coordinates for the city (Varginha, MG as example)
const BASE_LAT = -21.5513;
const BASE_LNG = -45.4308;

const randomOffset = () => (Math.random() - 0.5) * 0.05;

const SEED_PROBLEMS: Omit<Problem, 'id'>[] = [
  {
    title: 'Buraco enorme na Rua das Flores',
    description: 'Buraco de aproximadamente 1 metro de diâmetro na pista principal.',
    category: 'Buraco',
    status: 'Reportado',
    latitude: BASE_LAT + randomOffset(),
    longitude: BASE_LNG + randomOffset(),
    neighborhood: 'Centro',
    priority: 'Alta',
    userId: 'user-1',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    likes: 12,
  },
  {
    title: 'Lâmpada queimada na Rua das Acácias',
    description: 'Poste sem luz na esquina, representando risco à segurança.',
    category: 'Lâmpada Queimada',
    status: 'Resolvido',
    latitude: BASE_LAT + randomOffset(),
    longitude: BASE_LNG + randomOffset(),
    neighborhood: 'Centro',
    priority: 'Alta',
    userId: 'user-1',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 24).toISOString(),
    likes: 5,
  },
  {
    title: 'Calçada danificada na Rua das Flores, 320',
    description: 'Calçada completamente destruída, dificultando a acessibilidade.',
    category: 'Calçada Danificada',
    status: 'Reportado',
    latitude: BASE_LAT + randomOffset(),
    longitude: BASE_LNG + randomOffset(),
    neighborhood: 'Centro',
    priority: 'Média',
    userId: 'user-2',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 54).toISOString(),
    likes: 1,
  },
  {
    title: 'Lixo acumulado no Belmonte',
    description: 'Acúmulo de lixo há mais de uma semana sem coleta.',
    category: 'Lixo Acumulado',
    status: 'Em Andamento',
    latitude: BASE_LAT + randomOffset(),
    longitude: BASE_LNG + randomOffset(),
    neighborhood: 'Belmonte',
    priority: 'Alta',
    userId: 'user-2',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    likes: 8,
  },
  {
    title: 'Esgoto a céu aberto na Av. Principal',
    description: 'Tubulação de esgoto rompida causando mau cheiro e contaminação.',
    category: 'Esgoto',
    status: 'Em Análise',
    latitude: BASE_LAT + randomOffset(),
    longitude: BASE_LNG + randomOffset(),
    neighborhood: 'São Sebastião',
    priority: 'Alta',
    userId: 'user-1',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    likes: 15,
  },
  {
    title: 'Buraco na Rua Coronel',
    description: 'Buraco causando acidentes de moto.',
    category: 'Buraco',
    status: 'Resolvido',
    latitude: BASE_LAT + randomOffset(),
    longitude: BASE_LNG + randomOffset(),
    neighborhood: 'São Sebastião',
    priority: 'Média',
    userId: 'user-3',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
    likes: 4,
  },
  {
    title: 'Lâmpadas apagadas no Parque Municipal',
    description: 'Três postes sem iluminação no parque central.',
    category: 'Lâmpada Queimada',
    status: 'Reportado',
    latitude: BASE_LAT + randomOffset(),
    longitude: BASE_LNG + randomOffset(),
    neighborhood: 'Aterrado',
    priority: 'Média',
    userId: 'user-3',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1).toISOString(),
    likes: 3,
  },
  {
    title: 'Entulho jogado no terreno baldio',
    description: 'Descarte irregular de entulho e móveis velhos.',
    category: 'Lixo Acumulado',
    status: 'Reportado',
    latitude: BASE_LAT + randomOffset(),
    longitude: BASE_LNG + randomOffset(),
    neighborhood: 'Vila Nova',
    priority: 'Baixa',
    userId: 'user-2',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
    likes: 0,
  },
  {
    title: 'Calçada irregular no Jardim América',
    description: 'Pedras levantadas causando risco de queda para pedestres.',
    category: 'Calçada Danificada',
    status: 'Reportado',
    latitude: BASE_LAT + randomOffset(),
    longitude: BASE_LNG + randomOffset(),
    neighborhood: 'Jardim América',
    priority: 'Média',
    userId: 'user-1',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4).toISOString(),
    likes: 2,
  },
  {
    title: 'Bueiro entupido no Parque Verde',
    description: 'Água acumulada na via após chuva por bueiro entupido.',
    category: 'Esgoto',
    status: 'Resolvido',
    latitude: BASE_LAT + randomOffset(),
    longitude: BASE_LNG + randomOffset(),
    neighborhood: 'Parque Verde',
    priority: 'Alta',
    userId: 'user-3',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 15).toISOString(),
    likes: 7,
  },
];

const SEED_DEPARTMENTS: Department[] = [
  {
    id: uuidv4(),
    name: 'Secretaria de Obras',
    category: 'Buraco',
    email: 'obras@prefeitura.gov.br',
    contactName: 'Carlos Mendes',
    phone: '(35) 3212-1234',
    isActive: true,
  },
  {
    id: uuidv4(),
    name: 'Secretaria de Iluminação',
    category: 'Lâmpada Queimada',
    email: 'iluminacao@prefeitura.gov.br',
    contactName: 'Ana Paula',
    phone: '(35) 3212-5678',
    isActive: true,
  },
  {
    id: uuidv4(),
    name: 'Secretaria de Limpeza Urbana',
    category: 'Lixo Acumulado',
    email: 'limpeza@prefeitura.gov.br',
    contactName: 'Roberto Silva',
    phone: '(35) 3212-9012',
    isActive: true,
  },
  {
    id: uuidv4(),
    name: 'SAAE - Saneamento',
    category: 'Esgoto',
    email: 'saae@saae.gov.br',
    contactName: 'Fernanda Costa',
    phone: '(35) 3213-0001',
    isActive: true,
  },
];

const SEED_USERS: User[] = [
  {
    id: 'user-1',
    name: 'João Silva',
    email: 'joao@email.com',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 90).toISOString(),
  },
  {
    id: 'user-2',
    name: 'Maria Oliveira',
    email: 'maria@email.com',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 60).toISOString(),
  },
  {
    id: 'user-3',
    name: 'Pedro Santos',
    email: 'pedro@email.com',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(),
  },
];

export const seedDatabase = async (): Promise<void> => {
  const existing = await getAllProblems();
  if (existing.length > 0) return; // already seeded

  for (const user of SEED_USERS) {
    await insertUser(user);
  }
  for (const dept of SEED_DEPARTMENTS) {
    await insertDepartment(dept);
  }
  for (const problem of SEED_PROBLEMS) {
    await insertProblem({ id: uuidv4(), ...problem });
  }
};
