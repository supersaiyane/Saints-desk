const BASE_URL = "http://127.0.0.1:8741";

export async function apiFetch<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail ?? `API error: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export interface NotePreview {
  id: string;
  title: string;
  section: string;
  preview: string;
  tags: string[];
  updated_at: string;
}

export interface Note {
  id: string;
  title: string;
  section: string;
  tags: string[];
  status: string | null;
  pinned: boolean;
  archived: boolean;
  created_at: string;
  updated_at: string;
  body: string;
}

export interface CommandCenterSnapshot {
  today: Note | null;
  week: Note | null;
  projects: ProjectSummary[];
  ideas_count: number;
  content_upcoming: number;
  recent_metrics: string[];
  reference_count: number;
}

export interface ProjectSummary {
  id: string;
  title: string;
  status: string | null;
  tags: string[];
  updated_at: string;
  preview: string;
}

export const api = {
  listNotes: (section?: string) =>
    apiFetch<NotePreview[]>(
      `/notes${section ? `?section=${section}` : ""}`,
    ),

  getNote: (id: string) => apiFetch<Note>(`/notes/${id}`),

  createNote: (data: {
    section: string;
    title: string;
    body?: string;
    tags?: string[];
  }) =>
    apiFetch<Note>("/notes", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateNote: (
    id: string,
    data: { body?: string; title?: string; tags?: string[] },
  ) =>
    apiFetch<Note>(`/notes/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  deleteNote: (id: string) =>
    apiFetch<{ ok: boolean }>(`/notes/${id}`, { method: "DELETE" }),

  dashboard: () => apiFetch<CommandCenterSnapshot>("/dashboard"),

  dashboardToday: () => apiFetch<Note>("/dashboard/today"),
};
