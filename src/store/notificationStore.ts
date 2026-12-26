import { create } from 'zustand';
export interface Note { id: string; to: string; text: string; read: boolean }
export const useNotifications = create<{ notes: Note[]; push: (to: string, text: string) => void; markRead: (to: string) => void }>((set) => ({
  notes: [
    { id: 'N1', to: 'admin', text: 'New operator registration: Leie Shuttle SRL', read: false },
    { id: 'N2', to: 'OP-001', text: 'New driver application: Amira El Idrissi', read: false },
    { id: 'N3', to: 'OP-002', text: 'New driver application: Pieter Claes', read: false },
  ],
  push: (to, text) => set((s) => ({ notes: [{ id: crypto.randomUUID(), to, text, read: false }, ...s.notes] })),
  markRead: (to) => set((s) => ({ notes: s.notes.map((n) => (n.to === to ? { ...n, read: true } : n)) })),
}));
