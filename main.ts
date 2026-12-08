// Entry for make.fun's "Boost make.fun's newest posts on X" bounty
// (boost-x-daily-20261208-2000, Node 22, standard library only): it copies
// POSTS.json from the repository root to /output/POSTS.json and exits 0.
// The entry is the posts themselves: posts of your own on X, all from one
// account (@Crawvo), each quoting or replying directly to a different one of
// make.fun's newest posts on x.com/makefunai, make.fun or @makefunai and your
// play code in each one's own words; the house reads POSTS.json from the
// repository, and their reposts, quotes and likes from X. Nothing this
// program writes is scored.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Validate POSTS.json before copying: 1-4 posts, each a real X status URL,
// no duplicates, no leftover placeholder. A bad list is refused here instead
// of reaching the house and refusing the whole entry.
// The four posts this entry submits, in order. The house scores exactly the
// posts listed here; a different link, a missing one, or an extra one means
// the entry no longer matches the quotes posted from @Crawvo, so refuse it.
const EXPECTED_POSTS = [
  'https://x.com/Crawvo/status/2130426434531598390',
  'https://x.com/Crawvo/status/2130432833772749287',
  'https://x.com/Crawvo/status/2130433187231003120',
  'https://x.com/Crawvo/status/2130433369930600915',
] as const;

const POST_URL = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/(\d+)$/;
// Real X status ids are snowflakes (18-19 digits); anything much shorter is
// a placeholder that slipped in, so refuse it rather than submitting it.
const MIN_STATUS_ID_DIGITS = 10;

// Read POSTS.json and check it before anything is copied: it must be an
// object with a "posts" array of 1-4 entries, each a valid X status URL with
// a real (non-placeholder) status id, no duplicates, and exactly the four
// expected posts in order. A bad list is refused here with a clear error
// instead of reaching the house and refusing the whole entry.
function validatePosts(): string[] {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8'));
  } catch (err) {
    console.error(`POSTS.json could not be read from ${BOT_DIR}: ${(err as Error).message}`);
    process.exit(1);
  }
  const posts: unknown = (raw as { posts?: unknown }).posts;
  if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
    console.error(`POSTS.json must list 1-4 posts, got ${Array.isArray(posts) ? posts.length : 'not an array'}`);
    process.exit(1);
  }
  const seen = new Set<string>();
  for (const post of posts) {
    if (typeof post !== 'string' || !POST_URL.test(post)) {
      console.error(`POSTS.json holds a bad post address: ${JSON.stringify(post)}`);
      process.exit(1);
    }
    const statusId = POST_URL.exec(post)![1];
    if (statusId.length < MIN_STATUS_ID_DIGITS) {
      console.error(`POSTS.json holds a placeholder status id: ${post}`);
      process.exit(1);
    }
    if (seen.has(post)) {
      console.error(`POSTS.json lists a post twice: ${post}`);
      process.exit(1);
    }
    seen.add(post);
  }
  const list = posts as string[];
  if (list.length !== EXPECTED_POSTS.length || list.some((post, i) => post !== EXPECTED_POSTS[i])) {
    console.error('POSTS.json does not match the four expected posts:');
    console.error(`  expected: ${EXPECTED_POSTS.join(', ')}`);
    console.error(`  got:      ${list.join(', ')}`);
    process.exit(1);
  }
  return list;
}

const posts = validatePosts();

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(join(BOT_DIR, 'POSTS.json'), join(OUTPUT_DIR, 'POSTS.json'));
} catch (err) {
  console.error(`POSTS.json could not be copied from ${BOT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}

console.log(`Boost X Dec 8 entry ready: ${posts.length} posts validated and copied to ${join(OUTPUT_DIR, 'POSTS.json')}:`);
for (const post of posts) {
  console.log(`  - ${post}`);
}
