import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import type {
  InitResponse,
  LevelData,
  PlayerStats,
  PublishLevelRequest,
  PublishLevelResponse,
  SubmitDailyRequest,
  SubmitDailyResponse,
  GetLeaderboardResponse,
  ListLevelsResponse,
  BuyUpgradeRequest,
  BuyUpgradeResponse,
  LeaderboardEntry,
} from '../../shared/api';

type ErrorResponse = {
  status: 'error';
  message: string;
};

export const api = new Hono();

// Hardcoded Daily Levels (Sunday = 0, Monday = 1, ..., Saturday = 6)
const DAILY_LEVELS: LevelData[] = [
  // 0: Sunday - "The Slingshot"
  {
    title: "Sunday Slingshot",
    creator: "System",
    start: { x: 150, y: 384 },
    target: { x: 870, y: 384 },
    planets: [
      { x: 512, y: 384, mass: 14000, radius: 80, color: 0x9c27b0 } // Medium-heavy purple planet
    ],
    hazards: [],
    stars: [
      { x: 512, y: 220 },
      { x: 512, y: 548 }
    ],
    par: 2
  },
  // 1: Monday - "Binary Dance"
  {
    title: "Binary Dance",
    creator: "System",
    start: { x: 150, y: 384 },
    target: { x: 870, y: 384 },
    planets: [
      { x: 512, y: 240, mass: 8500, radius: 55, color: 0x00bcd4 }, // Cyan planet
      { x: 512, y: 528, mass: 8500, radius: 55, color: 0xffeb3b }  // Yellow planet
    ],
    hazards: [
      { x: 300, y: 384, radius: 15 },
      { x: 720, y: 384, radius: 15 }
    ],
    stars: [
      { x: 512, y: 384 },
      { x: 320, y: 200 },
      { x: 700, y: 568 }
    ],
    par: 3
  },
  // 2: Tuesday - "Asteroid Corridor"
  {
    title: "Asteroid Corridor",
    creator: "System",
    start: { x: 150, y: 384 },
    target: { x: 870, y: 384 },
    planets: [
      { x: 350, y: 250, mass: 7000, radius: 45, color: 0x4caf50 }, // Green
      { x: 670, y: 518, mass: 7000, radius: 45, color: 0x4caf50 }  // Green
    ],
    hazards: [
      { x: 512, y: 384, radius: 25 },
      { x: 512, y: 200, radius: 20 },
      { x: 512, y: 568, radius: 20 }
    ],
    stars: [
      { x: 350, y: 500 },
      { x: 670, y: 250 }
    ],
    par: 3
  },
  // 3: Wednesday - "Gravity Gate"
  {
    title: "Gravity Gate",
    creator: "System",
    start: { x: 150, y: 150 },
    target: { x: 870, y: 618 },
    planets: [
      { x: 512, y: 384, mass: 22000, radius: 105, color: 0xf44336 } // Large heavy red planet
    ],
    hazards: [
      { x: 512, y: 200, radius: 15 },
      { x: 512, y: 568, radius: 15 }
    ],
    stars: [
      { x: 380, y: 384 },
      { x: 644, y: 384 }
    ],
    par: 2
  },
  // 4: Thursday - "Labyrinth"
  {
    title: "Thursday Labyrinth",
    creator: "System",
    start: { x: 150, y: 580 },
    target: { x: 870, y: 188 },
    planets: [
      { x: 350, y: 450, mass: 6000, radius: 40, color: 0xff9800 }, // Orange
      { x: 512, y: 300, mass: 9000, radius: 55, color: 0xe91e63 }, // Pink
      { x: 670, y: 450, mass: 6000, radius: 40, color: 0xff9800 }  // Orange
    ],
    hazards: [
      { x: 350, y: 250, radius: 25 },
      { x: 670, y: 250, radius: 25 }
    ],
    stars: [
      { x: 512, y: 160 },
      { x: 512, y: 600 }
    ],
    par: 4
  },
  // 5: Friday - "Orbit Slingshot"
  {
    title: "Friday Orbit",
    creator: "System",
    start: { x: 120, y: 384 },
    target: { x: 900, y: 384 },
    planets: [
      { x: 300, y: 384, mass: 7500, radius: 50, color: 0x673ab7 },
      { x: 724, y: 384, mass: 7500, radius: 50, color: 0x673ab7 }
    ],
    hazards: [
      { x: 512, y: 250, radius: 20 },
      { x: 512, y: 518, radius: 20 }
    ],
    stars: [
      { x: 512, y: 384 },
      { x: 300, y: 220 },
      { x: 724, y: 548 }
    ],
    par: 3
  },
  // 6: Saturday - "The Abyss"
  {
    title: "Saturday Abyss",
    creator: "System",
    start: { x: 120, y: 384 },
    target: { x: 900, y: 384 },
    planets: [
      { x: 300, y: 384, mass: 6000, radius: 40, color: 0x3f51b5 },
      { x: 512, y: 384, mass: 18000, radius: 85, color: 0xff5722 }, // Heavy Orange Star
      { x: 724, y: 384, mass: 6000, radius: 40, color: 0x3f51b5 }
    ],
    hazards: [
      { x: 512, y: 160, radius: 22 },
      { x: 512, y: 608, radius: 22 }
    ],
    stars: [
      { x: 400, y: 270 },
      { x: 624, y: 498 }
    ],
    par: 4
  }
];

