import { missionDateKey, makeDailyMissions, SPECIES, TYPES, SPECIALS, TRAILS, BIOMES } from './catalog.js';
import { ACHIEVEMENTS, achievementTier } from './achievements.js';

/** Determine the current season based on the month. */
export function currentSeason() {
  const month = new Date().getMonth(); // 0-11
  const seasons = [
    { id: 'winter', name: 'Winter Festival', months: [11, 0, 1], sky: '#cfe8ff', fog: '#d8ecff', grass: '#e8f4ff', reward: { coins: 200, blossoms: 10, keys: 1 }, emoji: '❄️' },
    { id: 'spring', name: 'Spring Bloom', months: [2, 3, 4], sky: '#ffe0f4', fog: '#f0e6ff', grass: '#e8ffe0', reward: { coins: 200, blossoms: 10, keys: 1 }, emoji: '🌸' },
    { id: 'summer', name: 'Summer Splash', months: [5, 6, 7], sky: '#bfe9ff', fog: '#d0f0ff', grass: '#e0ffe8', reward: { coins: 200, blossoms: 10, keys: 1 }, emoji: '☀️' },
    { id: 'autumn', name: 'Autumn Harvest', months: [8, 9, 10], sky: '#ffe8d0', fog: '#ffe0c0', grass: '#ffe8c0', reward: { coins: 200, blossoms: 10, keys: 1 }, emoji: '🍂' },
  ];
  return seasons.find((s) => s.months.includes(month)) || null;
}

const KEY = 'sprite-hollow-run.v2';

const fresh = () => ({
  v: 3,
  coins: 0,
  blossoms: 0,
  keys: 1,
  shards: 0,
  dust: 0,
  crystals: 0,
  fragments: 0,
  prestige: 0,
  achievements: [],
  best: 0,
  bestScore: 0,
  runs: 0,
  gates: 0,
  bosses: 0,
  mastery: {},
  realm: 0,
  startRealm: 0,
  team: [],
  pets: {},
  wild: {},
  species: ['special.sprinklepuff', 'nature.common', 'candy.common'],
  selectedSpecies: 'special.sprinklepuff',
  trails: ['sakura'],
  selectedTrail: 'sakura',
  boards: ['petal'],
  selectedBoard: 'petal',
  giftDate: '',
  missionsDate: '',
  missions: [],
  leaderboards: [],
  seasonClaimed: '',
  achievements: {},
  daysPlayed: [],
  timeOfDay: 'day',
  controlMode: 'drag',
  timePlayed: 0,
  totalCoins: 0,
  totalDistance: 0,
  visitedRealms: [0],
  milestones: {},
});

