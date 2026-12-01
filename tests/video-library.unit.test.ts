import { describe, expect, it } from "vitest";
import {
  VIDEO_LIBRARY_KEY,
  emptyVideoLibrary,
  markPracticeOpened,
  movePracticeItem,
  parseVideoLibrary,
  readVideoLibrary,
  syncVideoLibrary,
  toggleLibraryItem,
  updateVideoLibrary,
} from "../src/useVideoLibrary";

function memoryStorage(initial?: string) {
  const entries = new Map<string, string>([["volleyball-quiz-result", "existing quiz record"]]);
  if (initial !== undefined) entries.set(VIDEO_LIBRARY_KEY, initial);
  const writes: string[] = [];
  return {
    entries,
    writes,
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => { writes.push(key); entries.set(key, value); },
  };
}

describe("video library schema and order", () => {
  it("restores independent ordered lists and removes duplicate IDs without deleting unknown catalog IDs", () => {
    expect(parseVideoLibrary(JSON.stringify({ version: 1, favorites: ["v2", "v1", "v2"], practice: ["old-video", "v2", "old-video"] })))
      .toEqual({ version: 1, favorites: ["v2", "v1"], practice: ["old-video", "v2"] });
    expect(parseVideoLibrary(null)).toEqual(emptyVideoLibrary());
  });

  it.each([
    "broken JSON", "null", "[]", "{}",
    JSON.stringify({ version: 2, favorites: [], practice: [] }),
    JSON.stringify({ version: 1, favorites: [3], practice: [] }),
    JSON.stringify({ version: 1, favorites: [], practice: [" "] }),
    JSON.stringify({ version: 1, favorites: [], practice: "v1" }),
  ])("rejects unsupported or malformed data instead of treating it as an empty list: %s", raw => {
    expect(() => parseVideoLibrary(raw)).toThrow();
  });

  it("favorite removal leaves the same video's practice membership intact", () => {
    const original = { version: 1 as const, favorites: ["v1"], practice: ["v1", "v2"] };
    const changed = toggleLibraryItem(original, "favorites", "v1");
    expect(changed).toEqual({ version: 1, favorites: [], practice: ["v1", "v2"] });
    expect(original.favorites).toEqual(["v1"]);
    expect(toggleLibraryItem(changed, "favorites", "v1").favorites).toEqual(["v1"]);
    expect(toggleLibraryItem(changed, "practice", "v1").practice).toEqual(["v2"]);
    expect(toggleLibraryItem(changed, "practice", "")).toBe(changed);
  });

  it("moves practice items one place without changing favorites or wrapping at the edges", () => {
    const library = { version: 1 as const, favorites: ["v3", "v1"], practice: ["v1", "v2", "v3"] };
    expect(movePracticeItem(library, "v2", -1)).toEqual({ ...library, practice: ["v2", "v1", "v3"] });
    expect(movePracticeItem(library, "v2", 1)).toEqual({ ...library, practice: ["v1", "v3", "v2"] });
    expect(movePracticeItem(library, "v1", -1)).toBe(library);
    expect(movePracticeItem(library, "v3", 1)).toBe(library);
    expect(movePracticeItem(library, "missing", 1)).toBe(library);
    expect(library.practice).toEqual(["v1", "v2", "v3"]);
  });
});