// Helper to get formatted date string (YYYY-MM-DD)
function getTodayString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Helper to load or initialize player stats
async function getPlayerStats(username: string): Promise<PlayerStats> {
  const key = `player_stats:${username}`;
  const data = await redis.hGetAll(key);

  if (!data || Object.keys(data).length === 0) {
    const stats: PlayerStats = {
      totalStars: 0,
      levelsCleared: 0,
      upgrades: {
        predictionLevel: 1,
        shieldLevel: 0,
        activeSkin: 'default'
      }
    };
    await savePlayerStats(username, stats);
    return stats;
  }

  return {
    totalStars: data.totalStars ? parseInt(data.totalStars) : 0,
    levelsCleared: data.levelsCleared ? parseInt(data.levelsCleared) : 0,
    upgrades: {
      predictionLevel: data.predictionLevel ? parseInt(data.predictionLevel) : 1,
      shieldLevel: data.shieldLevel ? parseInt(data.shieldLevel) : 0,
      activeSkin: data.activeSkin || 'default'
    }
  };
}

// Helper to save player stats
async function savePlayerStats(username: string, stats: PlayerStats) {
  const key = `player_stats:${username}`;
  await redis.hSet(key, {
    totalStars: String(stats.totalStars),
    levelsCleared: String(stats.levelsCleared),
    predictionLevel: String(stats.upgrades.predictionLevel),
    shieldLevel: String(stats.upgrades.shieldLevel),
    activeSkin: stats.upgrades.activeSkin
  });
}

// GET /api/init
api.get('/init', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>({ status: 'error', message: 'postId is missing' }, 400);
  }

  try {
    const username = (await reddit.getCurrentUsername()) ?? 'guest_' + Math.random().toString(36).substring(2, 6);
    const stats = await getPlayerStats(username);
    
    const ownedSkinsKey = `player_owned_skins:${username}`;
    const ownedString = (await redis.get(ownedSkinsKey)) || 'default';
    const ownedSkins = ownedString.split(',');

    // Select daily level by day of the week (0 = Sunday, 1 = Monday, etc.)
    const dayIndex = new Date().getDay();
    const dailyLevel = JSON.parse(JSON.stringify(DAILY_LEVELS[dayIndex] || DAILY_LEVELS[0])) as LevelData;
    dailyLevel.id = `daily_${getTodayString()}`;

    // Check if player has submitted a score for today
    const dateStr = getTodayString();
    const sub = await redis.hGet(`daily_submissions:${dateStr}`, username);
    const hasCompletedDailyToday = !!sub;

    return c.json<InitResponse>({
      type: 'init',
      postId,
      username,
      stats,
      ownedSkins,
      dailyLevel,
      hasCompletedDailyToday
    });
  } catch (error) {
    console.error('API Init Error:', error);
    return c.json<ErrorResponse>({ status: 'error', message: 'Initialization failed' }, 500);
  }
});

// POST /api/levels/create
api.post('/levels/create', async (c) => {
  try {
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const { level } = await c.req.json<PublishLevelRequest>();

    const levelId = 'lvl_' + Math.random().toString(36).substring(2, 11);
    level.id = levelId;
    level.creator = username;
    level.createdAt = Date.now();
    level.plays = 0;

    // Save level body to Hash map
    await redis.hSet('custom_levels', {
      [levelId]: JSON.stringify(level)
    });

    // Save level ID to sorted set by creation time (score is timestamp)
    await redis.zAdd('levels_by_time', {
      member: levelId,
      score: level.createdAt
    });

    return c.json<PublishLevelResponse>({
      status: 'success',
      levelId
    });
  } catch (error) {
    console.error('API Create Level Error:', error);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to create level' }, 500);
  }
});

