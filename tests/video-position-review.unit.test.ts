import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { filterVideos, parseYoutubeUrl, positionNames, validateVideos, videoPositionTags } from '../src/lib';

it('review evidence refers to the real source and newly searchable learning roles', () => {
  const videos = validateVideos(JSON.parse(readFileSync('public/data/videos.json','utf8')));
  const review = JSON.parse(readFileSync('docs/video-position-review.json','utf8'));
  const seen = new Set<string>();
  for (const row of review.reviews as {id:string; youtubeId:string; sourceUrl:string; addedTags:string[]; observation:string}[]) {
    const video = videos.find(video=>video.id===row.id)!;
    expect(video).toBeDefined();
    expect(seen.has(row.id)).toBe(false);
    seen.add(row.id);
    expect(row.youtubeId).toBe(video.youtubeId);
    expect(row.sourceUrl).toBe(video.sourceUrl);
    expect(parseYoutubeUrl(row.sourceUrl)).toBe(video.youtubeId);
    expect(row.observation.length).toBeGreaterThan(20);
    for (const tag of row.addedTags) {
      expect(Object.hasOwn(positionNames,tag)).toBe(true);
      expect(videoPositionTags(video)).toContain(tag);
      expect(filterVideos(videos,'','all',tag).some(item=>item.id===row.id)).toBe(true);
    }
  }
  for (const role of Object.keys(positionNames)) expect(filterVideos(videos,'','all',role).length).toBeGreaterThan(0);
  const untagged = videos.filter(video=>video.positionTags.length===0);
  expect(untagged.length).toBeGreaterThan(0);
  expect(filterVideos(videos)).toEqual(expect.arrayContaining(untagged));
});