describe("video library storage boundaries", () => {
  it("resumes a saved video by ID after a new visit or a reorder, and forgets it on removal", () => {
    const storage = memoryStorage(JSON.stringify({ version: 1, favorites: ["a"], practice: ["a", "b"] }));
    let current = readVideoLibrary(storage);
    expect(current.library.practiceResumeId).toBeUndefined();
    current = updateVideoLibrary(storage, current, library => markPracticeOpened(library, "unsaved"));
    expect(storage.writes).toHaveLength(0);
    current = updateVideoLibrary(storage, current, library => markPracticeOpened(library, "b"));
    current = updateVideoLibrary(storage, current, library => markPracticeOpened(library, "b"));
    expect(storage.writes).toHaveLength(1);
    current = updateVideoLibrary(storage, current, library => movePracticeItem(library, "b", -1));
    expect(readVideoLibrary(storage).library).toEqual({
      version: 1, favorites: ["a"], practice: ["b", "a"], practiceResumeId: "b",
    });
    updateVideoLibrary(storage, current, library => toggleLibraryItem(library, "practice", "b"));
    expect(readVideoLibrary(storage).library).toEqual({ version: 1, favorites: ["a"], practice: ["a"] });
  });

  it("retains the queue when an old resume ID no longer belongs to it", () => {
    const raw = JSON.stringify({ version: 1, favorites: ["v2"], practice: ["v1"], practiceResumeId: "v2" });
    expect(parseVideoLibrary(raw)).toEqual({ version: 1, favorites: ["v2"], practice: ["v1"] });
  });

  it("reorders visible neighbors while preserving unavailable catalog IDs", () => {
    const library = { version: 1 as const, favorites: [], practice: ["v1", "unavailable", "v2"] };
    expect(movePracticeItem(library, "v1", 1, ["v1", "v2"]).practice).toEqual(["v2", "unavailable", "v1"]);
    expect(movePracticeItem(library, "v2", -1, ["v1", "v2"]).practice).toEqual(["v2", "unavailable", "v1"]);
    expect(library.practice).toEqual(["v1", "unavailable", "v2"]);
  });
  it("writes only its own key, restores the last order, and leaves reading side-effect free", () => {
    const storage = memoryStorage();
    let snapshot = readVideoLibrary(storage);
    expect(storage.writes).toEqual([]);
    snapshot = updateVideoLibrary(storage, snapshot, library => toggleLibraryItem(library, "practice", "v1"));
    snapshot = updateVideoLibrary(storage, snapshot, library => toggleLibraryItem(library, "practice", "v2"));
    snapshot = updateVideoLibrary(storage, snapshot, library => movePracticeItem(library, "v2", -1));
    expect(readVideoLibrary(storage).library.practice).toEqual(["v2", "v1"]);
    expect(storage.entries.get("volleyball-quiz-result")).toBe("existing quiz record");
    expect(new Set(storage.writes)).toEqual(new Set([VIDEO_LIBRARY_KEY]));
    expect(snapshot.storageMessage).toBe("");
  });

  it("preserves malformed raw bytes and keeps all subsequent changes in memory", () => {
    const raw = '{"version": 99, "important": "keep me"}';
    const storage = memoryStorage(raw);
    let snapshot = readVideoLibrary(storage);
    expect(snapshot.persistent).toBe(false);
    expect(snapshot.storageMessage).toContain("원본을 보존");
    snapshot = updateVideoLibrary(storage, snapshot, library => toggleLibraryItem(library, "favorites", "v1"));
    snapshot = updateVideoLibrary(storage, snapshot, library => toggleLibraryItem(library, "practice", "v2"));
    expect(snapshot.library).toEqual({ version: 1, favorites: ["v1"], practice: ["v2"] });
    expect(storage.entries.get(VIDEO_LIBRARY_KEY)).toBe(raw);
    expect(storage.writes).toEqual([]);
  });

  it("continues in memory when access is denied and retains original storage after a failed write", () => {
    const unavailable = readVideoLibrary(null);
    expect(updateVideoLibrary(null, unavailable, library => toggleLibraryItem(library, "favorites", "v1")).library.favorites).toEqual(["v1"]);
    const raw = JSON.stringify({ version: 1, favorites: ["v1"], practice: [] });
    const storage = memoryStorage(raw);
    const failing = { getItem: storage.getItem, setItem: () => { throw Error("QuotaExceededError"); } };
    const changed = updateVideoLibrary(failing, readVideoLibrary(failing), library => toggleLibraryItem(library, "practice", "v2"));
    expect(changed.library.practice).toEqual(["v2"]);
    expect(changed.persistent).toBe(false);
    expect(changed.storageMessage).toContain("이 탭에서만");
    expect(storage.entries.get(VIDEO_LIBRARY_KEY)).toBe(raw);
    expect(readVideoLibrary({ getItem: () => { throw Error("SecurityError"); }, setItem: storage.setItem }).persistent).toBe(false);
  });

  it("incorporates a newer saved change before a local operation, and syncs removal from another tab", () => {
    const storage = memoryStorage();
    const stale = readVideoLibrary(storage);
    storage.entries.set(VIDEO_LIBRARY_KEY, JSON.stringify({ version: 1, favorites: ["remote"], practice: ["v2", "v1"] }));
    const changed = updateVideoLibrary(storage, stale, library => toggleLibraryItem(library, "favorites", "local"));
    expect(changed.library).toEqual({ version: 1, favorites: ["remote", "local"], practice: ["v2", "v1"] });
    storage.entries.delete(VIDEO_LIBRARY_KEY);
    expect(syncVideoLibrary(storage, changed).library).toEqual(emptyVideoLibrary());
  });

  it("protects an invalid update from another tab and retains the last usable local lists", () => {
    const storage = memoryStorage(JSON.stringify({ version: 1, favorites: ["v1"], practice: ["v2"] }));
    const valid = readVideoLibrary(storage);
    storage.entries.set(VIDEO_LIBRARY_KEY, "invalid external data");
    const changed = updateVideoLibrary(storage, valid, library => toggleLibraryItem(library, "practice", "v3"));
    expect(changed.library.practice).toEqual(["v2", "v3"]);
    expect(changed.library.favorites).toEqual(["v1"]);
    expect(changed.persistent).toBe(false);
    expect(storage.entries.get(VIDEO_LIBRARY_KEY)).toBe("invalid external data");
    expect(storage.writes).toEqual([]);
    storage.entries.delete(VIDEO_LIBRARY_KEY);
    expect(syncVideoLibrary(storage, changed)).toBe(changed);
  });
});