// GET /api/levels/list
api.get('/levels/list', async (c) => {
  try {
    // Retrieve top 20 latest levels
    const levelIds = await redis.zRange('levels_by_time', 0, 19, { reverse: true, by: 'rank' });
    
    if (levelIds.length === 0) {
      return c.json<ListLevelsResponse>({ levels: [] });
    }

    const levels: LevelData[] = [];
    for (const entry of levelIds) {
      const levelId = entry.member;
      const rawData = await redis.hGet('custom_levels', levelId);
      if (rawData) {
        try {
          levels.push(JSON.parse(rawData) as LevelData);
        } catch {
          // ignore parsing error
        }
      }
    }

    return c.json<ListLevelsResponse>({ levels });
  } catch (error) {
    console.error('API List Levels Error:', error);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to fetch levels list' }, 500);
  }
});

// GET /api/levels/get/:id
api.get('/levels/get/:id', async (c) => {
  const levelId = c.req.param('id');
  try {
    const rawData = await redis.hGet('custom_levels', levelId);
    if (!rawData) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Level not found' }, 404);
    }

    const level = JSON.parse(rawData) as LevelData;

    // Increment play count
    level.plays = (level.plays || 0) + 1;
    await redis.hSet('custom_levels', { [levelId]: JSON.stringify(level) });

    return c.json(level);
  } catch (error) {
    console.error('API Get Level Error:', error);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to fetch level' }, 500);
  }
});

// POST /api/daily/submit
api.post('/daily/submit', async (c) => {
  try {
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const { score, starsCollected } = await c.req.json<SubmitDailyRequest>();
    const dateStr = getTodayString();

    const stats = await getPlayerStats(username);
    
    // Check user's current score for today
    const rawSub = await redis.hGet(`daily_submissions:${dateStr}`, username);
    let currentBestShots = Infinity;
    let starsDiff = starsCollected;

    if (rawSub) {
      const subObj = JSON.parse(rawSub);
      currentBestShots = subObj.shots;
      // Stars only count once per daily level. If they collect more stars than before, they gain the difference.
      if (starsCollected > subObj.stars) {
        starsDiff = starsCollected - subObj.stars;
      } else {
        starsDiff = 0;
      }
    }

    const isPersonalBest = score < currentBestShots;

    // Save details to submission map
    const finalShots = isPersonalBest ? score : currentBestShots;
    const finalStars = isPersonalBest ? starsCollected : Math.max(starsCollected, rawSub ? JSON.parse(rawSub).stars : 0);

    await redis.hSet(`daily_submissions:${dateStr}`, {
      [username]: JSON.stringify({
        shots: finalShots,
        stars: finalStars,
        timestamp: Date.now()
      })
    });

    // Add to daily leaderboard (zAdd updates if member exists)
    // We want to sort primarily by shots taken. Lower score is better.
    await redis.zAdd(`daily_leaderboard:${dateStr}`, {
      member: username,
      score: finalShots
    });

    // Update player stars and cleared count
    stats.totalStars += starsDiff;
    if (!rawSub) {
      stats.levelsCleared += 1;
    }
    await savePlayerStats(username, stats);

    return c.json<SubmitDailyResponse>({
      status: 'success',
      personalBest: isPersonalBest,
      score: finalShots
    });
  } catch (error) {
    console.error('API Submit Daily Error:', error);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to submit score' }, 500);
  }
});

// GET /api/daily/leaderboard
api.get('/daily/leaderboard', async (c) => {
  try {
    const dateStr = getTodayString();
    // Retrieve top 20 scores sorted ascending (lowest shots first)
    const leaderboardItems = await redis.zRange(`daily_leaderboard:${dateStr}`, 0, 19, { by: 'rank' });

    const leaderboard: LeaderboardEntry[] = [];
    for (const item of leaderboardItems) {
      const username = item.member;
      const rawSub = await redis.hGet(`daily_submissions:${dateStr}`, username);
      if (rawSub) {
        try {
          const sub = JSON.parse(rawSub);
          leaderboard.push({
            username,
            score: sub.shots,
            starsCollected: sub.stars,
            timestamp: sub.timestamp
          });
        } catch {
          // ignore parse error
        }
      }
    }

    return c.json<GetLeaderboardResponse>({ leaderboard });
  } catch (error) {
    console.error('API Get Leaderboard Error:', error);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to load leaderboard' }, 500);
  }
});

