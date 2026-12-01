import { useEffect, useLayoutEffect, useRef, useState } from "react";
import ShareInstall from "./ShareInstall";
import { SkillDiagram } from "./SkillDiagram";
import { LibraryNotice, PracticeOrder, useLibrary, VideoSaveActions } from "./VideoLibrary";
import { availablePracticeVideos } from "./useVideoLibrary";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  CirclePlay,
  Clipboard,
  Download,
  ExternalLink,
  Flag,
  Menu,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import {
  categoryNames,
  videoCategoryTabs,
  filterVideos,
  relatedVideos,
  parseYoutubeUrl,
  positionNames,
  videoPositionTags,
  quizScore,
  validDate,
  validateLearning,
  validateVideos,
} from "./lib";
import type { Position, Quiz, Rule, Skill, Term, Video } from "./lib";
const officialRules =
  "https://www.kva.or.kr/user/template.do?fileNm=vlb2_1";
const nav = [
  ["home", "홈"],
  ["videos", "배구 영상"],
  ["beginner", "왕초보 배구 교실"],
  ["skills", "배구 기술 교실"],
  ["positions", "포지션 배우기"],
];
function useData<T>(
  name: string,
  validate: (input: unknown) => T[] = (input) =>
    validateLearning(name, input) as T[],
) {
  const [data, setData] = useState<T[]>([]),
    [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    fetch(`${import.meta.env.BASE_URL}data/${name}.json`, {
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error("읽기 실패");
        return r.json();
      })
      .then((v) => {
        setData(validate(v));
        setStatus("ready");
      })
      .catch((e) => {
        if (e.name !== "AbortError") setStatus("error");
      });
    return () => controller.abort();
    // Each resource has its own failure state, so another lesson stays usable.
  }, [name, attempt]);
  return { data, status, retry: () => setAttempt((n) => n + 1) };
}
type Resource<T> = ReturnType<typeof useData<T>>;
function DataState({
  resource,
  label,
}: {
  resource: Resource<unknown>;
  label: string;
}) {
  if (resource.status === "loading")
    return (
      <div className="notice" role="status">
        {label} 불러오는 중…
      </div>
    );
  if (resource.status === "error")
    return (
      <div className="notice error" role="alert">
        <strong>{label}{label.endsWith('자료') ? '를' : '을'} 불러올 수 없습니다.</strong>
        <p>
          네트워크 연결이나 데이터 파일을 확인해 주세요. 다른 학습 메뉴는 계속
          이용할 수 있어요.
        </p>
        <button className="button small" onClick={resource.retry}>
          <RotateCcw size={16} />
          다시 시도
        </button>
      </div>
    );
  return null;
}
function LinkButton({
  to,
  children,
  secondary = false,
}: {
  to: string;
  children: React.ReactNode;
  secondary?: boolean;
}) {
  return (
    <a className={`button ${secondary ? "secondary" : ""}`} href={`#/${to}`}>
      {children}
      <ArrowRight size={18} />
    </a>
  );
}
function Ball({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 180 180" aria-hidden="true">
      <defs>
        <clipPath id="ballclip">
          <circle cx="90" cy="90" r="85" />
        </clipPath>
      </defs>
      <circle cx="90" cy="90" r="85" fill="#fff7d9" />
      <g clipPath="url(#ballclip)" fill="none" stroke="#194438" strokeWidth="3">
        <path d="M0 62 Q74 7 99 85 Q155 93 157 167 M12 37 Q93 -7 122 85 Q178 114 177 155 M99 85 Q52 141 0 117 M81 61 Q22 75 11 137 M82 61 Q91 135 59 175 M122 85 Q135 42 172 21" />
        <path d="M-5 65 Q61 12 81 61 Q22 75 11 137" fill="#ff865e" />
        <path
          d="M99 85 Q155 93 157 167 L128 181 Q115 132 99 85"
          fill="#efbd44"
        />
      </g>
      <circle
        cx="90"
        cy="90"
        r="85"
        fill="none"
        stroke="#194438"
        strokeWidth="3"
      />
    </svg>
  );
}
function HeroArt() {
  return (
    <div className="hero-art" aria-hidden="true">
      <span className="art-label">9-PLAYER VOLLEYBALL</span>
      <div className="art-orbit" />
      <svg className="art-court" viewBox="0 0 500 300">
        <path
          d="M30 260 L170 35 L480 90 L340 290 Z"
          fill="#396f54"
          stroke="#c8d8a5"
          strokeWidth="2"
        />
        <path
          d="M103 145 L407 201"
          stroke="#c8d8a5"
          strokeWidth="2"
        />
        <path
          d="M105 143 L105 69 L409 126 L409 203"
          fill="none"
          stroke="#f5f0cf"
          strokeWidth="4"
        />
        <path
          d="M105 70 L409 126 L409 161 L105 106 Z"
          fill="#173f35"
          stroke="#e5e9cc"
        />
        <path
          d="M105 82 L409 138 M105 94 L409 150 M132 75 L132 111 M165 81 L165 117 M198 87 L198 123 M231 93 L231 129 M264 99 L264 135 M297 105 L297 141 M330 111 L330 147 M363 117 L363 153 M396 123 L396 159"
          stroke="#bacbb0"
          strokeWidth="1"
        />
        {[[142,177],[241,190],[340,203],[121,211],[220,224],[319,236],[100,245],[199,256],[298,266]].map(([x,y],i)=>(
          <g key={i} className="home-nine-player">
            <circle cx={x} cy={y} r="11" fill="#fff5d8" stroke="#183f35" strokeWidth="2" />
            <circle cx={x} cy={y} r="3" fill="#ff966c" />
          </g>
        ))}
      </svg>
      <Ball className="hero-ball" />
      <div className="art-badge">
        <Trophy size={18} />
        <span>
          아홉 명이 함께,
          <br />
          <b>오늘도 배구왕!</b>
        </span>
      </div>
      <span className="art-star star-one">✳</span>
      <span className="art-star star-two">✦</span>
      <span className="art-number">9 / ONE TEAM</span>
    </div>
  );
}
function PageTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="page-title">
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}
function EmptyVideos({ reset }: { reset?: () => void }) {
  return (
    <div className="empty">
      <CirclePlay size={38} />
      <h3>
        {reset
          ? "조건에 맞는 영상이 없어요"
          : "우리의 첫 경기를 기다리고 있어요"}
      </h3>
      <p>
        {reset
          ? "검색어나 필터를 바꿔 다시 찾아보세요."
          : "확인된 유튜브 영상을 등록하면 이곳에서 함께 볼 수 있어요."}
      </p>
      {reset ? (
        <button className="button secondary small" onClick={reset}>
          필터 초기화
        </button>
      ) : (
        <span className="muted">
          현재 실제 등록 영상 0개 · 예시 영상은 재생하지 않아요
        </span>
      )}
    </div>
  );
}
function VideoCards({ videos, practiceIds, reorderDisabled = false, showStorageNotice = true }: { videos: Video[]; practiceIds?: string[]; reorderDisabled?: boolean; showStorageNotice?: boolean }) {
  return (
    <>
    {showStorageNotice && <LibraryNotice />}
    <div className="video-grid">
      {videos.map((v) => (
        <article className="video-card-shell" key={v.id}>
        {practiceIds && <PracticeOrder video={v} ids={practiceIds} disabled={reorderDisabled} />}
        <a
          className="video-card"
          href={`#/video/${encodeURIComponent(v.id)}`}
        >
          <div className="thumbnail">
            <img
              loading="lazy"
              src={`https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`}
              alt=""
              onError={(e) => {
                e.currentTarget.style.visibility = "hidden";
              }}
            />
            <span className="play-circle">
              <Play size={20} fill="currentColor" />
            </span>
          </div>
          <div className="video-copy">
            <span className="eyebrow">{categoryNames[v.category]}</span>
            <h3>{v.title}</h3>
            <p>
              {v.channel && <>{v.channel}<br /></>}
              {v.uploadDate ? `업로드 ${v.uploadDate.replaceAll("-", ".")}` : v.date.replaceAll("-", ".")}{" "}
              {v.startSeconds > 0 && `· ${v.startSeconds}초부터`}
            </p>
            {v.summary && <p className="video-summary">{v.summary}</p>}
            <div className="tags">
              {(v.skillTags ?? []).map(t => <span key={t}>{t}</span>)}
              {videoPositionTags(v).map((t) => (
                <span key={t}>{positionNames[t]}</span>
              ))}
            </div>
          </div>
        </a>
        <VideoSaveActions video={v} />
        </article>
      ))}
    </div>
    </>
  );
}
function Home({
  videos,
  skills,
}: {
  videos: Resource<Video>;
  skills: Resource<Skill>;
}) {
  const club = filterVideos(videos.data, "", "club").slice(0, 6);
  const { library } = useLibrary();
  const practice = availablePracticeVideos(library, videos.data);
  const resumeIndex = Math.max(0, practice.findIndex(video => video.id === library.practiceResumeId));
  const resume = practice[resumeIndex];
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="pill">
            <span />
            선생님들의 9인제 배구 생활
          </span>
          <h1>
            처음이어도 괜찮아.
            <br />
            우리 모두 <span>배구왕!</span>
          </h1>
          {resume ? <p className="home-practice-title">
            <span>내 연습 목록 · {resumeIndex + 1} / {practice.length}</span>
            <strong>{resume.title}</strong>
          </p> : <p>
            아홉 명이 함께 뛰는 즐거움, 하나씩 배우는 자신감.
            <br />
            9인제의 첫 패스부터 경기까지, 함께 배워요.
          </p>}
          <div className="hero-actions">
            {resume
              ? <LinkButton to={`video/${encodeURIComponent(resume.id)}`}>내 연습 이어하기</LinkButton>
              : <LinkButton to="beginner">배구 처음 배우기</LinkButton>}
            <a className="text-link" href="#/videos">
              <CirclePlay size={20} />
              배구 영상 보기
            </a>
          </div>
          {resume && <LibraryNotice />}
          <div className="hero-bottom">
            <span className="avatar-stack">
              <i>배</i>
              <i>구</i>
              <i>왕</i>
            </span>
            <span>
              같이 배우면, 더 즐거우니까.
              <br />
              <b>교사 배구 동호회를 위한 9인제 교실</b>
            </span>
          </div>
        </div>
        <HeroArt />
      </section>
      <div className="values-strip">
        <span>
          <Users size={19} />
          <b>함께 보고</b> 다양한 배구 영상
        </span>
        <span>
          <BookOpen size={19} />
          <b>쉽게 배우고</b> 왕초보도 차근차근
        </span>
        <span>
          <Zap size={19} />
          <b>직접 해보고</b> 코트에서 써먹는 배구
        </span>
      </div>
      <section className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">START YOUR FIRST RALLY</span>
            <h2>어디서부터 시작할까요?</h2>
          </div>
          <span className="muted desktop-only">
            오늘의 작은 배움이 내일의 좋은 플레이로
          </span>
        </div>
        <div className="journey-grid">
          <a href="#/beginner" className="journey-card mint">
            <span className="card-number">01 / THE BASICS</span>
            <BookOpen size={30} />
            <h3>배구, 처음이라면</h3>
            <p>
              9인제 용어와 규칙을
              <br />
              쉽게 알아보는 왕초보 배구 교실
            </p>
            <span className="card-link">
              왕초보 배구 교실 가기
              <ArrowUpRight size={20} />
            </span>
          </a>
          <a href="#/skills" className="journey-card peach">
            <span className="card-number">02 / THE SKILLS</span>
            <Zap size={30} />
            <h3>한 단계 더 잘하고 싶다면</h3>
            <p>
              패스부터 스파이크까지
              <br />
              9인제 경기에 활용하는 기초 기술
            </p>
            <span className="card-link">
              기술 교실 가기
              <ArrowUpRight size={20} />
            </span>
          </a>
          <a href="#/positions" className="journey-card yellow">
            <span className="card-number">03 / YOUR POSITION</span>
            <Flag size={30} />
            <h3>내 자리가 궁금하다면</h3>
            <p>
              우리 팀에서 나의 역할은?
              <br />
              9인제 코트 배치와 역할
            </p>
            <span className="card-link">
              포지션 배우기
              <ArrowUpRight size={20} />
            </span>
          </a>
        </div>
      </section>
      {(!resume || club.length > 0) && <section className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">OUR MATCHES</span>
            <h2>같이 뛰었던, 그 순간</h2>
          </div>
          <a className="text-link" href="#/videos">
            전체 영상
            <ArrowRight size={17} />
          </a>
        </div>
        <DataState resource={videos} label="영상 목록" />
        {videos.status === "ready" &&
          (club.length ? (
            <VideoCards videos={club} />
          ) : (
            <div className="match-placeholder">
              <div className="placeholder-art">
                <Ball />
                <span className="placeholder-tag">첫 경기 등록 대기</span>
              </div>
              <div>
                <span className="eyebrow">OUR STORY STARTS HERE</span>
                <h3>
                  우리 팀의 멋진 순간을
                  <br />
                  이곳에 모아 볼까요?
                </h3>
                <p>
                  아직 등록된 동호회 영상이 없어요.
                  <br />
                  배구 영상을 날짜와 카테고리로 쉽게 찾아보세요.
                </p>
                <a href="#/videos" className="text-link">
                  배구 영상 둘러보기
                  <ArrowRight size={18} />
                </a>
              </div>
            </div>
          ))}
      </section>}
      <section className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ONE SKILL AT A TIME</span>
            <h2>오늘은 이 기술부터</h2>
          </div>
          <a href="#/skills" className="text-link">
            기술 전체 보기
            <ArrowRight size={17} />
          </a>
        </div>
        <DataState resource={skills} label="기술 자료" />
        <div className="quick-skills">
          {skills.data.map((s, i) => (
            <a href={`#/skill/${s.id}`} key={s.id}>
              <span>{String(i + 1).padStart(2, "0")}</span>
              <h3>{s.name}</h3>
              <ArrowUpRight size={18} />
            </a>
          ))}
        </div>
      </section>
      <section className="quiz-banner">
        <div className="quiz-banner-icon">
          <Trophy size={42} />
        </div>
        <div>
          <span className="eyebrow">A LITTLE CHALLENGE</span>
          <h2>배구왕까지, 열 문제!</h2>
          <p>9인제 기본 규칙, 열 문제로 가볍게 확인해 볼까요?</p>
        </div>
        <LinkButton to="quiz" secondary>
          퀴즈 도전하기
        </LinkButton>
      </section>
    </>
  );
}
type VideoFilters = { search: string; category: string; position: string; collection?: "all" | "favorites" | "practice" };
type VideoListRoute = "videos" | "pro" | `videos/position/${string}`;
const roleListPrefix = "videos/position/";