export class Save {
  constructor() {
    this.data = this.load();
    this.ensureDaily();
  }

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return fresh();
      const d = { ...fresh(), ...JSON.parse(raw) };
      // drop ids from the old flat puffle roster so the collection stays valid
      d.species = (d.species || []).filter((id) => typeof id === 'string' && id.includes('.'));
      if (!d.species.length) d.species = ['special.sprinklepuff'];
      if (!d.species.includes(d.selectedSpecies)) d.selectedSpecies = d.species[0];
      d.team = (d.team || []).filter((id) => d.species.includes(id));
      return d;
    } catch {
      return fresh();
    }
  }

  persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      /* storage unavailable */
    }
  }

  get d() {
    return this.data;
  }

  ensureDaily() {
    const today = missionDateKey();
    if (this.data.missionsDate !== today || !this.data.missions.length) {
      this.data.missionsDate = today;
      this.data.missions = makeDailyMissions(today);
      this.persist();
    }
  }

  canAfford(price, currency) {
    return this.data[currency] >= price;
  }

  spend(price, currency) {
    if (!this.canAfford(price, currency)) return false;
    this.data[currency] -= price;
    this.persist();
    return true;
  }

  buy(kind, item) {
    const list = kind === 'species' ? this.data.species : kind === 'trail' ? this.data.trails : this.data.boards;
    if (list.includes(item.id)) return false;
    if (!this.spend(item.price, item.currency)) return false;
    list.push(item.id);
    this.select(kind, item.id);
    this.persist();
    return true;
  }

  owns(kind, id) {
    const list = kind === 'species' ? this.data.species : kind === 'trail' ? this.data.trails : this.data.boards;
    return list.includes(id);
  }

  select(kind, id) {
    if (!this.owns(kind, id)) return;
    if (kind === 'species') this.data.selectedSpecies = id;
    else if (kind === 'trail') this.data.selectedTrail = id;
    else this.data.selectedBoard = id;
    this.persist();
  }

  grant(reward = {}) {
    for (const k of ['coins', 'blossoms', 'keys', 'shards', 'dust', 'crystals', 'fragments']) {
      if (reward[k]) this.data[k] = (this.data[k] || 0) + reward[k];
    }
    this.persist();
  }

  /** Add a wild puffle to the collection (no charge — you caught it). */
  catchPuffle(id) {
    if (!this.data.species.includes(id)) {
      this.data.species.push(id);
      this.data.wild[id] = (this.data.wild[id] || 0) + 1;
      this.persist();
      return true;
    }
    this.data.wild[id] = (this.data.wild[id] || 0) + 1;
    this.persist();
    return false;
  }

  /** Plinko drop: randomly award a special variant. Returns the species id awarded. */
  plinkoDrop() {
    const specials = SPECIES.filter((s) => s.id.startsWith('special.'));
    if (!specials.length) return null;
    const unowned = specials.filter((s) => !this.data.species.includes(s.id));
    const pool = unowned.length ? unowned : specials;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const isNew = !this.data.species.includes(pick.id);
    if (isNew) {
      this.data.species.push(pick.id);
    }
    this.persist();
    return { id: pick.id, name: pick.name, isNew };
  }

  petXp(id) {
    return this.data.pets[id]?.xp || 0;
  }

  addPetXp(id, amount) {
    if (!this.data.pets[id]) this.data.pets[id] = { xp: 0 };
    this.data.pets[id].xp += amount;
    this.persist();
    return this.data.pets[id].xp;
  }

  toggleTeam(id) {
    const team = this.data.team;
    const i = team.indexOf(id);
    if (i >= 0) team.splice(i, 1);
    else if (team.length < 5) team.push(id);
    else return false;
    this.persist();
    return true;
  }

  claimGift() {
    const today = missionDateKey();
    if (this.data.giftDate === today) return null;
    this.data.giftDate = today;
    const reward = { coins: 100, blossoms: 5, keys: 1 };
    // seasonal bonus during seasonal events
    const season = currentSeason();
    if (season) reward.blossoms += 3;
    this.grant(reward);
    return reward;
  }

  /** Record a run result into the local leaderboard (top 10 by distance). */
  recordRun(entry) {
    if (!this.data.leaderboards) this.data.leaderboards = [];
    this.data.leaderboards.push({
      species: entry.species,
      distance: Math.floor(entry.distance),
      score: Math.floor(entry.score),
      coins: entry.coins,
      gates: entry.gates,
      date: new Date().toISOString().slice(0, 10),
    });
    this.data.leaderboards.sort((a, b) => b.distance - a.distance || b.score - a.score);
    this.data.leaderboards = this.data.leaderboards.slice(0, 10);
    this.persist();
  }

  /** Claim seasonal reward once per season. */
  claimSeason() {
    const season = currentSeason();
    if (!season) return null;
    if (this.data.seasonClaimed === season.id) return null;
    this.data.seasonClaimed = season.id;
    this.grant(season.reward);
    this.persist();
    return season;
  }

  seasonAvailable() {
    const season = currentSeason();
    if (!season) return false;
    return this.data.seasonClaimed !== season.id;
  }

  /** Record a day played for the Days Played achievement. */
  recordDayPlayed() {
    const today = missionDateKey();
    if (!this.data.daysPlayed) this.data.daysPlayed = [];
    if (!this.data.daysPlayed.includes(today)) {
      this.data.daysPlayed.push(today);
      this.persist();
    }
  }

  /** Get achievement progress for a given achievement id. */
  achievementProgress(id) {
    const d = this.data;
    switch (id) {
      case 'highscore': return Math.max(d.bestScore || 0, d.best || 0);
      case 'rollos': return this.ownedTypeIds().length;
      case 'variants': return (d.species || []).filter((s) => s.includes('.') && !s.startsWith('special.')).length;
      case 'specials': return (d.species || []).filter((s) => s.startsWith('special.')).length;
      case 'coins': return (d.totalCoins || d.coins || 0);
      case 'days': return (d.daysPlayed || []).length;
      default: return 0;
    }
  }

  /** Check all achievements and return newly completed tiers. */
  checkAchievements() {
    if (!this.data.achievements) this.data.achievements = {};
    const completed = [];
    for (const ach of ACHIEVEMENTS) {
      const progress = this.achievementProgress(ach.id);
      const tier = achievementTier(ach, progress);
      const prev = this.data.achievements[ach.id] || -1;
      if (tier > prev) {
        this.data.achievements[ach.id] = tier;
        for (let t = prev + 1; t <= tier; t++) {
          completed.push({ achievement: ach, tier: t, label: ach.tiers[t].label });
        }
      }
    }
    if (completed.length) this.persist();
    return completed;
  }

  /** Unique Rollo types owned (at least one variant of the type). */
  ownedTypeIds() {
    const ids = new Set();
    for (const id of this.data.species || []) {
      if (typeof id !== 'string' || id.startsWith('special.')) continue;
      ids.add(id.split('.')[0]);
    }
    return [...ids].filter((id) => TYPES.some((t) => t.id === id));
  }

  visitedRealmCount() {
    return (this.data.visitedRealms || []).length;
  }

  /** Lifetime collection completion across every track. */
  completion() {
    const d = this.data;
    const rollos = TYPES.length ? this.ownedTypeIds().length / TYPES.length : 0;
    const variantsOwned = (d.species || []).filter((s) => s.includes('.') && !s.startsWith('special.')).length;
    const variants = Math.min(1, variantsOwned / 60);
    const specialsOwned = (d.species || []).filter((s) => s.startsWith('special.')).length;
    const specials = SPECIALS.length ? specialsOwned / SPECIALS.length : 0;
    const trails = TRAILS.length ? (d.trails || []).length / TRAILS.length : 0;
    const realms = BIOMES.length ? this.visitedRealmCount() / BIOMES.length : 0;
    let tiers = 0;
    for (const ach of ACHIEVEMENTS) tiers += Math.max(0, (d.achievements?.[ach.id] ?? -1) + 1);
    const achievements = (ACHIEVEMENTS.length * 5) ? tiers / (ACHIEVEMENTS.length * 5) : 0;
    const groups = { rollos, variants, specials, trails, realms, achievements };
    const pct = Math.round((rollos + variants + specials + trails + realms + achievements) / 6 * 100);
    return { pct, groups, counts: { rollos: this.ownedTypeIds().length, rollosTotal: TYPES.length, variants: variantsOwned, specials: specialsOwned, specialsTotal: SPECIALS.length, trails: (d.trails || []).length, trailsTotal: TRAILS.length, realms: this.visitedRealmCount(), realmsTotal: BIOMES.length, tiers, tiersTotal: ACHIEVEMENTS.length * 5 } };
  }

  /** Collection milestones: reward the player as completion grows. */
  checkMilestones() {
    const { pct } = this.completion();
    if (!this.data.milestones) this.data.milestones = {};
    const table = [
      { at: 10, reward: { coins: 250 }, label: '10% Collection' },
      { at: 25, reward: { coins: 600, blossoms: 5 }, label: '25% Collection' },
      { at: 50, reward: { coins: 1200, blossoms: 12, keys: 1 }, label: '50% Collection' },
      { at: 75, reward: { coins: 2500, blossoms: 25, keys: 2 }, label: '75% Collection' },
      { at: 100, reward: { coins: 6000, blossoms: 60, keys: 5 }, label: '100% Collection' },
    ];
    const earned = [];
    for (const m of table) {
      if (pct >= m.at && !this.data.milestones[m.at]) {
        this.data.milestones[m.at] = true;
        this.data.totalCoins = (this.data.totalCoins || 0) + (m.reward.coins || 0);
        this.data.coins = (this.data.coins || 0) + (m.reward.coins || 0);
        this.data.blossoms = (this.data.blossoms || 0) + (m.reward.blossoms || 0);
        this.data.keys = (this.data.keys || 0) + (m.reward.keys || 0);
        earned.push(m);
      }
    }
    if (earned.length) this.persist();
    return earned;
  }

  /** Remember which realms the player has reached. */
  visitRealm(index) {
    if (!this.data.visitedRealms) this.data.visitedRealms = [];
    if (!this.data.visitedRealms.includes(index)) {
      this.data.visitedRealms.push(index);
      this.persist();
    }
  }

  giftAvailable() {
    return this.data.giftDate !== missionDateKey();
  }

  /** Cycle through time of day options. */
  /** Preferred steering style: drag, arrows or tilt. */
  setControl(mode) {
    if (!['drag', 'arrows', 'tilt'].includes(mode)) return this.d.controlMode || 'drag';
    this.d.controlMode = mode;
    this.persist();
    return mode;
  }

  /** Add seconds of played time to the lifetime profile. */
  addPlayTime(seconds) {
    const s = Math.max(0, Math.round(seconds || 0));
    if (!s) return;
    this.d.timePlayed = (this.d.timePlayed || 0) + s;
  }

  cycleTimeOfDay() {
    const options = ['day', 'sunset', 'night'];
    const idx = options.indexOf(this.data.timeOfDay || 'day');
    this.data.timeOfDay = options[(idx + 1) % options.length];
    this.persist();
    return this.data.timeOfDay;
  }

  missionProgress(type, amount, { max = false } = {}) {
    const finished = [];
    for (const m of this.data.missions) {
      if (m.done || m.type !== type) continue;
      m.progress = max ? Math.max(m.progress, amount) : m.progress + amount;
      if (m.progress >= m.target) {
        m.done = true;
        this.grant(m.reward);
        finished.push(m);
      }
    }
    if (finished.length) this.persist();
    return finished;
  }
}
