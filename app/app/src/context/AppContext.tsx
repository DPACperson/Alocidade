import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { Problem } from '../types';
import { getAllProblems, insertProblem, updateProblemStatus, likeProblem } from '../database/database';

interface AppContextValue {
  problems: Problem[];
  isDarkMode: boolean;
  isLoading: boolean;
  toggleDarkMode: () => void;
  refreshProblems: () => Promise<void>;
  addProblem: (problem: Problem) => Promise<void>;
  changeStatus: (id: string, status: Problem['status']) => Promise<void>;
  toggleLike: (id: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [problems, setProblems] = useState<Problem[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const refreshProblems = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getAllProblems();
      setProblems(data);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const addProblem = useCallback(async (problem: Problem) => {
    await insertProblem(problem);
    await refreshProblems();
  }, [refreshProblems]);

  const changeStatus = useCallback(async (id: string, status: Problem['status']) => {
    await updateProblemStatus(id, status);
    await refreshProblems();
  }, [refreshProblems]);

  const toggleLike = useCallback(async (id: string) => {
    await likeProblem(id);
    await refreshProblems();
  }, [refreshProblems]);

  const toggleDarkMode = useCallback(() => setIsDarkMode(prev => !prev), []);

  return (
    <AppContext.Provider
      value={{
        problems,
        isDarkMode,
        isLoading,
        toggleDarkMode,
        refreshProblems,
        addProblem,
        changeStatus,
        toggleLike,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppContextValue => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};