function isVideoListRoute(route: string): route is VideoListRoute {
  return route === "videos" || route === "pro" ||
    (route.startsWith(roleListPrefix) && Object.hasOwn(positionNames, route.slice(roleListPrefix.length)));
}

function initialVideoFilters(route: VideoListRoute): VideoFilters {
  if (route.startsWith(roleListPrefix)) {
    return { search: "", category: "skill", position: route.slice(roleListPrefix.length) };
  }
  return { search: "", category: route === "pro" ? "pro" : "all", position: "all" };
}

function Videos({
  resource,
  filters,
  onFiltersChange,
}: {
  resource: Resource<Video>;
  filters: VideoFilters;
  onFiltersChange: React.Dispatch<React.SetStateAction<VideoFilters>>;
}) {
  const { search, category, position, collection = "all" } = filters;
  const { library } = useLibrary();
  const availableIds = new Set(resource.data.map(video => video.id));
  const favoriteIds = library.favorites.filter(id => availableIds.has(id));
  const practiceIds = library.practice.filter(id => availableIds.has(id));
  const filteredVideos = filterVideos(
    resource.data,
    search,
    category,
    position,
  );
  const list = collection === "practice"
    ? practiceIds.flatMap(id => filteredVideos.find(video => video.id === id) ?? [])
    : collection === "favorites" ? filteredVideos.filter(video => favoriteIds.includes(video.id)) : filteredVideos;
  const filtered = Boolean(
    search || position !== "all" || category !== "all",
  );
  return (
    <div className="video-catalog">
      <div className="catalog-controls">
        <PageTitle
          eyebrow="VOLLEYBALL VIDEOS"
          title="배구 영상"
          description="예능배구부터 기초 영상, 프로팀 경기와 초등 배구까지. 보고 싶은 영상을 찾아보세요."
        />
        <div className="collection-panel">
          <div className="collection-tabs" role="group" aria-label="내 영상 모아보기">
            {([['all', '전체 영상', resource.data.length], ['favorites', '즐겨찾기', favoriteIds.length], ['practice', '내 연습 목록', practiceIds.length]] as const).map(([value, label, count]) =>
              <button key={value} type="button" aria-pressed={collection === value}
                onClick={() => onFiltersChange({ search: "", category: "all", position: "all", collection: value })}>
                {label} <span>{count}</span>
              </button>)}
          </div>
          <LibraryNotice />
        </div>
        <div className="filter-bar">
          <label className="search-field">
            <Search size={19} />
            <input
              aria-label="영상 제목 검색 또는 포지션명 검색"
              placeholder="제목·포지션 검색"
              value={search}
              onChange={(e) => onFiltersChange(current => ({ ...current, search: e.target.value }))}
            />
          </label>
          <label className="select-field">
            <span>포지션 (9인제)</span>
            <select
              aria-label="포지션 (9인제)"
              value={position}
              onChange={(e) => onFiltersChange(current => ({ ...current, position: e.target.value }))}
            >
              <option value="all">모든 포지션</option>
              {Object.entries(positionNames).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="tabs video-category-tabs" aria-label="영상 카테고리">
          {videoCategoryTabs.map(
            ([id, name]) => (
              <button
                key={id}
                className={category === id ? "active" : ""}
                aria-pressed={category === id}
                onClick={() => onFiltersChange(current => ({ ...current, category: id }))}
              >
                {name}
              </button>
            ),
          )}
        </div>
        <details className="catalog-help">
          <summary>영상 저장과 포지션 분류 안내</summary>
          <p>다시 볼 영상은 즐겨찾기에, 연습할 영상은 내 연습 목록에 담아보세요. 이 브라우저에 저장되며, 브라우저 데이터를 지우면 목록도 지워져요.</p>
          <p>9인제 학습 역할로 영상을 찾아요. 태그는 기초 연습을 연결하는 참고 분류이며, 여러 역할이 같은 영상을 활용할 수 있어요. 원본 영상의 경기 방식과 전문 역할은 그대로이며, 태그 없는 영상은 ‘모든 포지션’에서 볼 수 있어요.</p>
        </details>
      </div>
      <div className="catalog-results">
        <div className="result-count">
          총 <b>{list.length}</b>개 영상<span>{collection === "practice" ? "내가 정한 연습 순서" : "최신 날짜순"}</span>
        </div>
        {collection === "practice" && practiceIds.length > 0 && <p className="practice-hint">
          {filtered ? <>검색·필터를 초기화하면 연습 순서를 바꿀 수 있어요. <button type="button" className="text-link" onClick={() => onFiltersChange({ search: "", category: "all", position: "all", collection })}>검색·필터 초기화</button></>
            : "위·아래 버튼으로 순서를 바꾸고, 영상을 눌러 차례대로 연습해 보세요."}
        </p>}
        <DataState resource={resource} label="영상 목록" />
        {resource.status === "ready" &&
          (list.length ? (
            <VideoCards videos={list} practiceIds={collection === "practice" ? practiceIds : undefined} reorderDisabled={filtered} showStorageNotice={false} />
          ) : collection !== "all" && !filtered ? (
            <div className="empty library-empty">
              <h3>{collection === "favorites" ? "즐겨찾는 영상을 모아보세요" : "나만의 연습 순서를 만들어보세요"}</h3>
              <p>{collection === "favorites" ? "영상의 별 버튼을 누르면 이곳에서 다시 볼 수 있어요." : "영상에서 ‘연습 목록에 담기’를 누르면 이곳에 모여요."}</p>
              <button type="button" className="button secondary small" onClick={() => onFiltersChange({ search: "", category: "all", position: "all", collection: "all" })}>전체 영상 찾아보기</button>
            </div>
          ) : (
            <EmptyVideos
              reset={
                filtered
                  ? () => {
                      onFiltersChange({ search: "", category: "all", position: "all", collection });
                    }
                  : undefined
              }
            />
          ))}
      </div>
    </div>
  );
}
function VideoDetail({
  resource,
  skills,
  id,
  listRoute,
}: {
  resource: Resource<Video>;
  skills: Resource<Skill>;
  id: string;
  listRoute: VideoListRoute;
}) {
  const [play, setPlay] = useState(false);
  const v = resource.data.find((v) => v.id === id);
  const { library, openPractice } = useLibrary();
  const practice = availablePracticeVideos(library, resource.data);
  const practiceIndex = practice.findIndex(video => video.id === id);
  const inPractice = practiceIndex >= 0;
  const nextPractice = inPractice ? practice[practiceIndex + 1] : undefined;
  useEffect(() => {
    if (inPractice) openPractice(id);
  }, [id, inPractice, openPractice]);
  if (resource.status !== "ready")
    return <DataState resource={resource} label="영상 목록" />;
  if (!v)
    return (
      <>
        <PageTitle
          eyebrow="VIDEO"
          title="영상을 찾을 수 없어요"
          description="영상이 삭제되었거나 주소가 변경되었을 수 있어요."
        />
        <LinkButton to={listRoute}>영상 목록으로</LinkButton>
      </>
    );
  return (
    <>
      <a className="back" href={`#/${listRoute}`}>
        <ChevronLeft size={16} />
        영상 목록
      </a>
      <PageTitle
        eyebrow={categoryNames[v.category]}
        title={v.title}
        description={v.uploadDate ? `${v.channel ?? ""} · 업로드 ${v.uploadDate}${v.matchDate ? ` · 경기 ${v.matchDate}` : ""}` : `${v.date} · ${videoPositionTags(v).map((t) => positionNames[t]).join(" / ") || "포지션 태그 없음"}`}
      />
      {!!v.positionTags.length && <p className="muted">9인제 학습 역할: {videoPositionTags(v).map((t) => positionNames[t]).join(" / ")}. 원본 영상이 6인제인 경우에도 관련 학습 역할로 연결해 보여줘요.</p>}
      {v.matchInfo && <p>{v.matchInfo}</p>}
      {v.summary && <p className="video-detail-summary">{v.summary}</p>}
      {!!v.skillTags?.length && <div className="tags">{v.skillTags.map(t => <span key={t}>{t}</span>)}</div>}
      <div className="detail-save-actions"><VideoSaveActions video={v} /><LibraryNotice /></div>
      <div className="player">
        {play ? (
          <iframe
            title={v.title}
            src={`https://www.youtube-nocookie.com/embed/${v.youtubeId}?start=${v.startSeconds}`}
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <button className="player-launch" onClick={() => setPlay(true)}>
            <img
              src={`https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`}
              alt=""
            />
            <span>
              <CirclePlay size={56} />
              플레이어 열기{v.startSeconds > 0 && ` · ${v.startSeconds}초 장면`}
            </span>
          </button>
        )}
      </div>
      <div className="player-note">
        <p>재생이 차단되거나 영상이 보이지 않으면 원본에서 확인해 주세요.</p>
        <a
          className="button secondary small"
          href={`https://www.youtube.com/watch?v=${v.youtubeId}&t=${v.startSeconds}s`}
          target="_blank"
          rel="noreferrer"
        >
          유튜브에서 보기
          <ExternalLink size={16} />
        </a>
      </div>
      {practiceIndex >= 0 && (
        <div className="practice-sequence">
          <p>내 연습 목록 · {practiceIndex + 1} / {practice.length}</p>
          {nextPractice && <>
            <strong>{nextPractice.title}</strong>
            <LinkButton to={`video/${encodeURIComponent(nextPractice.id)}`}>다음 연습</LinkButton>
          </>}
        </div>
      )}
      <section aria-labelledby="related-videos-title">
        <h2 id="related-videos-title">함께 볼 영상</h2>
        <DataState resource={skills} label="기술별 추천 자료" />
        {skills.status === "ready" && <VideoCards
          showStorageNotice={false}
          videos={relatedVideos(v, resource.data, skills.data)}
        />}
      </section>
    </>
  );
}
function Beginner({
  terms,
  rules,
  initialRuleId,
  onReturnToQuiz,
}: {
  terms: Resource<Term>;
  rules: Resource<Rule>;
  initialRuleId?: string;
  onReturnToQuiz?: () => void;
}) {
  const [tab, setTab] = useState(initialRuleId ? "rules" : "terms"),
    [search, setSearch] = useState(""),
    [topic, setTopic] = useState("all");
  const linkedRuleHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const heading = linkedRuleHeading.current;
    if (!heading || rules.status !== "ready") return;
    const scrollToRule = () => heading.closest("article")?.scrollIntoView({ block: "start", behavior: "instant" });
    heading.focus({ preventScroll: true });
    scrollToRule();
    // The Korean web font can change card heights on a narrow screen.
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (cancelled || document.activeElement !== heading) return;
      const { top, bottom } = heading.getBoundingClientRect();
      if (top < 0 || bottom > window.innerHeight) scrollToRule();
    });
    return () => { cancelled = true; };
  }, [initialRuleId, rules.status]);
  const list = terms.data
    .filter(
      (t) =>
        `${t.name} ${t.summary}`.includes(search.trim()) &&
        (topic === "all" || t.topic === topic),
    )
    .sort((a, b) => a.name.localeCompare(b.name, "ko"));
  return (
    <>
      <PageTitle
        eyebrow="VOLLEYBALL, MADE SIMPLE"
        title="왕초보 배구 교실"
        description="9인제 기준으로 용어와 기본 규칙을 배워요. 하나씩 알아가면 배구가 더 재미있어져요."
      />
      <div className="learning-path">
        <span>
          <b>01</b>용어 알아보기
        </span>
        <ChevronRight size={16} />
        <span>
          <b>02</b>규칙 익히기
        </span>
        <ChevronRight size={16} />
        <a href="#/quiz">
          <b>03</b>퀴즈로 확인하기
          <ArrowUpRight size={16} />
        </a>
      </div>
      <div className="tabs">
        <button
          className={tab === "terms" ? "active" : ""}
          aria-pressed={tab === "terms"}
          onClick={() => setTab("terms")}
        >
          용어 사전
        </button>
        <button
          className={tab === "rules" ? "active" : ""}
          aria-pressed={tab === "rules"}
          onClick={() => setTab("rules")}
        >
          규칙 배우기
        </button>
        <a href="#/quiz">
          배구 퀴즈
          <ArrowUpRight size={15} />
        </a>
      </div>
      {tab === "terms" ? (
        <>
          <div className="filter-bar">
            <label className="search-field">
              <Search size={18} />
              <input
                aria-label="용어 검색"
                placeholder="리시브, 세터… 궁금한 용어를 찾아보세요"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <label className="select-field">
              주제
              <select value={topic} onChange={(e) => setTopic(e.target.value)}>
                <option value="all">모든 주제</option>
                {["공격", "수비", "경기", "기술", "포지션"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>
          <DataState resource={terms} label="용어 사전" />
          <div className="terms-grid">
            {list.map((t) => {
              const roleTerm = t.topic === "포지션" && Object.hasOwn(positionNames, t.id);
              const lesson = roleTerm ? `positions/${t.id}`
                : t.topic === "포지션" ? "positions" : t.topic === "경기" ? "quiz" : "skills";
              return (
                <a className="term-card" key={t.id} href={`#/${lesson}`}
                  aria-label={`${t.name} ${roleTerm ? "역할 설명 보기" : "관련 학습"}`}>
                  <span className="tag">{t.topic}</span>
                  <h3>{t.name}</h3>
                  <p>{t.summary}</p>
                  <div className="example">
                    <span>쉽게 말하면</span>
                    {t.example}
                  </div>
                  <span className="text-link">
                    {roleTerm ? "코트에서 역할 보기" : "관련 학습"}
                    <ArrowRight size={15} />
                  </span>
                </a>
              );
            })}
          </div>
          {terms.status === "ready" && !list.length && (
            <div className="empty">
              <Search />
              <h3>찾는 용어가 없어요</h3>
              <button
                className="button secondary"
                onClick={() => {
                  setSearch("");
                  setTopic("all");
                }}
              >
                검색 초기화
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="notice">
            <ShieldCheck size={20} />
            <div>
              <b>대한배구협회 9인제 기본 규칙</b>
              <p>
                아래는 협회 9인제 규정의 기본 안내예요. 점수·세트·코트 규격 등은 대회별로 다를 수 있어요. 실제 경기에서는 해당
                대회 규정을 확인하세요.
              </p>
              <a href={officialRules} target="_blank" rel="noreferrer">
                대한배구협회 9인제 경기규칙 확인
                <ExternalLink size={14} />
              </a>
            </div>
          </div>
          <DataState resource={rules} label="규칙 자료" />
          <div className="rules-grid">
            {rules.data.map((r) => (
              <article className="rule-card" id={`rule-${r.id}`} key={r.id}>
                <span className="rule-symbol">{r.symbol}</span>
                <div>
                  <h3
                    ref={r.id === initialRuleId ? linkedRuleHeading : undefined}
                    tabIndex={r.id === initialRuleId ? -1 : undefined}
                  >
                    {r.name}
                  </h3>
                  <p>{r.summary}</p>
                  <div className="example">{r.example}</div>
                  {r.id === initialRuleId && onReturnToQuiz && (
                    <button type="button" className="button small secondary" onClick={onReturnToQuiz}>
                      퀴즈로 돌아가기
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
          <div className="section">
            <LinkButton to="positions">9인제 코트 배치 확인하기</LinkButton>
          </div>
        </>
      )}
    </>
  );
}
function Skills({ resource }: { resource: Resource<Skill> }) {
  return (
    <>
      <PageTitle
        eyebrow="BUILD YOUR SKILLS"
        title="배구 기술 교실"
        description="9인제 배구에 필요한 여섯 가지 기본기. 한 동작씩, 내 속도로 배워 보세요."
      />
      <DataState resource={resource} label="기술 자료" />
      <div className="notice">
        <Flag size={20} />
        <div>
          <b>기본 동작부터 9인제 경기까지</b>
          <p>패스·서브·스파이크·블로킹·디그의 기본 동작을 배우고, 각 기술 페이지에서 9인제 경기에서의 활용과 규칙을 확인해요. 실제 경기는 참가 대회의 경기요강을 따라요.</p>
        </div>
      </div>
      <div className="skills-grid">
        {resource.data.map((s, i) => (
          <a className="skill-card" href={`#/skill/${s.id}`} key={s.id}>
            <div className={`skill-illustration skill-tone-${i % 3}`}>
              <SkillDiagram skillId={s.id} />
            </div>
            <div className="skill-copy">
              <span className="tag">입문</span>
              <h2>{s.name}</h2>
              <p>{s.subtitle}</p>
              <span className="card-link">
                차근차근 배우기
                <ArrowRight size={18} />
              </span>
            </div>
          </a>
        ))}
      </div>
    </>
  );
}
function SkillDetail({
  resource,
  videos,
  id,
}: {
  resource: Resource<Skill>;
  videos: Resource<Video>;
  id: string;
}) {
  const s = resource.data.find((s) => s.id === id);
  if (resource.status !== "ready")
    return <DataState resource={resource} label="기술 자료" />;
  if (!s)
    return (
      <>
        <h1>기술 자료를 찾을 수 없어요</h1>
        <LinkButton to="skills">기술 목록</LinkButton>
      </>
    );
  return (
    <>
      <a className="back" href="#/skills">
        <ChevronLeft size={16} />
        기술 교실
      </a>
      <PageTitle
        eyebrow="STEP BY STEP"
        title={s.name}
        description={s.purpose}
      />
      {s.ninePlayerNotes && (
        <section className="notice nine-player-skill-notes" aria-label="9인제 기술 안내">
          <Flag size={20} />
          <div>
            <h2>9인제에서 기억해요</h2>
            {s.ninePlayerNotes.map((note) => <p key={note}>{note}</p>)}
            <a href={officialRules} target="_blank" rel="noreferrer">대한배구협회 9인제 경기규칙 확인</a>
            <p className="muted">팀의 배치·역할 분담은 전술에 따라 달라져요. 실제 경기에서는 해당 대회의 경기요강을 먼저 확인하세요.</p>
          </div>
        </section>
      )}
      <div className="lesson-layout">
        <SkillDiagram skillId={s.id} withCaption />
        <div className="lesson-instructions">
          <div className="notice">
            <b>준비 자세</b>
            <p>{s.preparation}</p>
          </div>
          <h2>이렇게 움직여요</h2>
          <ol className="steps">
            {s.steps.map((step, i) => (
              <li key={step}>
                <span>{i + 1}</span>
                <div>{step}</div>
              </li>
            ))}
          </ol>
        </div>
        <aside className="lesson-aside">
          <h3>초보자가 자주 하는 실수</h3>
          {s.mistakes.map((m) => (
            <p key={m}>• {m}</p>
          ))}
          <h3>코트 밖에서도 연습해요</h3>
          {s.drills.map((d) => (
            <p key={d}>{d}</p>
          ))}
        </aside>
      </div>
      <section className="section">
        <h2>함께 볼 기술 영상</h2>
        <p className="muted">아래 영상은 기본 동작을 참고하는 자료예요. 6인제 경기나 훈련 영상도 포함될 수 있어요. 자리 로테이션·리베로·공격선 등 경기 규칙은 위의 9인제 안내와 왕초보 배구 교실을 참고하세요.</p>
        <DataState resource={videos} label="참고 영상" />
        {videos.status === "ready" &&
          (videos.data.some((v) => s.videoIds.includes(v.id)) ? (
            <VideoCards
              videos={videos.data.filter((v) => s.videoIds.includes(v.id))}
            />
          ) : (
            <div className="notice">
              확인된 참고 영상은 아직 준비 중이에요. 위의 동작과 연습법부터
              차근차근 익혀 보세요.
            </div>
          ))}
      </section>
    </>
  );
}
const courtPositions = [
  { name: "전위 왼쪽 · 레프트 포워드", location: "네트를 바라볼 때, 네트 가까운 왼쪽이에요.", role: "왼쪽에서 공격하고 상대 공격을 블로킹해요. 가까이 떨어지는 공도 함께 받아요." },
  { name: "전위 중앙 · 센터 포워드", location: "네트를 바라볼 때, 네트 가까운 가운데예요.", role: "가운데에서 공격과 블로킹을 돕고, 네트 앞의 짧은 공에 대비해요." },
  { name: "전위 오른쪽 · 라이트 포워드", location: "네트를 바라볼 때, 네트 가까운 오른쪽이에요.", role: "오른쪽에서 공격하고 상대 공격을 블로킹해요. 가까이 떨어지는 공도 함께 받아요." },
  { name: "중위 왼쪽 · 레프트 하프", location: "네트를 바라볼 때, 코트 중간의 왼쪽이에요.", role: "왼쪽으로 오는 공을 받아 연결해요. 앞쪽 선수 뒤로 떨어지는 공을 도와 받아요." },
  { name: "중위 중앙 · 센터 하프", location: "네트를 바라볼 때, 코트 중간의 가운데예요.", role: "가운데로 오는 공을 받아 공격으로 연결해요. 주변 선수와 공을 받을 범위를 함께 정해요." },
  { name: "중위 오른쪽 · 라이트 하프", location: "네트를 바라볼 때, 코트 중간의 오른쪽이에요.", role: "오른쪽으로 오는 공을 받아 연결해요. 앞쪽 선수 뒤로 떨어지는 공을 도와 받아요." },
  { name: "후위 왼쪽 · 레프트 백", location: "네트를 바라볼 때, 엔드라인 쪽 뒤편의 왼쪽이에요.", role: "왼쪽 깊숙이 오는 서브와 공격을 받아요. 받은 공을 동료가 이어갈 수 있게 보내요." },
  { name: "후위 중앙 · 센터 백", location: "네트를 바라볼 때, 엔드라인 쪽 뒤편의 가운데예요.", role: "가운데 깊숙이 오는 공을 받아요. 동료와 소리로 알려 주며 뒤쪽 빈 공간을 함께 지켜요." },
  { name: "후위 오른쪽 · 라이트 백", location: "네트를 바라볼 때, 엔드라인 쪽 뒤편의 오른쪽이에요.", role: "오른쪽 깊숙이 오는 서브와 공격을 받아요. 받은 공을 동료가 이어갈 수 있게 보내요." },
];
// Learning example, not a required lineup or an official numbering system.
const roleBySpot = ["left", "center", "right", "defense", "setter", "defense", "defense", "defense", "defense"];
function Positions({ resource, videos, initialRole = "" }: {
  resource: Resource<Position>;
  videos: Resource<Video>;
  initialRole?: string;
}) {
  const [server, setServer] = useState(1),
    [spot, setSpot] = useState(() => Math.max(1, roleBySpot.indexOf(initialRole) + 1));
  const roleDetail = useRef<HTMLDivElement>(null);
  const openedLinkedRole = useRef(false);
  const selected = roleBySpot[spot - 1];
  const p = resource.data.find((p) => p.id === selected);
  const practiceVideoCount = videos.status === "ready"
    ? filterVideos(videos.data, "", "skill", selected).length : undefined;
  useEffect(() => {
    if (!p || initialRole !== selected || openedLinkedRole.current || !roleDetail.current) return;
    openedLinkedRole.current = true;
    roleDetail.current.focus({ preventScroll: true });
    roleDetail.current.scrollIntoView({ block: "start" });
  }, [initialRole, selected, p]);
  function selectRole(id: string) {
    if (selected !== id) {
      const index = roleBySpot.indexOf(id);
      if (index >= 0) setSpot(index + 1);
    }
  }
  const coords = [[110, 112], [220, 112], [330, 112],
    [110, 208], [220, 208], [330, 208],
    [110, 304], [220, 304], [330, 304]];
  const areas = ["앞쪽", "가운데", "뒤쪽"];
  const activePosition = courtPositions[spot - 1];
  return (
    <>
      <PageTitle eyebrow="FIND YOUR PLACE" title="코트 위, 나의 역할"
        description="9인제 배구, 아홉 명이 함께 만드는 팀워크. 코트 배치와 역할, 서브 순서를 배워요." />
      <DataState resource={resource} label="포지션 자료" />
      <div className="position-layout">
        <section className="court-panel">
          <div className="section-heading">
            <h2>아홉 명의 배치를 익혀요</h2><span className="tag">9인제</span>
          </div>
          <p>자리 로테이션은 없어요. 팀의 작전에 맞춰 공격과 수비 위치를 정해요.</p>
          <p className="court-instruction">번호를 누르면 위치와 역할을 볼 수 있어요. 왼쪽·오른쪽은 네트를 바라보는 기준이에요.</p>
          <svg className="court nine-court" viewBox="0 0 440 410" role="group"
            aria-label="9인제 배구 코트 배치 예시, 아홉 명의 선수를 선택해 보세요">
            <rect x="50" y="65" width="340" height="305" rx="3" fill="#e5ead7" stroke="#5b8168" strokeWidth="3" />
            <path d="M40 57 H400" stroke="#183f35" strokeWidth="5" />
            <text x="220" y="33" textAnchor="middle">네트 / 상대 코트</text>
            {areas.map((area, i) => <text key={area} x="23" y={112 + i * 96}
              className="court-label" transform={`rotate(-90 23 ${112 + i * 96})`}>{area}</text>)}
            {coords.map(([x, y], i) => (
              <g key={i} role="button" tabIndex={0} aria-label={`선수 ${i + 1}, ${areas[Math.floor(i / 3)]} 배치 예시`}
                aria-pressed={spot === i + 1} aria-controls="court-position-detail" onClick={() => setSpot(i + 1)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSpot(i + 1); } }}
                className="court-spot">
                <rect x={x - 44} y={y - 43} width="88" height="86" fill="transparent" />
                <circle cx={x} cy={y} r="32" fill={spot === i + 1 ? "#194a3a" : "#fffef3"}
                  stroke="#194a3a" strokeWidth="2" />
                <text x={x} y={y + 6} textAnchor="middle" fill={spot === i + 1 ? "white" : "#194a3a"}>{i + 1}</text>
                <text x={x} y={y + 47} textAnchor="middle" className="player-label">선수 {i + 1}</text>
              </g>
            ))}
            <text x="220" y="398" textAnchor="middle" className="court-label">우리 코트 · 엔드라인</text>
          </svg>
          <div id="court-position-detail" className="court-position-detail" aria-live="polite" aria-atomic="true">
            <span className="tag">선수 {spot} · 선택한 위치</span>
            <h3>{activePosition.name}</h3>
            <dl>
              <div><dt>코트에서의 위치</dt><dd>{activePosition.location}</dd></div>
              <div><dt>주요 역할 예시</dt><dd>{activePosition.role}</dd></div>
              {p && <>
                <div><dt>연결된 학습용 역할</dt><dd>{p.name} · 팀 전술에 따라 달라질 수 있어요.</dd></div>
                <div><dt>초보자 팁</dt><dd>{p.tips[0]}</dd></div>
              </>}
            </dl>
            <button type="button" className="button small secondary court-role-jump" onClick={() => {
              const detail = roleDetail.current;
              detail?.focus({ preventScroll: true });
              detail?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
            }}>선수 {spot} 역할 설명 보기</button>
          </div>
          <p className="court-caption">숫자 1~9는 그림의 설명용 번호이며 공식 포지션 번호나 서브 타순이 아니에요. 위치 명칭은 코트 안의 위치를 나타내며, 실제 배치와 역할은 팀 작전에 따라 달라져요.</p>
          <div className="serve-lesson">
            <h3>자리는 그대로, 서브는 타순대로</h3>
            <p>우리 팀이 서브 중 득점하면 같은 선수가 계속 서브해요. 상대 서브 중 득점해 서브권을 얻으면 다음 타순 선수가 서브해요.</p>
            <div className="rotation-controls">
              <button className="button small secondary" onClick={() => setServer(1)} aria-label="서브 순서 처음으로"><RotateCcw size={17} /></button>
              <span aria-live="polite">예시 서브 타순: 선수 {server}</span>
              <button className="button small" onClick={() => setServer((n) => n % 9 + 1)}>다음 서버</button>
            </div>
            <p>버튼은 서브권을 새로 얻은 상황을 보여줘요. 선수 1~9 순서는 학습용이며, 실제 순서는 서비스 순서 용지를 따라요. 서버는 서브할 때 엔드라인 뒤 서비스 지역으로 이동해요.</p>
          </div>
        </section>
        <section className="roles-panel">
          <h2>나는 어떤 역할을 할까요?</h2>
          <div className="role-buttons">
            {resource.data.map((p) => (
              <button
                key={p.id}
                aria-pressed={selected === p.id}
                className={selected === p.id ? "active" : ""}
                aria-controls="role-detail"
                onClick={() => selectRole(p.id)}
              >
                {p.abbreviation}
                <span>{p.name}</span>
              </button>
            ))}
          </div>
          {p && (
            <div id="role-detail" ref={roleDetail} className="role-description" tabIndex={-1} aria-live="polite" aria-atomic="true">
              <p className="selected-role-location">선수 {spot} · {activePosition.name} · 학습용 역할 예시</p>
              <p>{activePosition.location}</p>
              <span className="eyebrow">{p.subtitle}</span>
              <h2>{p.name}</h2>
              <h3>이런 일을 해요</h3>
              <ul>
                {p.responsibilities.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              <h3>처음 시작하는 나에게</h3>
              <ul>
                {p.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              {practiceVideoCount !== 0 && (
                <a className="button small" href={`#/videos/position/${selected}`}>
                  {p.name} 연습 영상 {practiceVideoCount !== undefined && `${practiceVideoCount}편 `}보기
                </a>
              )}
            </div>
          )}
        </section>
      </div>
      <div className="notice">
        <Flag size={20} />
        <div>
          <b>배치는 팀마다 달라요. 역할을 함께 정해 보세요.</b>
          <p>3×3 그림은 아홉 명을 쉽게 이해하기 위한 예시이며 의무 배치가 아니에요. 9인제에는 6인제의 시계 방향 자리 로테이션, 3m 공격선, 리베로 제도를 적용하지 않아요. 수비 담당도 일반 선수로 서브와 공격에 참여할 수 있어요.</p>
          <p>아래 역할은 입문용 분류예요. 세터의 수와 공격·수비 분담은 팀의 전술에 따라 달라질 수 있어요. 실제 경기는 참가 대회의 경기요강을 먼저 확인하세요.</p>
          <a href="https://www.kva.or.kr/user/template.do?fileNm=vlb2_1" target="_blank" rel="noopener noreferrer">대한배구협회 경기규칙 · 9인제 배구 확인하기</a>
          <p><a href="https://k9vf.or.kr/pages/volleyball/rules.html" target="_blank" rel="noopener noreferrer">한국9인제배구연맹 · 9인제 규칙과 배치 설명 참고</a></p>
          <p>참고 자료의 적용 범위를 구분해요. 연맹 페이지의 전위·중위·후위 설명을 학습에 참고했으며, 가운데의 세터 배치나 오른쪽 후위의 서브를 모든 팀의 의무로 해석하지 않아요. 연맹 페이지는 25점제, 협회가 제공하는 9인제 규칙은 21점제로 안내해요. 이 앱의 기본 규칙은 협회 자료를 기준으로 유지하며 실제 대회의 경기요강을 먼저 확인하세요.</p>
        </div>
      </div>
    </>
  );
}
type QuizAttempt = {
  reviewIds: string[] | null;
  answers: number[];
  choice: number | null;
  submitted: boolean;
};

const emptyQuizAttempt: QuizAttempt = { reviewIds: null, answers: [], choice: null, submitted: false };

function QuizRuleLink({ question, id }: { question: Quiz; id: string }) {
  if (!question.ruleId) return null;
  return <a id={id} className="quiz-rule-link" href={`#/beginner/rule/${encodeURIComponent(question.ruleId)}`}>
    관련 9인제 규칙 보기
    <ArrowRight size={16} aria-hidden="true" />
  </a>;
}

function QuizPage({ resource, attempt, setAttempt }: {
  resource: Resource<Quiz>;
  attempt: QuizAttempt;
  setAttempt: React.Dispatch<React.SetStateAction<QuizAttempt>>;
}) {
  const quizHeading = useRef<HTMLHeadingElement>(null);
  const movedThroughQuiz = useRef(false);
  const { answers, choice, submitted, reviewIds } = attempt;
  const [storage, setStorage] = useState("");
  const [previous, setPrevious] = useState("");
  useEffect(() => {
    try {
      const value = localStorage.getItem("volleyball-quiz-result");
      if (value) {
        const r = JSON.parse(value);
        if (r.ruleSet === "nine-player-v1" && typeof r.score === "number" && typeof r.total === "number")
          setPrevious(`지난 기록 ${r.score} / ${r.total}점`);
      }
    } catch {
      setStorage(
        "이 브라우저에서는 기록을 저장할 수 없어요. 퀴즈는 계속 풀 수 있습니다.",
      );
    }
  }, []);
  const questions = reviewIds
    ? resource.data.filter(question => reviewIds.includes(question.id))
    : resource.data;
  const q = questions[answers.length];
  const finished = questions.length > 0 && answers.length === questions.length;
  const incorrect = finished ? questions.filter((question, index) => answers[index] !== question.correctIndex) : [];
  useEffect(() => {
    if (!movedThroughQuiz.current) return;
    quizHeading.current?.focus({ preventScroll: true });
    quizHeading.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [answers.length, finished]);
  function next() {
    if (!submitted || choice === null || finished) return;
    movedThroughQuiz.current = true;
    const updated = [...answers, choice];
    setAttempt({ ...attempt, answers: updated, choice: null, submitted: false });
    if (!reviewIds && updated.length === questions.length) {
      const score = quizScore(questions, updated);
      try {
        localStorage.setItem(
          "volleyball-quiz-result",
          JSON.stringify({
            ruleSet: "nine-player-v1",
            score,
            total: questions.length,
            completedAt: new Date().toISOString(),
          }),
        );
        setPrevious(`지난 기록 ${score} / ${questions.length}점`);
      } catch {
        setStorage(
          "기록을 저장하지 못했지만 결과는 아래에서 확인할 수 있어요.",
        );
      }
    }
  }
  function restart(ids: string[] | null = null) {
    movedThroughQuiz.current = true;
    setAttempt({ ...emptyQuizAttempt, reviewIds: ids });
  }
  return (
    <>
      <PageTitle
        eyebrow="CHALLENGE YOURSELF"
        title="배구왕까지, 열 문제!"
        description="9인제 배구 퀴즈예요. 틀려도 괜찮아요. 정답과 해설로 규칙을 익혀 보세요."
      />
      <DataState resource={resource} label="퀴즈 자료" />
      {storage && (
        <div role="status" className="notice">
          {storage}
        </div>
      )}
      {resource.status === "ready" &&
        (!questions.length ? (
          <div className="empty">퀴즈가 아직 준비되지 않았어요.</div>
        ) : finished ? (
          <section className="quiz-result">
            <Trophy size={55} />
            <h2 ref={quizHeading} tabIndex={-1}>{reviewIds ? "오답 복습을 마쳤어요!" : "첫 랠리, 멋지게 완료!"}</h2>
            <p className="score">
              {quizScore(questions, answers)}
              <span> / {questions.length}</span>
            </p>
            <p>{reviewIds ? previous || "틀렸던 문제를 다시 풀었어요." : "완료 기록은 이 브라우저에만 저장돼요."}</p>
            <div className="quiz-result-actions">
              {incorrect.length > 0 && (
                <button type="button" className="button"
                  onClick={() => restart(incorrect.map(question => question.id))}>
                  틀린 문제만 다시 풀기
                  <RotateCcw size={18} aria-hidden="true" />
                </button>
              )}
              <button type="button" className={`button${incorrect.length ? " secondary" : ""}`}
                onClick={() => restart()}>
                다시 풀기
                <RotateCcw size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="result-review">
              {questions.map((q, i) => (
                <div key={q.id}>
                  <span
                    className={
                      answers[i] === q.correctIndex ? "correct" : "incorrect"
                    }
                  >
                    {answers[i] === q.correctIndex ? "정답" : "다시 알아보기"}
                  </span>
                  <h3>
                    {i + 1}. {q.question}
                  </h3>
                  <p>정답: {q.choices[q.correctIndex]}</p>
                  <p>{q.explanation}</p>
                  {answers[i] !== q.correctIndex && <QuizRuleLink question={q} id={`quiz-result-rule-${q.id}`} />}
                </div>
              ))}
            </div>
          </section>
        ) : (
          q && (
            <section className="quiz-card">
              <div className="quiz-progress">
                <span>
                  {reviewIds ? "오답 복습" : `QUESTION ${String(answers.length + 1).padStart(2, "0")}`}
                </span>
                <span>
                  {answers.length + 1} / {questions.length}
                </span>
              </div>
              <progress
                value={answers.length}
                max={questions.length}
                aria-label="퀴즈 진행률"
              />
              <h2 ref={quizHeading} tabIndex={-1}>{q.question}</h2>
              <div className="quiz-choices">
                {q.choices.map((c, i) => (
                  <button
                    key={c}
                    disabled={submitted}
                    className={`${choice === i ? "selected" : ""} ${submitted && i === q.correctIndex ? "right-answer" : ""}`}
                    aria-pressed={choice === i}
                    onClick={() => setAttempt({ ...attempt, choice: i })}
                  >
                    <span>{i + 1}</span>
                    {c}
                    {submitted && i === q.correctIndex && <Check size={20} />}
                  </button>
                ))}
              </div>
              {submitted ? (
                <>
                  <div className={`answer-explanation ${choice === q.correctIndex ? "correct" : "incorrect"}`}>
                    <div role="status">
                      <b>
                        {choice === q.correctIndex ? "정답이에요!" : "다음에는 기억할 수 있어요."}
                      </b>
                      <p>{q.explanation}</p>
                    </div>
                    {choice !== q.correctIndex && <QuizRuleLink question={q} id="quiz-explanation-rule" />}
                  </div>
                  <button className="button" onClick={next}>
                    {answers.length === questions.length - 1
                      ? "결과 보기"
                      : "다음 문제"}
                    <ArrowRight size={18} />
                  </button>
                </>
              ) : (
                <button
                  className="button"
                  disabled={choice === null}
                  onClick={() => setAttempt({ ...attempt, submitted: true })}
                >
                  정답 확인
                  <Check size={18} />
                </button>
              )}
              <p className="muted">
                {previous || "완료 기록은 이 브라우저에만 저장됩니다."}
              </p>
            </section>
          )
        ))}
    </>
  );
}
function Editor({ videos }: { videos: Resource<Video> }) {
  const [url, setUrl] = useState(""),
    [title, setTitle] = useState(""),
    [date, setDate] = useState(""),
    [category, setCategory] = useState<Video["category"]>("club"),
    [tags, setTags] = useState<string[]>([]),
    [start, setStart] = useState("0"),
    [output, setOutput] = useState(""),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [message, setMessage] = useState("");
  function generate(e: React.FormEvent) {
    e.preventDefault();
    const problems: Record<string, string> = {};
    const id = parseYoutubeUrl(url);
    if (!id)
      problems.url =
        "youtube.com/watch, youtu.be, Shorts의 올바른 영상 링크를 입력하세요.";
    if (!title.trim()) problems.title = "영상 제목을 입력하세요.";
    if (!validDate(date))
      problems.date = "실제 날짜를 YYYY-MM-DD 형식으로 입력하세요.";
    if (!/^\d+$/.test(start) || !Number.isSafeInteger(Number(start)))
      problems.start = "장면 시작은 0 이상의 정수 초로 입력하세요.";
    setErrors(problems);
    setMessage("");
    if (Object.keys(problems).length) {
      setOutput("");
      return;
    }
    const item: Video = {
      id: `vol-${crypto.randomUUID().slice(0, 8)}`,
      youtubeId: id!,
      title: title.trim(),
      date,
      category,
      positionTags: tags,
      startSeconds: Number(start),
    };
    setOutput(JSON.stringify(item, null, 2));
  }
  function download() {
    const data = JSON.parse(output) as Video;
    const blob = new Blob([JSON.stringify([data], null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "video-entry.json";
    link.click();
    URL.revokeObjectURL(link.href);
    setMessage(
      "영상 1개를 담은 배열 파일을 내려받았습니다. 기존 videos.json에 병합해 주세요.",
    );
  }
  return (
    <>
      <PageTitle
        eyebrow="LOCAL CONTENT TOOL"
        title="관리자 JSON 보조 도구"
        description="영상 정보를 입력하고, 정적 데이터 파일에 추가할 항목을 만드세요."
      />
      <div className="notice">
        <ShieldCheck size={22} />
        <div>
          <b>인증 기능이 없는 로컬 편집 도구입니다.</b>
          <p>
            입력은 서버에 전송되지 않으며 공개 목록도 바뀌지 않습니다. 생성한
            항목을 관리자가 public/data/videos.json에 병합하고 저장소에
            반영·배포해야 공유됩니다. 다운로드 파일로 기존 목록을 덮어쓰지
            마세요.
          </p>
        </div>
      </div>
      <div className="editor-layout">
        <form onSubmit={generate} noValidate className="editor-form">
          <label>
            유튜브 링크
            <input
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setOutput("");
              }}
              placeholder="https://www.youtube.com/watch?v=…"
              aria-invalid={!!errors.url}
              aria-describedby="url-error"
            />
            {errors.url && (
              <span id="url-error" className="field-error">
                {errors.url}
              </span>
            )}
          </label>
          <label>
            영상 제목
            <input
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setOutput("");
              }}
              aria-invalid={!!errors.title}
            />
            {errors.title && (
              <span className="field-error">{errors.title}</span>
            )}
          </label>
          <label>
            경기 날짜
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setOutput("");
              }}
              aria-invalid={!!errors.date}
            />
            {errors.date && <span className="field-error">{errors.date}</span>}
          </label>
          <label>
            카테고리
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as Video["category"]);
                setOutput("");
              }}
            >
              {Object.entries(categoryNames).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend>9인제 학습 역할 태그 · 여러 개 선택 가능</legend>
            {Object.entries(positionNames).map(([id, name]) => (
              <label className="checkbox-label" key={id}>
                <input
                  type="checkbox"
                  checked={tags.includes(id)}
                  onChange={() => {
                    setTags((t) =>
                      t.includes(id) ? t.filter((v) => v !== id) : [...t, id],
                    );
                    setOutput("");
                  }}
                />
                {name}
              </label>
            ))}
          </fieldset>
          <label>
            장면 시작 시간 (초)
            <input
              type="number"
              min="0"
              step="1"
              value={start}
              onChange={(e) => {
                setStart(e.target.value);
                setOutput("");
              }}
              aria-invalid={!!errors.start}
            />
            {errors.start && (
              <span className="field-error">{errors.start}</span>
            )}
          </label>
          <button className="button" type="submit">
            JSON 생성
            <ArrowRight size={18} />
          </button>
        </form>
        <section className="json-panel">
          <h2>생성된 영상 항목</h2>
          <p className="muted">
            공유 동의, 공개 범위, 임베드 재생 가능 여부는 실제 영상에서 확인해
            주세요.
          </p>
          <pre tabIndex={0}>
            {output || "입력을 완료하면 JSON이 여기에 표시됩니다."}
          </pre>
          <div className="editor-actions">
            <button
              className="button small secondary"
              disabled={!output}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(output);
                  setMessage("JSON 항목을 복사했습니다.");
                } catch {
                  setMessage(
                    "복사 권한이 없습니다. 아래 JSON을 직접 선택하거나 파일을 내려받으세요.",
                  );
                }
              }}
            >
              <Clipboard size={16} />
              복사
            </button>
            <button
              className="button small"
              disabled={!output}
              onClick={download}
            >
              <Download size={16} />
              JSON 다운로드
            </button>
          </div>
          <p role="status">{message}</p>
          <p className="muted">
            현재 공개 데이터:{" "}
            {videos.status === "ready"
              ? `${videos.data.length}개`
              : "확인 불가"}
          </p>
        </section>
      </div>
    </>
  );
}
type VideoListOrigin = {
  route: VideoListRoute;
  filters: VideoFilters;
  cardHash: string;
  index: number;
  offset: number;
};

function restoreVideoCard(container: HTMLElement, origin: VideoListOrigin) {
  const cards = Array.from(container.querySelectorAll<HTMLAnchorElement>("a.video-card"));
  // Removing a favorite in its detail view can leave only its neighbors in the list.
  const card = cards.find(item => item.hash === origin.cardHash) ?? cards[Math.min(origin.index, cards.length - 1)];
  if (!card) {
    window.scrollTo(0, 0);
    const collection = container.querySelector<HTMLButtonElement>('.collection-tabs [aria-pressed="true"]');
    (collection ?? container).focus({ preventScroll: true });
    return;
  }
  const rect = card.getBoundingClientRect();
  const offset = Math.max(44 - rect.height, Math.min(origin.offset, window.innerHeight - 44));
  card.focus({ preventScroll: true });
  window.scrollBy(0, rect.top - offset);
}

export default function App() {
  const [route, setRoute] = useState(location.hash.slice(2) || "home"),
    [menu, setMenu] = useState(false);
  // Keep list controls while visiting a detail or another lesson in this tab.
  const [listFilters, setListFilters] = useState<Partial<Record<VideoListRoute, VideoFilters>>>({});
  const listOrigin = useRef<VideoListOrigin | null>(
    route.startsWith("video/") ? history.state?.videoListOrigin ?? null : null,
  );
  const returnToCard = useRef<VideoListOrigin | null>(null);
  const focusAfterNavigation = useRef(false);
  const [quizAttempt, setQuizAttempt] = useState<QuizAttempt>(emptyQuizAttempt);
  const [ruleOpenedFromQuiz, setRuleOpenedFromQuiz] = useState(false);
  const quizRuleLink = useRef<string | null>(null);
  const returnToQuizLink = useRef<string | null>(null);
  const [videoListRoute, setVideoListRoute] = useState<VideoListRoute>(listOrigin.current?.route ?? "videos");
  const main = useRef<HTMLElement>(null);
  const videos = useData<Video>("videos", validateVideos),
    terms = useData<Term>("terms"),
    skills = useData<Skill>("skills"),
    positions = useData<Position>("positions"),
    quizzes = useData<Quiz>("quizzes"),
    rules = useData<Rule>("rules");
  function rememberNavigationSource(event: React.MouseEvent<HTMLElement>) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element)) return;
    if (route === "quiz") {
      quizRuleLink.current = event.target.closest<HTMLAnchorElement>("a.quiz-rule-link")?.id ?? null;
      return;
    }
    if (!isVideoListRoute(route)) return;
    const card = event.target.closest<HTMLAnchorElement>("a.video-card");
    if (!card) return;
    listOrigin.current = {
      route, filters: listFilters[route] ?? initialVideoFilters(route), cardHash: card.hash,
      index: Array.from(event.currentTarget.querySelectorAll("a.video-card")).indexOf(card),
      offset: card.getBoundingClientRect().top,
    };
  }
  useEffect(() => {
    const previousRestoration = history.scrollRestoration;
    history.scrollRestoration = "manual";
    const update = (event: HashChangeEvent) => {
      const nextRoute = location.hash.slice(2) || "home";
      const previousRoute = new URL(event.oldURL).hash.slice(2);
      const fromDetail = previousRoute.startsWith("video/");
      const fromQuizRule = previousRoute.startsWith("beginner/rule/") && quizRuleLink.current !== null;
      const openingQuizRule = previousRoute === "quiz" && quizRuleLink.current !== null && nextRoute.startsWith("beginner/rule/");
      setRuleOpenedFromQuiz(openingQuizRule);
      returnToQuizLink.current = fromQuizRule && nextRoute === "quiz" ? quizRuleLink.current : null;
      if (!openingQuizRule && nextRoute !== "quiz") {
        quizRuleLink.current = null;
        setQuizAttempt(emptyQuizAttempt);
      }
      const origin = listOrigin.current;
      returnToCard.current = null;
      if (nextRoute.startsWith("video/")) {
        // Each detail history entry keeps its original list, including through related videos.
        listOrigin.current = history.state?.videoListOrigin ??
          (fromDetail || origin?.cardHash === location.hash ? origin : null);
        if (listOrigin.current) {
          history.replaceState({ ...history.state, videoListOrigin: listOrigin.current }, "");
        }
        setVideoListRoute(listOrigin.current?.route ?? "videos");
      } else {
        if (fromDetail && origin && nextRoute === origin.route) {
          returnToCard.current = origin;
          setListFilters(previous => ({ ...previous, [origin.route]: origin.filters }));
        } else if (nextRoute.startsWith(roleListPrefix) && isVideoListRoute(nextRoute)) {
          // A fresh role lesson opens its own videos, even after an earlier filtered visit.
          setListFilters(previous => ({ ...previous, [nextRoute]: initialVideoFilters(nextRoute) }));
        }
        listOrigin.current = null;
      }
      focusAfterNavigation.current = true;
      setRoute(nextRoute);
      setMenu(false);
    };
    window.addEventListener("hashchange", update);
    return () => {
      window.removeEventListener("hashchange", update);
      history.scrollRestoration = previousRestoration;
    };
  }, []);
  useLayoutEffect(() => {
    if (!focusAfterNavigation.current || !main.current) return;
    const origin = returnToCard.current;
    if (origin && videos.status === "loading") return;
    focusAfterNavigation.current = false;
    returnToCard.current = null;
    if (origin && videos.status === "ready") {
      restoreVideoCard(main.current, origin);
    } else {
      const link = returnToQuizLink.current && document.getElementById(returnToQuizLink.current);
      returnToQuizLink.current = null;
      if (link) {
        link.focus({ preventScroll: true });
        link.scrollIntoView({ block: "center" });
      } else {
        window.scrollTo(0, 0);
        main.current.focus({ preventScroll: true });
      }
    }
  }, [route, videos.status]);
  const [page, rawId, rawRuleId] = route.split("/");
  const activeMenu = page === "pro" || page === "video" ? "videos" : page === "skill" ? "skills" : page;
  let id = "";
  try {
    id = decodeURIComponent(rawId || "");
  } catch {
    /* Invalid URL becomes a not-found view. */
  }
  useEffect(() => {
    document.title = `${nav.find((n) => n[0] === (page === "pro" ? "videos" : page))?.[1] || "배구 배우기"} | 우리 모두 배구왕`;
  }, [page]);
  let content: React.ReactNode;
  switch (page) {
    case "home":
      content = <Home videos={videos} skills={skills} />;
      break;
    case "videos":
    case "pro": {
      const list = isVideoListRoute(route) ? route : page;
      content = <Videos resource={videos} filters={listFilters[list] ?? initialVideoFilters(list)}
        onFiltersChange={update => setListFilters(previous => ({
          ...previous,
          [list]: typeof update === "function" ? update(previous[list] ?? initialVideoFilters(list)) : update,
        }))} />;
      break;
    }
    case "video":
      content = <VideoDetail key={id} resource={videos} skills={skills} id={id} listRoute={videoListRoute} />;
      break;
    case "beginner":
      content = <Beginner terms={terms} rules={rules} initialRuleId={id === "rule" ? rawRuleId : undefined}
        onReturnToQuiz={ruleOpenedFromQuiz ? () => history.back() : undefined} />;
      break;
    case "skills":
      content = <Skills resource={skills} />;
      break;
    case "skill":
      content = <SkillDetail resource={skills} videos={videos} id={id} />;
      break;
    case "positions":
      content = <Positions resource={positions} initialRole={id} videos={videos} />;
      break;
    case "quiz":
      content = <QuizPage resource={quizzes} attempt={quizAttempt} setAttempt={setQuizAttempt} />;
      break;
    case "editor":
      content = <Editor videos={videos} />;
      break;
    default:
      content = (
        <>
          <PageTitle
            eyebrow="404"
            title="이 페이지는 코트 밖이에요"
            description="주소를 확인하거나 홈에서 다시 시작해 주세요."
          />
          <LinkButton to="home">홈으로 가기</LinkButton>
        </>
      );
  }
  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
        }}
      >
        본문으로 바로가기
      </a>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#/home" aria-label="우리 모두 배구왕 홈">
            <span className="brand-mark">
              <Ball />
            </span>
            <span>
              우리 모두 <b>배구왕</b>
              <small>VOLLEYBALL FOR EVERYONE</small>
            </span>
          </a>
          <nav
            id="main-nav"
            className={menu ? "open" : ""}
            aria-label="주요 메뉴"
          >
            {nav.map(([path, label]) => (
              <a
                key={path}
                href={`#/${path}`}
                onClick={() => setMenu(false)}
                className={activeMenu === path ? "active" : ""}
                aria-current={activeMenu === path ? (page === "video" || page === "skill" ? "location" : "page") : undefined}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <button type="button" className="app-chip install" data-ys-install="">
              📲 <span className="chip-wide">앱 </span>설치
            </button>
            <button type="button" className="app-chip" data-qr="" aria-label="QR 코드로 접속">
              📱 QR
            </button>
            <button
              className="menu-toggle"
              aria-expanded={menu}
              aria-controls="main-nav"
              aria-label={menu ? "메뉴 닫기" : "메뉴 열기"}
              onClick={() => setMenu((m) => !m)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main
        id="main"
        onClickCapture={rememberNavigationSource}
        tabIndex={-1}
        ref={main}
        className="container"
        key={route}
      >
        {content}
      </main>
      <footer className="site-footer">
        <ShareInstall />
        <div className="footer-inner">
          <div>
            <a className="brand" href="#/home">
              <span className="brand-mark">
                <Ball />
              </span>
              <span>
                우리 모두 <b>배구왕</b>
              </span>
            </a>
            <p>함께 배우고, 함께 뛰어요. 우리의 즐거운 배구 생활.</p>
          </div>
          <div className="footer-links">
            <a href={officialRules} target="_blank" rel="noreferrer">
              공식 규정
              <ExternalLink size={13} />
            </a>
            <a href="#/editor">관리자 JSON 도구</a>
            <span>교사 배구 동호회 · MVP</span>
          </div>
        </div>
        <div className="copyright">
          <p>
            © 2026 엽쌤. All rights reserved. ·{" "}
            <a className="hub-link" href="https://gmlduqzhd123-lab.github.io/YScode/">엽쌤의 다른 앱 보기 →</a>
          </p>
          <p>유튜브 영상 등 외부 콘텐츠의 저작권은 각 원저작자에게 있습니다.</p>
        </div>
      </footer>
    </>
  );
}
