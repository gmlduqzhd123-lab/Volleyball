export type Video = {
  id: string;
  youtubeId: string;
  title: string;
  date: string;
  category: "club" | "skill" | "pro" | "entertainment" | "elementary";
  positionTags: string[];
  startSeconds: number;
  uploadDate?: string;
  matchDate?: string;
  channel?: string;
  summary?: string;
  sourceUrl?: string;
  skillTags?: string[];
  matchInfo?: string;
};
export type Term = {
  id: string;
  name: string;
  topic: string;
  summary: string;
  example: string;
  videoIds: string[];
};
export type Skill = {
  id: string;
  name: string;
  subtitle: string;
  purpose: string;
  preparation: string;
  steps: string[];
  mistakes: string[];
  drills: string[];
  videoIds: string[];
  ninePlayerNotes?: string[];
};
export type Position = {
  id: string;
  name: string;
  abbreviation: string;
  subtitle: string;
  responsibilities: string[];
  tips: string[];
};
export type Quiz = {
  id: string;
  question: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  ruleId?: string;
};
export type Rule = {
  id: string;
  name: string;
  summary: string;
  example: string;
  symbol: string;
};
export const positionNames: Record<string, string> = {
  setter: "세터",
  left: "레프트",
  right: "라이트",
  center: "센터",
  defense: "수비 담당",
};
// Preserve original video metadata; group legacy six-player tags by learning role.
const legacyPositionAliases: Record<string, string> = {
  outside: "left",
  opposite: "right",
  middle: "center",
  libero: "defense",
};
export function videoPositionTags(video: Video): string[] {
  return [...new Set(video.positionTags.map((tag) => legacyPositionAliases[tag] ?? tag))];
}
export const categoryNames = {
  club: "우리 동호회",
  skill: "기초 영상",
  pro: "프로팀 경기",
  entertainment: "예능배구",
  elementary: "초등 배구",
};
// Retain the club data category; its videos remain discoverable through All.
export const videoCategoryTabs = [
  ["all", "전체"],
  ["entertainment", "예능배구"],
  ["skill", "기초 영상"],
  ["pro", "프로팀 경기"],
  ["elementary", "초등 배구"],
] as const;
export function parseYoutubeUrl(input: string): string | null {
  try {
    const url = new URL(input.trim());
    if (
      !["https:", "http:"].includes(url.protocol) ||
      url.username ||
      url.password
    )
      return null;
    const host = url.hostname.toLowerCase();
    let id: string | null = null;
    if (host === "youtu.be") id = url.pathname.split("/")[1];
    else if (
      ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(host)
    ) {
      if (url.pathname === "/watch") id = url.searchParams.get("v");
      else if (/^\/(shorts|embed|live)\//.test(url.pathname))
        id = url.pathname.split("/")[2];
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
export function validDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
export function validateVideos(data: unknown): Video[] {
  if (!Array.isArray(data))
    throw new Error("영상 목록 형식이 올바르지 않습니다.");
  const ids = new Set<string>();
  return data.map((v: unknown) => {
    const row = v as Video;
    if (
      !row ||
      typeof row.id !== "string" ||
      !row.id.trim() ||
      ids.has(row.id) ||
      typeof row.title !== "string" ||
      !row.title.trim() ||
      !/^[\w-]{11}$/.test(row.youtubeId) ||
      !validDate(row.date) ||
      !Object.keys(categoryNames).includes(row.category) ||
      !Array.isArray(row.positionTags) ||
      row.positionTags.some((t) => !Object.hasOwn(positionNames, t) && !Object.hasOwn(legacyPositionAliases, t)) ||
      !Number.isInteger(row.startSeconds) ||
      row.startSeconds < 0
      || (row.uploadDate !== undefined && !validDate(row.uploadDate))
      || (row.matchDate !== undefined && !validDate(row.matchDate))
      || [row.channel, row.summary, row.sourceUrl, row.matchInfo].some(value => value !== undefined && typeof value !== "string")
      || (row.sourceUrl !== undefined && parseYoutubeUrl(row.sourceUrl) !== row.youtubeId)
      || (row.skillTags !== undefined && (!Array.isArray(row.skillTags) || row.skillTags.some(tag => typeof tag !== "string")))
    )
      throw new Error("영상 항목을 확인해 주세요.");
    ids.add(row.id);
    return row;
  });
}
export function filterVideos(
  videos: Video[],
  search = "",
  category = "all",
  position = "all",
) {
  const query = search.trim().toLowerCase();
  const compactQuery = query.replace(/\s+/g, "");
  const searchedRole = Object.entries(positionNames).find(
    ([, name]) => name.replace(/\s+/g, "") === compactQuery,
  )?.[0];
  const selectedRole = legacyPositionAliases[position] ?? position;
  return videos
    .filter((v) => {
      if (category !== "all" && v.category !== category) return false;
      if (selectedRole !== "all" || searchedRole) {
        const roles = videoPositionTags(v);
        if (selectedRole !== "all" && !roles.includes(selectedRole)) return false;
        if (searchedRole) return roles.includes(searchedRole);
      }
      return `${v.title} ${v.channel ?? ""} ${v.summary ?? ""} ${(v.skillTags ?? []).join(" ")}`
        .toLowerCase().includes(query);
    })
    .sort((a, b) => (b.uploadDate ?? b.date).localeCompare(a.uploadDate ?? a.date) || a.id.localeCompare(b.id));
}

function matchesSkill(video: Video, skill: Skill): boolean {
  if (skill.videoIds.includes(video.id)) return true;
  const normalize = (tag: string) => tag.replace(/\s+/g, "").toLowerCase();
  const name = normalize(skill.name);
  return video.skillTags?.some(tag => {
    const key = normalize(tag);
    return key === name || key === skill.id;
  }) ?? false;
}

export function relatedVideos(current: Video, catalog: Video[], skills: Skill[]): Video[] {
  const lessons = skills.filter(skill => matchesSkill(current, skill));
  const roles = videoPositionTags(current);
  const sameSkill: Video[] = [];
  const sameRole: Video[] = [];
  const sameCategory: Video[] = [];
  // The catalog's normal newest-first order is retained within each group.
  for (const candidate of filterVideos(catalog)) {
    if (candidate.id === current.id) continue;
    if (lessons.some(skill => matchesSkill(candidate, skill))) sameSkill.push(candidate);
    else if (videoPositionTags(candidate).some(role => roles.includes(role))) sameRole.push(candidate);
    else if (candidate.category === current.category) sameCategory.push(candidate);
  }
  const seen = new Set([current.youtubeId]);
  const result: Video[] = [];
  for (const video of [...sameSkill, ...sameRole, ...sameCategory]) {
    if (seen.has(video.youtubeId)) continue;
    seen.add(video.youtubeId);
    result.push(video);
    if (result.length === 3) break;
  }
  return result;
}

// Fixed court positions 1..6; moving clockwise sends 2 → 1 → 6 → 5 → 4 → 3 → 2.
export function rotatedPlayers(turn: number): number[] {
  return Array.from({ length: 6 }, (_, i) => ((i + turn) % 6) + 1);
}
export function quizScore(questions: Quiz[], answers: number[]): number {
  return questions.reduce(
    (total, q, i) => total + Number(q.correctIndex === answers[i]),
    0,
  );
}
export function validateLearning(name: string, input: unknown): unknown[] {
  const strings = (value: unknown) =>
    Array.isArray(value) && value.every((item) => typeof item === "string");
  if (!Array.isArray(input)) throw Error("학습 데이터 형식 오류");
  const ids = new Set<string>();
  for (const row of input) {
    if (!row || typeof row.id !== "string" || !row.id || ids.has(row.id))
      throw Error("학습 항목 오류");
    ids.add(row.id);
    if (name === "skills" && row.ninePlayerNotes !== undefined && !strings(row.ninePlayerNotes))
      throw Error("9인제 기술 안내 오류");
    if (name === "quizzes") {
      if (
        typeof row.question !== "string" ||
        !strings(row.choices) ||
        row.choices.length !== 4 ||
        !Number.isInteger(row.correctIndex) ||
        row.correctIndex < 0 ||
        row.correctIndex > 3 ||
        typeof row.explanation !== "string" ||
        (row.ruleId !== undefined &&
          (typeof row.ruleId !== "string" || !/^[a-z0-9-]+$/.test(row.ruleId)))
      )
        throw Error("퀴즈 항목 오류");
    } else {
      if (typeof row.name !== "string") throw Error("이름 오류");
      const fields: Record<string, string[]> = {
        terms: ["topic", "summary", "example"],
        skills: ["subtitle", "purpose", "preparation"],
        positions: ["abbreviation", "subtitle"],
        rules: ["summary", "example", "symbol"],
      };
      const lists: Record<string, string[]> = {
        terms: ["videoIds"],
        skills: ["steps", "mistakes", "drills", "videoIds"],
        positions: ["responsibilities", "tips"],
        rules: [],
      };
      if (
        !fields[name] ||
        fields[name].some((key) => typeof row[key] !== "string") ||
        lists[name].some((key) => !strings(row[key]))
      )
        throw Error("학습 내용 오류");
    }
  }
  return input;
}
