import { useCallback, useEffect, useRef, useState } from "react";
import type { Video } from "./lib";

export const VIDEO_LIBRARY_KEY = "volleyball-video-library-v1";
export type VideoLibrary = {
  version: 1;
  favorites: string[];
  practice: string[];
  practiceResumeId?: string;
};
type LibraryList = "favorites" | "practice";
type LibraryStorage = Pick<Storage, "getItem" | "setItem">;
export type VideoLibrarySnapshot = {
  library: VideoLibrary;
  persistent: boolean;
  storageMessage: string;
};

const memoryNotice = "지금 변경은 이 탭에서만 유지되며 새로고침하면 사라져요.";
const unavailableNotice = `이 브라우저에서는 영상 목록을 저장할 수 없어요. ${memoryNotice}`;
const invalidNotice = `저장된 영상 목록을 읽을 수 없어 원본을 보존했어요. ${memoryNotice}`;
export function emptyVideoLibrary(): VideoLibrary {
  return { version: 1, favorites: [], practice: [] };
}

// An unknown version or malformed field is never silently replaced in storage.
export function parseVideoLibrary(raw: string | null): VideoLibrary {
  if (raw === null) return emptyVideoLibrary();
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error("영상 목록 형식 오류");
  const row = value as Record<string, unknown>;
  const validIds = (ids: unknown): ids is string[] =>
    Array.isArray(ids) && ids.every(id => typeof id === "string" && id.trim().length > 0);
  if (row.version !== 1 || !validIds(row.favorites) || !validIds(row.practice))
    throw Error("영상 목록 버전 또는 항목 오류");
  const library: VideoLibrary = { version: 1, favorites: [...new Set(row.favorites)], practice: [...new Set(row.practice)] };
  if (typeof row.practiceResumeId === "string" && library.practice.includes(row.practiceResumeId))
    library.practiceResumeId = row.practiceResumeId;
  return library;
}

export function toggleLibraryItem(library: VideoLibrary, list: LibraryList, id: string): VideoLibrary {
  if (!id.trim()) return library;
  const ids = library[list];
  const next = { ...library, [list]: ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id] };
  if (list === "practice" && library.practiceResumeId === id) delete next.practiceResumeId;
  return next;
}

export function markPracticeOpened(library: VideoLibrary, id: string): VideoLibrary {
  if (!library.practice.includes(id) || library.practiceResumeId === id) return library;
  return { ...library, practiceResumeId: id };
}

export function availablePracticeVideos(library: VideoLibrary, catalog: readonly Video[]): Video[] {
  const byId = new Map(catalog.map(video => [video.id, video]));
  return library.practice.flatMap(id => byId.get(id) ?? []);
}

export function movePracticeItem(library: VideoLibrary, id: string, direction: -1 | 1, visibleIds?: readonly string[]): VideoLibrary {
  const visible = visibleIds ? library.practice.filter(item => visibleIds.includes(item)) : library.practice;
  const visibleIndex = visible.indexOf(id);
  const neighbor = visible[visibleIndex + direction];
  const index = library.practice.indexOf(id);
  const target = library.practice.indexOf(neighbor);
  if ((direction !== -1 && direction !== 1) || visibleIndex < 0 || index < 0 || target < 0)
    return library;
  const practice = [...library.practice];
  [practice[index], practice[target]] = [practice[target], practice[index]];
  return { ...library, practice };
}

export function syncVideoLibrary(storage: LibraryStorage | null, current: VideoLibrarySnapshot): VideoLibrarySnapshot {
  // Keep unsaved changes and protected raw data intact for the rest of this tab's session.
  if (!current.persistent) return current;
  let raw: string | null;
  try {
    if (!storage) throw Error("저장소 접근 불가");
    raw = storage.getItem(VIDEO_LIBRARY_KEY);
  } catch {
    return { ...current, persistent: false, storageMessage: unavailableNotice };
  }
  try {
    return { library: parseVideoLibrary(raw), persistent: true, storageMessage: "" };
  } catch {
    return { ...current, persistent: false, storageMessage: invalidNotice };
  }
}

export function readVideoLibrary(storage: LibraryStorage | null): VideoLibrarySnapshot {
  return syncVideoLibrary(storage, { library: emptyVideoLibrary(), persistent: true, storageMessage: "" });
}

export function updateVideoLibrary(
  storage: LibraryStorage | null,
  current: VideoLibrarySnapshot,
  change: (library: VideoLibrary) => VideoLibrary,
): VideoLibrarySnapshot {
  // Incorporate another tab's latest saved change before applying this tab's action.
  const synced = syncVideoLibrary(storage, current);
  const library = change(synced.library);
  if (library === synced.library) return synced;
  const next = { ...synced, library };
  if (!next.persistent) return next;
  try {
    if (!storage) throw Error("저장소 접근 불가");
    storage.setItem(VIDEO_LIBRARY_KEY, JSON.stringify(library));
    return next;
  } catch {
    return { ...next, persistent: false, storageMessage: unavailableNotice };
  }
}

function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function useVideoLibrary() {
  const [snapshot, setSnapshot] = useState(() => readVideoLibrary(browserStorage()));
  const current = useRef(snapshot);
  const change = useCallback((operation: (library: VideoLibrary) => VideoLibrary) => {
    const next = updateVideoLibrary(browserStorage(), current.current, operation);
    current.current = next;
    setSnapshot(next);
  }, []);

  useEffect(() => {
    const receive = (event: StorageEvent) => {
      if (event.key !== VIDEO_LIBRARY_KEY && event.key !== null) return;
      const storage = browserStorage();
      if (event.storageArea !== storage) return;
      // Read the current value instead of a possibly outdated queued event payload.
      const next = syncVideoLibrary(storage, current.current);
      current.current = next;
      setSnapshot(next);
    };
    window.addEventListener("storage", receive);
    return () => window.removeEventListener("storage", receive);
  }, []);

  const toggleFavorite = useCallback((id: string) => change(library => toggleLibraryItem(library, "favorites", id)), [change]);
  const togglePractice = useCallback((id: string) => change(library => toggleLibraryItem(library, "practice", id)), [change]);
  const movePractice = useCallback((id: string, direction: -1 | 1, visibleIds?: readonly string[]) => change(library => movePracticeItem(library, id, direction, visibleIds)), [change]);
  const openPractice = useCallback((id: string) => change(library => markPracticeOpened(library, id)), [change]);

  return { library: snapshot.library, toggleFavorite, togglePractice, movePractice, openPractice, storageMessage: snapshot.storageMessage };
}

export type VideoLibraryController = ReturnType<typeof useVideoLibrary>;
