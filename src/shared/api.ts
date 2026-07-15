export type Point = {
  x: number;
  y: number;
};

export type PlanetData = {
  x: number;
  y: number;
  mass: number;
  radius: number;
  color?: number;
};

export type HazardData = {
  x: number;
  y: number;
  radius: number;
};

export type StarData = {
  x: number;
  y: number;
  collected?: boolean;
};

export type LevelData = {
  id?: string;
  title: string;
  creator: string;
  start: Point;
  target: Point;
  planets: PlanetData[];
  hazards: HazardData[];
  stars: StarData[];
  par: number;
  createdAt?: number;
  plays?: number;
};

export type PlayerUpgrades = {
  predictionLevel: number; // 1 = Short (80 steps), 2 = Medium (150 steps), 3 = Long (250 steps)
  shieldLevel: number;     // 0 = None, 1 = Active (survives 1 planet bounce)
  activeSkin: string;      // 'default', 'neon-red', 'hyperspace', 'blackhole'
};

export type PlayerStats = {
  totalStars: number;
  levelsCleared: number;
  upgrades: PlayerUpgrades;
};

export type LeaderboardEntry = {
  username: string;
  score: number; // shots taken
  starsCollected: number;
  timestamp: number;
};

export type InitResponse = {
  type: "init";
  postId: string;
  username: string;
  stats: PlayerStats;
  ownedSkins: string[];
  dailyLevel: LevelData;
  hasCompletedDailyToday: boolean;
};

export type PublishLevelRequest = {
  level: LevelData;
};

export type PublishLevelResponse = {
  status: "success";
  levelId: string;
};

export type SubmitDailyRequest = {
  score: number;
  starsCollected: number;
};

export type SubmitDailyResponse = {
  status: "success";
  personalBest: boolean;
  score: number;
};

export type GetLeaderboardResponse = {
  leaderboard: LeaderboardEntry[];
};

export type ListLevelsResponse = {
  levels: LevelData[];
};

export type BuyUpgradeRequest = {
  upgradeType: "prediction" | "shield" | "skin";
  skinName?: string;
};

export type BuyUpgradeResponse = {
  status: "success" | "error";
  message: string;
  stats?: PlayerStats;
  ownedSkins?: string[];
};
