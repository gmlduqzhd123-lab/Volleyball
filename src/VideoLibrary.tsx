import { createContext, useContext } from "react";
import { ArrowDown, ArrowUp, ListPlus, Star } from "lucide-react";
import type { Video } from "./lib";
import { useVideoLibrary } from "./useVideoLibrary";

const LibraryContext = createContext<ReturnType<typeof useVideoLibrary> | null>(null);

export function VideoLibraryProvider({ children }: { children: React.ReactNode }) {
  const state = useVideoLibrary();
  return <LibraryContext.Provider value={state}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  const state = useContext(LibraryContext);
  if (!state) throw Error("VideoLibraryProvider is required");
  return state;
}

export function LibraryNotice() {
  const { storageMessage } = useLibrary();
  return storageMessage ? <p className="library-notice" role="status">{storageMessage}</p> : null;
}

export function VideoSaveActions({ video }: { video: Video }) {
  const { library, toggleFavorite, togglePractice } = useLibrary();
  const favorite = library.favorites.includes(video.id);
  const practice = library.practice.includes(video.id);
  function toggle(event: React.MouseEvent<HTMLButtonElement>, action: (id: string) => void) {
    const trigger = event.currentTarget;
    action(video.id);
    // Removing the last visible saved card should leave a reachable keyboard focus.
    requestAnimationFrame(() => {
      if (!document.contains(trigger)) {
        document.querySelector<HTMLButtonElement>('.collection-tabs button[aria-pressed="true"]')?.focus({ preventScroll: true });
      }
    });
  }
  return <div className="video-save-actions">
    <button type="button" aria-pressed={favorite}
      aria-label={`${favorite ? "즐겨찾기에서 해제" : "즐겨찾기에 추가"}: ${video.title}`}
      onClick={event => toggle(event, toggleFavorite)}>
      <Star size={17} aria-hidden="true" fill={favorite ? "currentColor" : "none"} />
      {favorite ? "즐겨찾기됨" : "즐겨찾기"}
    </button>
    <button type="button" aria-pressed={practice}
      aria-label={`${practice ? "연습 목록에서 빼기" : "연습 목록에 담기"}: ${video.title}`}
      onClick={event => toggle(event, togglePractice)}>
      <ListPlus size={17} aria-hidden="true" />{practice ? "연습 목록에서 빼기" : "연습 목록에 담기"}
    </button>
  </div>;
}

export function PracticeOrder({ video, ids, disabled }: { video: Video; ids: string[]; disabled: boolean }) {
  const { movePractice } = useLibrary();
  const index = ids.indexOf(video.id);
  return <div className="practice-order">
    <span>연습 <b>{index + 1}</b> / {ids.length}</span>
    <button type="button" disabled={disabled || index <= 0} aria-label={`위로 이동: ${video.title}`}
      onClick={() => movePractice(video.id, -1, ids)}><ArrowUp size={18} aria-hidden="true" /></button>
    <button type="button" disabled={disabled || index === ids.length - 1} aria-label={`아래로 이동: ${video.title}`}
      onClick={() => movePractice(video.id, 1, ids)}><ArrowDown size={18} aria-hidden="true" /></button>
  </div>;
}