// POST /api/campaign/submit
api.post('/campaign/submit', async (c) => {
  try {
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const { levelIndex } = await c.req.json<{ levelIndex: number }>();

    const stats = await getPlayerStats(username);

    // If clearing the exact next level relative to current unlocked progress
    const isNewClear = levelIndex === stats.levelsCleared;
    let starsAwarded = 0;

    if (isNewClear) {
      stats.levelsCleared++;
      starsAwarded = 5; // Reward 5 stars for the first time clearing a campaign level!
      stats.totalStars += starsAwarded;
      await savePlayerStats(username, stats);
    }

    return c.json({
      status: 'success',
      levelsCleared: stats.levelsCleared,
      totalStars: stats.totalStars,
      starsAwarded,
      stats
    });
  } catch (error) {
    console.error('API Submit Campaign Error:', error);
    return c.json<ErrorResponse>({ status: 'error', message: 'Failed to submit campaign progress' }, 500);
  }
});

// POST /api/shop/buy
api.post('/shop/buy', async (c) => {
  try {
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const { upgradeType, skinName } = await c.req.json<BuyUpgradeRequest>();

    const stats = await getPlayerStats(username);

    if (upgradeType === 'prediction') {
      const currentLevel = stats.upgrades.predictionLevel;
      if (currentLevel >= 3) {
        return c.json<BuyUpgradeResponse>({ status: 'error', message: 'Already at maximum prediction level!' });
      }

      // level 1 -> 2 costs 10 stars, level 2 -> 3 costs 20 stars
      const cost = currentLevel === 1 ? 10 : 20;
      if (stats.totalStars < cost) {
        return c.json<BuyUpgradeResponse>({ status: 'error', message: 'Insufficient stars!' });
      }

      stats.totalStars -= cost;
      stats.upgrades.predictionLevel += 1;
    } else if (upgradeType === 'shield') {
      const currentLevel = stats.upgrades.shieldLevel;
      if (currentLevel >= 1) {
        return c.json<BuyUpgradeResponse>({ status: 'error', message: 'Shield already unlocked!' });
      }

      const cost = 15; // Shield costs 15 stars
      if (stats.totalStars < cost) {
        return c.json<BuyUpgradeResponse>({ status: 'error', message: 'Insufficient stars!' });
      }

      stats.totalStars -= cost;
      stats.upgrades.shieldLevel = 1;
    } else if (upgradeType === 'skin') {
      if (!skinName) {
        return c.json<BuyUpgradeResponse>({ status: 'error', message: 'Skin name is required!' });
      }
      
      // Let's specify costs for skins:
      // default: free, neon-red: 5 stars, hyperspace: 15 stars, blackhole: 25 stars
      let cost = 0;
      if (skinName === 'neon-red') cost = 5;
      else if (skinName === 'hyperspace') cost = 15;
      else if (skinName === 'blackhole') cost = 25;
      else {
        return c.json<BuyUpgradeResponse>({ status: 'error', message: 'Unknown skin name!' });
      }

      // Check if they are buying it, or just equipping it
      // Let's keep a record of owned skins. We can save them in player stats hash as string "default,neon-red,..."
      const ownedSkinsKey = `player_owned_skins:${username}`;
      const ownedString = (await redis.get(ownedSkinsKey)) || 'default';
      const ownedSkins = ownedString.split(',');

      if (ownedSkins.includes(skinName)) {
        // Just equip it
        stats.upgrades.activeSkin = skinName;
      } else {
        // Must buy it
        if (stats.totalStars < cost) {
          return c.json<BuyUpgradeResponse>({ status: 'error', message: `Insufficient stars! Unlocking ${skinName} requires ${cost} stars.` });
        }
        stats.totalStars -= cost;
        ownedSkins.push(skinName);
        await redis.set(ownedSkinsKey, ownedSkins.join(','));
        stats.upgrades.activeSkin = skinName;
      }
    } else {
      return c.json<BuyUpgradeResponse>({ status: 'error', message: 'Invalid upgrade type' });
    }

    await savePlayerStats(username, stats);

    const ownedSkinsKey = `player_owned_skins:${username}`;
    const ownedString = (await redis.get(ownedSkinsKey)) || 'default';
    const ownedSkins = ownedString.split(',');

    return c.json<BuyUpgradeResponse>({
      status: 'success',
      message: 'Purchase successful!',
      stats,
      ownedSkins
    });
  } catch (error) {
    console.error('API Shop Purchase Error:', error);
    return c.json<BuyUpgradeResponse>({ status: 'error', message: 'Internal server error during purchase' });
  }
});
