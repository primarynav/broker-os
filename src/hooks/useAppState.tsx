import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import type { UserRole, Alert } from '../types';
import { alerts as seed } from '../data/mockData';

interface AppState {
  role: UserRole;
  setRole: (r: UserRole) => void;
  selectedBmId: string;
  setSelectedBmId: (id: string) => void;
  alerts: Alert[];
  dismissAlert: (id: string) => void;
  notes: Record<string, string>;
  saveNote: (brokerId: string, note: string) => void;
  done: Set<string>;
  markDone: (id: string) => void;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<UserRole>('bm');
  const [selectedBmId, setSelectedBmId] = useState('BM-001');
  const [alerts, setAlerts] = useState<Alert[]>(seed);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [done, setDone] = useState<Set<string>>(new Set());

  const dismissAlert = useCallback((id: string) => {
    setAlerts(p => p.map(a => a.id === id ? { ...a, dismissed: true } : a));
  }, []);
  const saveNote = useCallback((brokerId: string, note: string) => {
    setNotes(p => ({ ...p, [brokerId]: note }));
  }, []);
  const markDone = useCallback((id: string) => {
    setDone(p => new Set(p).add(id));
  }, []);

  return (
    <Ctx.Provider value={{ role, setRole, selectedBmId, setSelectedBmId, alerts, dismissAlert, notes, saveNote, done, markDone }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAppState must be inside AppProvider');
  return ctx;
}
