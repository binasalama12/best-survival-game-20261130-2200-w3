export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2560;
export const WORLD_H = 1440;

export const PLAYER_SPEED = 175;
export const PLAYER_SPEED_WATER = 130;
export const PLAYER_RADIUS = 14;
export const PLAYER_MAX_HP = 100;
export const PLAYER_MAX_HUNGER = 100;

export const DAY_SECONDS = 150;
export const DUSK_SECONDS = 30;
export const NIGHT_SECONDS = 90;
export const CYCLE_SECONDS = DAY_SECONDS + DUSK_SECONDS + NIGHT_SECONDS;

export const HUNGER_DRAIN_PER_SEC = 100 / 240;
export const STARVE_DPS = 2;
export const EAT_HUNGER = 38;

export const GATHER_RANGE = 46;
export const GATHER_TIME = 0.55;
export const GATHER_TIME_KNIFE = 0.275;

export const SWING_TIME = 0.28;
export const SWING_RANGE = 74;
export const SWING_DAMAGE = 12;

export const LURKER_SPEED = 92;
export const LURKER_HP = 30;
export const LURKER_DAMAGE = 9;
export const LURKER_HIT_INTERVAL = 0.8;
export const LURKER_SIGHT = 460;

export const BRAZIER_LIGHT = 195;
export const BRAZIER_KEEP_AWAY = 60;
export const BRAZIER_HEAL_RADIUS = 95;
export const HUT_KEEP_AWAY = 135;

export const NODE_COUNTS = { reed: 46, clay: 26, glowcap: 30 };
export const MUSHROOM_REGROW_SECONDS = 30;

export const BUILD_COSTS = {
  brazier: { reed: 5, clay: 3 },
  fence: { reed: 2, clay: 0 },
  hut: { reed: 12, clay: 8 },
  knife: { reed: 3, clay: 2 },
};

export const PALETTE = {
  ground: "#4c4a33",
  groundDark: "#3d3b28",
  water: "#22343a",
  waterEdge: "#2e4a4a",
  reed: "#a8b545",
  reedTip: "#d8cf7a",
  clay: "#8a6a4e",
  clayDark: "#6e5238",
  glowcap: "#7fe8c8",
  glowcapCap: "#4fd8a8",
  skyDay: "#93a48f",
  skyDusk: "#6b5a6e",
  skyNight: "#0a1210",
  fire: "#ffc46b",
  fireCore: "#fff0b0",
  fireDeep: "#e07b2a",
  lurker: "#14383a",
  lurkerEye: "#e8f4c8",
  cloak: "#5a6e3a",
  cloakDark: "#3e4e28",
  skin: "#d8b08a",
  hutWood: "#7a6248",
  hutRoof: "#5a4a34",
  fence: "#9aa84e",
  rain: "rgba(190,210,220,0.45)",
  fog: "rgba(200,215,205,0.16)",
};

export const NAMES = {
  title: "Duskmire Hollow",
  hero: "Moss",
  reed: "Reeds",
  clay: "Clay",
  food: "Glowcaps",
  brazier: "Brazier",
  fence: "Reed Fence",
  hut: "Stilt Hut",
  knife: "Clay Knife",
  lurker: "Mire Lurker",
};
