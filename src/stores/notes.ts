import { create } from "zustand";

interface Note {
  id: string;
  title: string;
  section: string;
  tags: string[];
  updated_at: string;
}

interface NotesState {
  notes: Note[];
  activeNoteId: string | null;
  setNotes: (notes: Note[]) => void;
  setActiveNote: (id: string | null) => void;
}

export const useNotesStore = create<NotesState>((set) => ({
  notes: [],
  activeNoteId: null,
  setNotes: (notes) => set({ notes }),
  setActiveNote: (id) => set({ activeNoteId: id }),
}));
