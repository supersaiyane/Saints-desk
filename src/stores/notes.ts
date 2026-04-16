import { create } from "zustand";
import {
  api,
  type Note,
  type NotePreview,
  type CommandCenterSnapshot,
} from "../api/client";

interface NotesState {
  // Sidebar data
  snapshot: CommandCenterSnapshot | null;
  sectionNotes: Record<string, NotePreview[]>;

  // Active note
  activeNote: Note | null;
  activeNoteId: string | null;
  isDirty: boolean;

  // Loading
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchDashboard: () => Promise<void>;
  fetchSectionNotes: (section: string) => Promise<void>;
  selectNote: (id: string) => Promise<void>;
  closeNote: () => Promise<void>;
  updateBody: (body: string) => void;
  saveNote: () => Promise<void>;
  createNote: (section: string, title: string) => Promise<Note>;
  deleteNote: (id: string) => Promise<void>;
  clearError: () => void;
}

export const useNotesStore = create<NotesState>((set, get) => ({
  snapshot: null,
  sectionNotes: {},
  activeNote: null,
  activeNoteId: null,
  isDirty: false,
  isLoading: false,
  error: null,

  fetchDashboard: async () => {
    try {
      set({ isLoading: true, error: null });
      const snapshot = await api.dashboard();
      set({ snapshot, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  fetchSectionNotes: async (section: string) => {
    try {
      const notes = await api.listNotes(section);
      set((state) => ({
        sectionNotes: { ...state.sectionNotes, [section]: notes },
      }));
    } catch (e) {
      set({ error: (e as Error).message });
    }
  },

  selectNote: async (id: string) => {
    const { isDirty } = get();
    if (isDirty) {
      await get().saveNote();
    }
    try {
      set({ isLoading: true });
      const note = await api.getNote(id);
      set({ activeNote: note, activeNoteId: id, isDirty: false, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  closeNote: async () => {
    const { isDirty } = get();
    if (isDirty) {
      await get().saveNote();
    }
    set({ activeNote: null, activeNoteId: null, isDirty: false });
  },

  updateBody: (body: string) => {
    const { activeNote } = get();
    if (activeNote) {
      set({ activeNote: { ...activeNote, body }, isDirty: true });
    }
  },

  saveNote: async () => {
    const { activeNote, isDirty } = get();
    if (!activeNote || !isDirty) return;
    try {
      await api.updateNote(activeNote.id, { body: activeNote.body });
      set({ isDirty: false });
    } catch (e) {
      set({ error: (e as Error).message });
    }
  },

  createNote: async (section: string, title: string) => {
    const note = await api.createNote({ section, title });
    await get().fetchSectionNotes(section);
    await get().fetchDashboard();
    return note;
  },

  deleteNote: async (id: string) => {
    try {
      const { activeNote } = get();
      const sectionToRefresh = activeNote?.section;

      await api.deleteNote(id);

      // Clear editor
      set({ activeNote: null, activeNoteId: null, isDirty: false });

      // Refresh the section note list and dashboard counts
      if (sectionToRefresh) {
        await get().fetchSectionNotes(sectionToRefresh);
      }
      await get().fetchDashboard();
    } catch (e) {
      set({ error: (e as Error).message });
    }
  },

  clearError: () => set({ error: null }),
}));
