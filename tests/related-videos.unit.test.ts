import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { filterVideos, relatedVideos, validateVideos, type Skill, type Video } from "../src/lib";

const catalog = validateVideos(JSON.parse(readFileSync("public/data/videos.json", "utf8")));
const skills: Skill[] = JSON.parse(readFileSync("public/data/skills.json", "utf8"));

it("shows the three newest other videos from the same skill for every current lesson video", () => {
  for (const skill of skills) {
    const lesson = filterVideos(catalog).filter(video => skill.videoIds.includes(video.id));
    for (const current of lesson) {
      expect(relatedVideos(current, catalog, skills)).toEqual(lesson.filter(video => video.id !== current.id).slice(0, 3));
    }
  }
});

it("matches a linked lesson and explicit tags across categories before role and category fallbacks", () => {
  const entry = (id: string, fields: Partial<Video> = {}): Video => ({
    id, youtubeId: id, title: id, category: "skill", date: "2026-01-01",
    positionTags: [], startSeconds: 0, ...fields,
  });
  const current = entry("source", { skillTags: ["언더핸드패스", "하이라이트"], positionTags: ["libero"] });
  const linked = entry("linked", { category: "club" });
  const tagged = entry("tagged", { skillTags: ["underhand-pass"], uploadDate: "2026-01-02" });
  const role = entry("role", { positionTags: ["defense"], date: "2026-04-01" });
  const category = entry("category", { date: "2026-05-01" });
  const unrelated = entry("other", { title: "언더핸드 패스 경기", category: "pro", skillTags: ["하이라이트"] });
  const duplicate = entry("duplicate", { youtubeId: tagged.youtubeId, category: "club" });
  const sameSource = entry("same-source", { youtubeId: current.youtubeId, skillTags: ["언더핸드 패스"] });
  const lessons = [{ ...skills.find(skill => skill.id === "underhand-pass")!, videoIds: [linked.id] }];
  const pool = [current, linked, tagged, role, category, unrelated, duplicate, sameSource];
  expect(relatedVideos(current, pool, lessons)).toEqual([tagged, linked, role]);
  expect(relatedVideos(linked, [current, tagged, duplicate], lessons)).toEqual([tagged, current]);
  expect(relatedVideos(current, [current, sameSource, unrelated, category], lessons)).toEqual([category]);
});
