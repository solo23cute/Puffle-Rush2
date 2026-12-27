import {
  SPECIES,
  SPECIALS,
  TRAILS,
  BOARDS,
  RARITIES,
  POWERUPS,
  PRICE_LABEL,
  TYPES,
  SHINIES,
  SHINY_BY_ID,
  STAGES,
  SKILLS,
  WEATHERS,
  BOSSES,
  CURRENCIES,
  BIOMES,
  ELEMENTS,
  stageForXp,
  getSpecies,
} from './catalog.js';
import { currentSeason } from './save.js';
import { ACHIEVEMENTS, achievementTier } from './achievements.js';

const HEART_PATH =
  'M12 21s-7.6-4.8-9.4-9.2C1.1 8.3 3.4 4.9 6.7 4.9c2 0 3.6 1.1 4.4 2.7l.9 1.7.9-1.7c.8-1.6 2.4-2.7 4.4-2.7 3.3 0 5.6 3.4 4.1 6.9C19.6 16.2 12 21 12 21z';

const GLYPH = {
  leaf: '🍃',
  petal: '🌸',
  cloud: '☁️',
  ice: '❄️',
  crown: '💎',
  star: '⭐',
  halo: '✨',
  crescent: '🌙',
  antler: '🦌',
  prime: '👑',
  fin: '🦈',
  wing: '🕊️',
  collar: '🐕',
  horn: '🦄',
  skull: '💀',
};

const coinIcon = `<span class="ico coin"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 6.5l1.7 3.4 3.8.5-2.8 2.6.7 3.7-3.4-1.9-3.4 1.9.7-3.7L6.5 10.4l3.8-.5z"/></svg></span>`;
const blossomIcon = `<span class="ico blossom"><svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="3.4"/><circle cx="7" cy="12" r="3.4"/><circle cx="17" cy="12" r="3.4"/><circle cx="9.5" cy="17" r="3.4"/><circle cx="14.5" cy="17" r="3.4"/><circle cx="12" cy="12" r="2.4"/></svg></span>`;
const keyIcon = `<span class="ico key"><svg viewBox="0 0 24 24" style="fill:#ffe27a;stroke:#a8741a;stroke-width:1.2"><path d="M14.5 3a5.5 5.5 0 1 0 4.2 9.1l2 .1.6 2 1.6.1.2 1.7-2 .5-1.4-1.2-1.5 2.6-2.2-.6.2-2.4A5.5 5.5 0 0 0 14.5 3zm1.4 3.1a2.2 2.2 0 1 1-1.6 3.7 2.2 2.2 0 0 1 1.6-3.7z"/></svg></span>`;

export function avatarMarkup(species) {
  const shiny = species.shiny ? ` ${SHINY_BY_ID[species.shiny]?.cls || ''}` : '';
  const rainbow = species.rainbow ? ' pf-rainbow' : '';
  return `<div class="pf${rainbow}${shiny}" style="--a:${species.body[0]};--b:${species.body[1]};--bl:${species.belly};--ck:${species.cheek};--cr:${species.crystal};--ir:${species.iris}">
    <span class="pf-aura"></span>
    <span class="pf-body"></span>
    <span class="pf-belly"></span>
    <span class="pf-cheek"></span><span class="pf-cheek r"></span>
    <span class="pf-eye"><i></i></span><span class="pf-eye r"><i></i></span>
    <span class="pf-crystal"></span>
    <span class="pf-accessory">${GLYPH[species.accessory] || '✦'}</span>
  </div>`;
}

const formatPlayTime = (seconds) => {
  const s = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${s % 60}s`;
  return `${s}s`;
};

export class UI {
  constructor() {
    const $ = (id) => document.getElementById(id);
    this.el = {
      hud: $('hud'),
      title: $('title'),
      over: $('over'),
      pause: $('pause'),
      panel: $('panel'),
      loading: $('loading'),
      hearts: $('hearts'),
      score: $('score'),
      dist: $('dist'),
      mult: $('mult'),
      hudCoins: $('hudCoins'),
      hudBlossoms: $('hudBlossoms'),
      powers: $('powers'),
      toast: $('toast'),
      titleWallet: $('titleWallet'),
      titleAvatar: $('titleAvatar'),
      charPlate: $('charPlate'),
      charName: $('charName'),
      charRarity: $('charRarity'),
      bestDist: $('bestDist'),
      collectLine: $('collectLine'),
      bestScore: $('bestScore'),
      btnGift: $('btnGift'),
      btnSeason: $('btnSeason'),
      btnTod: $('btnTod'),
      btnPlinko: $('btnPlinko'),
      panelBody: $('panelBody'),
      panelTabs: $('panelTabs'),
      sheetWallet: $('sheetWallet'),
      sheetTitle: $('sheetTitle'),
      overTitle: $('overTitle'),
      overSub: $('overSub'),
      rDist: $('rDist'),
      rBlossoms: $('rBlossoms'),
      rCoins: $('rCoins'),
      rScore: $('rScore'),
      gateLine: $('gateLine'),
      btnRevive: $('btnRevive'),
      reviveKeys: $('reviveKeys'),
      btnPlay: $('btnPlay'),
      btnAgain: $('btnAgain'),
      btnHome: $('btnHome'),
      btnResume: $('btnResume'),
      btnQuit: $('btnQuit'),
      btnJump: $('btnJump'),
      btnSlide: $('btnSlide'),
      btnBoard: $('btnBoard'),
      btnLeft: $('btnLeft'),
      btnRight: $('btnRight'),
      panelClose: $('panelClose'),
      pauseMissions: $('pauseMissions'),
      canvas: $('scene'),
    };

    this.handlers = {};
    this.save = null;
    this.activeTab = 'characters';
    this.powerEls = new Map();
    this.last = {};
    this.buildHearts(3);

    this.el.charPlate.onclick = () => this.handlers.featured?.(this.featuredSpecies?.id);
    this.el.btnPlay.onclick = () => this.handlers.play?.();
    this.el.btnAgain.onclick = () => this.handlers.again?.();
    this.el.btnHome.onclick = () => this.handlers.home?.();
    this.el.btnResume.onclick = () => this.handlers.resume?.();
    this.el.btnQuit.onclick = () => this.handlers.quit?.();
    this.el.btnRevive.onclick = () => this.handlers.revive?.();
    this.el.btnGift.onclick = () => this.handlers.gift?.();
    this.el.btnSeason.onclick = () => this.handlers.season?.();
    this.el.btnTod.onclick = () => this.handlers.tod?.();
    this.el.btnPlinko.onclick = () => this.handlers.plinko?.();
    this.el.panelClose.onclick = () => this.handlers.closePanel?.();

    for (const btn of document.querySelectorAll('[data-panel]')) {
      btn.onclick = () => this.handlers.openPanel?.(btn.dataset.panel);
    }
    for (const btn of this.el.panelTabs.querySelectorAll('[data-tab]')) {
      btn.onclick = () => this.showTab(btn.dataset.tab);
    }
    this.filter = { type: 'all', owned: false };
    this.limit = 60;
    this.realmPage = 0;
    this.detail = null;

    this.el.panelBody.addEventListener('click', (e) => {
      const bloodlineButton = e.target.closest('[data-cosmos-bloodline]');
      if (bloodlineButton) {
        const input = document.getElementById('cosmosBloodlineId');
        const id = Math.max(1, Math.min(1000000, Number(input?.value) || 1));
        this.handlers.cosmosBloodline?.(id);
        return;
      }
      const buy = e.target.closest('[data-buy]');
      if (buy) {
        const [kind, id] = buy.dataset.buy.split(':');
        this.handlers.buy?.(kind, id);
        return;
      }
      const filter = e.target.closest('[data-filter]');
      if (filter) {
        this.filter.type = filter.dataset.filter;
        this.limit = 60;
        this.detail = null;
        this.renderPanel();
        return;
      }
      if (e.target.closest('[data-owned]')) {
        this.filter.owned = !this.filter.owned;
        this.limit = 60;
        this.renderPanel();
        return;
      }
      if (e.target.closest('[data-more]')) {
        this.limit += 60;
        this.renderPanel();
        return;
      }
      const card = e.target.closest('[data-detail]');
      if (card) {
        this.detail = card.dataset.detail;
        this.renderPanel();
        return;
      }
      if (e.target.closest('[data-close-detail]')) {
        this.detail = null;
        this.renderPanel();
        return;
      }
      const control = e.target.closest('[data-control]');
      if (control) {
        this.handlers.control?.(control.dataset.control);
        this.renderPanel();
        return;
      }
      const team = e.target.closest('[data-team]');
      if (team) {
        const ok = this.handlers.team?.(team.dataset.team);
        if (ok === false) this.toast('TEAM IS FULL (5)', 'bad');
        this.renderPanel();
        return;
      }
      const realmPage = e.target.closest('[data-realm-page]');
      if (realmPage) {
        this.realmPage = Math.max(0, Number(realmPage.dataset.realmPage) || 0);
        this.renderPanel();
        return;
      }
      const start = e.target.closest('[data-startrealm]');
      if (start) {
        this.handlers.startRealm?.(Number(start.dataset.startrealm));
        this.renderPanel();
      }
    });

    this.el.btnJump.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.handlers.jump?.();
    });
    this.el.btnSlide.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.handlers.slide?.();
    });
    this.el.btnBoard.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.handlers.board?.();
    });

    const hold = (el, dir) => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        el.classList.add('on');
        this.handlers[dir]?.(true);
      });
      const release = () => {
        el.classList.remove('on');
        this.handlers[dir]?.(false);
      };
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('pointerleave', release);
      el.addEventListener('blur', release);
    };
    hold(this.el.btnLeft, 'left');
    hold(this.el.btnRight, 'right');

    this.flash = document.createElement('div');
    this.flash.style.cssText =
      'position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .2s ease;z-index:4;' +
      'background:radial-gradient(circle at 50% 55%, rgba(255,80,140,0) 36%, rgba(255,40,110,.6) 100%)';
    document.getElementById('app').appendChild(this.flash);
  }

  setSave(save) {
    this.save = save;
    this.refreshWallet(save.d);
  }

  /* ── layers ───────────────────────────────────────────────── */

  showLayer(el) {
    el.classList.remove('hidden');
  }

  hideLayer(el) {
    el.classList.add('hidden');
  }

  hideLoading() {
    this.hideLayer(this.el.loading);
  }

  hideTitle() {
    this.hideLayer(this.el.title);
  }

  showHud() {
    this.showLayer(this.el.hud);
  }

  hideHud() {
    this.hideLayer(this.el.hud);
  }

  hideOver() {
    this.hideLayer(this.el.over);
  }

  hidePause() {
    this.hideLayer(this.el.pause);
  }

  showPause() {
    this.renderPauseMissions();
    this.showLayer(this.el.pause);
  }

  /* ── wallet / title ───────────────────────────────────────── */

  /** Full-screen banner when the run crosses into a new realm. */
  realmShift(index, biome) {
    const el = document.getElementById('realmShift');
    if (!el || !biome) return;
    el.style.setProperty('--a', biome.grass);
    el.style.setProperty('--b', biome.crystal);
    el.querySelector('#realmShiftNum').textContent = `REALM ${index + 1}`;
    el.querySelector('#realmShiftName').textContent = biome.name;
    el.classList.remove('hidden');
    el.classList.remove('in');
    void el.offsetWidth;
    el.classList.add('in');
    clearTimeout(this.realmT);
    this.realmT = setTimeout(() => el.classList.add('hidden'), 2700);
  }

  refreshWallet(d) {
    if (!d) return;
    if (this.last.wallet) {
      const same =
        this.last.wallet.coins === d.coins &&
        this.last.wallet.blossoms === d.blossoms &&
        this.last.wallet.keys === d.keys;
      if (
        same &&
        this.last.wallet.shards === (d.shards || 0) &&
        this.last.wallet.crystals === (d.crystals || 0)
      )
        return;
    }
    this.last.wallet = {
      coins: d.coins,
      blossoms: d.blossoms,
      keys: d.keys,
      shards: d.shards || 0,
      crystals: d.crystals || 0,
    };
    const chips = `<div class="chip">${coinIcon}<span>${d.coins}</span></div>
      <div class="chip">${blossomIcon}<span>${d.blossoms}</span></div>
      <div class="chip"><span class="ico shard">⟁</span><span>${d.shards || 0}</span></div>
      <div class="chip"><span class="ico shard">❖</span><span>${d.crystals || 0}</span></div>
      <div class="chip">${keyIcon}<span>${d.keys}</span></div>`;
    this.el.titleWallet.innerHTML = chips;
    this.el.sheetWallet.innerHTML = chips;
    this.el.hudCoins.textContent = String(d.coins);
    this.el.hudBlossoms.textContent = String(d.blossoms);
  }

  setWallet(d) {
    this.last.wallet = null;
    this.refreshWallet(d);
  }

  setBest(dist, score) {
    this.el.bestDist.textContent = `${dist} m`;
    this.el.bestScore.textContent = String(score);
  }

  showTitle(state) {
    const s = state.species;
    // The plate mirrors the equipped Puffle so the label and the 3D preview always agree.
    const featured = s;
    this.featuredSpecies = featured;
    this.el.charPlate.dataset.skin = featured.id;
    this.el.charPlate.setAttribute('aria-label', `${featured.name}, ${this.save.owns('species', featured.id) ? 'owned, tap to equip' : PRICE_LABEL(featured)}`);
    this.el.titleAvatar.innerHTML = avatarMarkup(featured);
    this.el.charName.textContent = featured.name;
    this.el.charRarity.textContent = this.save.owns('species', featured.id)
      ? (featured.id === s.id ? 'EQUIPPED · TAP TO EQUIP' : 'OWNED · TAP TO EQUIP')
      : `FEATURED PUFFLE · ${PRICE_LABEL(featured)}`;
    this.el.btnGift.classList.toggle('gone', !state.gift);
    if (this.el.btnTod) {
      const tod = this.save ? (this.save.d.timeOfDay || 'day') : 'day';
      this.el.btnTod.textContent = tod.toUpperCase();
    }
    this.el.btnSeason.classList.toggle('hidden', !state.season);
    if (state.season) {
      const season = this.save ? currentSeason() : null;
      if (season) this.el.btnSeason.textContent = `${season.emoji} ${season.name.toUpperCase()}`;
    }
    this.setBest(state.best, state.bestScore);
    if (this.el.collectLine) {
      const c = this.save.completion();
      this.el.collectLine.textContent = `COLLECTION ${c.pct}% · ${c.counts.rollos}/${c.counts.rollosTotal} PUFFLES · ${c.counts.specials} SPECIALS`;
    }
    this.refreshWallet(this.save.d);
    this.showLayer(this.el.title);
  }

  /* ── panel ────────────────────────────────────────────────── */

  openPanel(tab = 'characters') {
    this.showTab(tab);
    this.showLayer(this.el.panel);
    this.handlers.panelOpened?.();
  }

  closePanel() {
    this.hideLayer(this.el.panel);
  }

  showTab(tab) {
    this.activeTab = tab;
    for (const btn of this.el.panelTabs.querySelectorAll('[data-tab]')) {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    }
    const titles = {
      characters: 'Puffle Collection',
      variants: 'Variant Gallery',
      realms: 'Biome Galleries',
      codex: 'Collection Codex',
      pets: 'Companion Team',
      trails: 'Trail Gallery',
      boards: 'Puffle Shop',
      missions: 'Daily Missions',
      leaderboard: 'Leaderboard',
      achievements: 'Achievement Gallery',
      profile: 'Player Profile',
    };
    this.el.sheetTitle.textContent = titles[tab] || 'The Hollow';
    this.renderPanel();
    this.el.panelBody.scrollTop = 0;
  }

  renderPanel() {
    if (!this.save) return;
    const d = this.save.d;
    const body = this.el.panelBody;

    if (this.activeTab === 'characters' || this.activeTab === 'shop') {
      this.renderCollection(d);
      return;
    }

    if (this.activeTab === 'variants') {
      this.renderVariants(d);
      return;
    }

    if (this.activeTab === 'profile') {
      this.renderProfile(d);
      return;
    }

    if (this.activeTab === 'realms') {
      this.renderRealms(d);
      return;
    }

    if (this.activeTab === 'codex') {
      this.renderCodex(d);
      return;
    }

    if (this.activeTab === 'pets') {
      this.renderPets(d);
      return;
    }

    if (this.activeTab === 'trails') {
      body.innerHTML = `<div class="grid">${TRAILS.map((t) => {
        const owned = d.trails.includes(t.id);
        const selected = d.selectedTrail === t.id;
        const canBuy = this.save.canAfford(t.price, t.currency);
        let cta = '';
        if (selected) cta = `<button class="cta select" disabled>SELECTED</button>`;
        else if (owned) cta = `<button class="cta owned" data-buy="trail:${t.id}">SELECT</button>`;
        else cta = `<button class="cta locked-btn" data-buy="trail:${t.id}" ${canBuy ? '' : 'disabled'}>${PRICE_LABEL(t)}</button>`;
        const dots = t.colors
          .map((c) => `<span class="dot" style="background:#${c.toString(16).padStart(6, '0')};color:#${c.toString(16).padStart(6, '0')}"></span>`)
          .join('');
        return `<div class="card ${owned ? '' : 'locked'} ${selected ? 'selected' : ''}" style="--edge:#ffb3d9;--tint:#ffe6f3">
          <span class="rarity" style="color:#c2457e">Trail</span>
          <div class="swatch" style="background:linear-gradient(135deg,#2a1838,#5b3b72)">${dots}</div>
          <div class="name">${t.name}</div>
          <div class="blurb">Leaves a ribbon of ${t.name.toLowerCase()} behind you.</div>
          ${cta}
        </div>`;
      }).join('')}</div>`;
      return;
    }

    if (this.activeTab === 'boards') {
      body.innerHTML = `<div class="grid">${BOARDS.map((b) => {
        const owned = d.boards.includes(b.id);
        const selected = d.selectedBoard === b.id;
        const canBuy = this.save.canAfford(b.price, b.currency);
        let cta = '';
        if (selected) cta = `<button class="cta select" disabled>SELECTED</button>`;
        else if (owned) cta = `<button class="cta owned" data-buy="board:${b.id}">SELECT</button>`;
        else cta = `<button class="cta locked-btn" data-buy="board:${b.id}" ${canBuy ? '' : 'disabled'}>${PRICE_LABEL(b)}</button>`;
        return `<div class="card ${owned ? '' : 'locked'} ${selected ? 'selected' : ''}" style="--edge:#c6a8ff;--tint:#f0e6ff">
          <span class="rarity" style="color:#7a52c9">Board</span>
          <div class="board-preview" style="background:linear-gradient(180deg,${b.deck},${b.rim});box-shadow:0 0 12px ${b.glow}"></div>
          <div class="name">${b.name}</div>
          <div class="blurb">Ride 12 s and shrug off one crash.</div>
          ${cta}
        </div>`;
      }).join('')}</div>`;
      return;
    }

    if (this.activeTab === 'missions') {
      const missions = d.missions || [];
      body.innerHTML =
        missions
        .map((m) => {
          const pct = Math.min(100, (m.progress / m.target) * 100);
          const reward = m.reward.coins
            ? `${m.reward.coins} coins`
            : m.reward.blossoms
            ? `${m.reward.blossoms} blossoms`
            : `${m.reward.keys} key`;
          return `<div class="mission ${m.done ? 'done' : ''}">
            <div class="m-icon">${m.done ? '✓' : '✦'}</div>
            <div class="m-body">
              <div class="m-label">${m.label}</div>
              <div class="m-bar"><i style="width:${pct}%"></i></div>
            </div>
            <div class="m-reward">${m.done ? 'CLAIMED' : reward}</div>
          </div>`;
        })
        .join('') +
      `<div class="sheet-note">Missions refresh every day. Rewards land the moment you finish one.</div>`;
      return;
    }

    if (this.activeTab === 'leaderboard') {
      const boards = d.leaderboards || [];
      var html = '<div class="leaderboard">';
      if (boards.length === 0) {
        html += '<div class="sheet-note">No runs recorded yet. Play a run to claim a spot!</div>';
      }
      for (var i = 0; i < boards.length; i++) {
        var r = boards[i];
        var species = getSpecies(r.species);
        var medal = i < 3 ? ['1st', '2nd', '3rd'][i] : ('#' + (i + 1));
        html += '<div class="lb-row ' + (i < 3 ? 'top' : '') + '">' +
          '<span class="lb-rank">' + medal + '</span>' +
          '<span class="lb-name">' + species.name + '</span>' +
          '<span class="lb-stat"><b>' + r.distance + '</b> m</span>' +
          '<span class="lb-stat"><b>' + r.score + '</b> pts</span>' +
          '</div>';
      }
      html += '</div>';
      html += '<div class="sheet-note">Top 10 runs by distance. New runs are recorded automatically.</div>';
      body.innerHTML = html;
      return;
    }

    if (this.activeTab === 'achievements') {
      var achHtml = '<div class="achievements">';
      for (var ai = 0; ai < ACHIEVEMENTS.length; ai++) {
        var ach = ACHIEVEMENTS[ai];
        var progress = this.save.achievementProgress(ach.id);
        var tier = achievementTier(ach, progress);
        var nextTarget = tier < 4 ? ach.tiers[tier + 1].target : ach.tiers[4].target;
        var pct = Math.min(100, (progress / nextTarget) * 100);
        achHtml += '<div class="ach-row ' + (tier >= 0 ? 'done' : '') + '">' +
          '<span class="ach-icon">' + ach.icon + '</span>' +
          '<div class="ach-info">' +
            '<div class="ach-name">' + ach.name + '</div>' +
            '<div class="ach-tier">' + (tier >= 0 ? ach.tiers[tier].label : 'Locked') + '</div>' +
            '<div class="ach-bar"><i style="width:' + pct + '%"></i></div>' +
            '<div class="ach-progress">' + progress + ' / ' + nextTarget + '</div>' +
          '</div>' +
        '</div>';
      }
      achHtml += '</div>';
      achHtml += '<div class="sheet-note">Complete achievements for bragging rights and milestones.</div>';
      body.innerHTML = achHtml;
      return;
    }
  }

  /* ── profile & variant galleries ───────────────────────────── */

  renderProfile(d) {
    const c = this.save.completion();
    const rows = [
      ['Highest Score', Math.max(d.bestScore || 0, d.best || 0).toLocaleString()],
      ['Total Stars Collected', (d.totalCoins || d.coins || 0).toLocaleString()],
      ['Total Runs', (d.runs || 0).toLocaleString()],
      ['Total Time Played', formatPlayTime(d.timePlayed)],
      ['Total Distance', `${Math.floor(d.totalDistance || 0).toLocaleString()} m`],
      ['Puffles Collected', `${c.counts.rollos} / ${c.counts.rollosTotal}`],
      ['Variants Collected', String(c.counts.variants)],
      ['Special Variants', `${c.counts.specials} / ${c.counts.specialsTotal}`],
      ['Trails Unlocked', `${c.counts.trails} / ${c.counts.trailsTotal}`],
      ['Biomes Discovered', `${c.counts.realms} / ${c.counts.realmsTotal}`],
      ['Achievements Earned', `${c.counts.tiers} / ${c.counts.tiersTotal}`],
    ];
    const statHtml = rows.map(([k, v]) => `<div class="profile-row"><span>${k}</span><b>${v}</b></div>`).join('');
    const groupRows = [
      ['Puffles', c.groups.rollos],
      ['Variants', c.groups.variants],
      ['Specials', c.groups.specials],
      ['Trails', c.groups.trails],
      ['Biomes', c.groups.realms],
      ['Achievements', c.groups.achievements],
    ].map(([k, v]) => `<div class="profile-group"><span>${k}</span><i><em style="width:${Math.round(v * 100)}%"></em></i><b>${Math.round(v * 100)}%</b></div>`).join('');
    const modes = [
      ['drag', 'Drag', 'Swipe left / right anywhere to steer'],
      ['arrows', 'Arrows', 'On-screen left / right buttons'],
      ['tilt', 'Tilt', 'Tilt your phone to steer'],
    ];
    const controlHtml = modes
      .map(
        ([id, label, blurb]) =>
          `<button class="control-opt ${(d.controlMode || 'drag') === id ? 'active' : ''}" data-control="${id}"><b>${label}</b><span>${blurb}</span></button>`
      )
      .join('');
    const milestones = [10, 25, 50, 75, 100]
      .map((at) => `<span class="milestone ${d.milestones?.[at] ? 'done' : ''}">${d.milestones?.[at] ? '✓' : '○'} ${at}%</span>`)
      .join('');
    this.el.panelBody.innerHTML = `
      <div class="completion-card">
        <div class="completion-head"><span>COLLECTION COMPLETE</span><b>${c.pct}%</b></div>
        <div class="completion-bar"><i style="width:${c.pct}%"></i></div>
        <div class="milestones">${milestones}</div>
      </div>
      <div class="profile-list">${statHtml}</div>
      <div class="sheet-note">Completion grows with every Puffle, variant, trail, biome and achievement.</div>
      <div class="profile-groups">${groupRows}</div>
      <div class="gallery-title">Control Style</div>
      <div class="control-opts">${controlHtml}</div>`;
  }

  renderVariants(d) {
    const owned = (id) => d.species.includes(id);
    const specials = SPECIALS.map((s) => {
      const sp = getSpecies(s.id);
      const has = owned(s.id);
      return `<div class="variant-row ${has ? 'owned' : ''}">
        <div class="pf-slot">${avatarMarkup(sp)}</div>
        <div class="variant-info"><b>${sp.name}</b><span>${RARITIES[sp.rarity].label} · ${has ? 'COLLECTED' : 'PLINKO REWARD'}</span></div>
        <span class="variant-state">${has ? '✓' : '?'}</span>
      </div>`;
    }).join('');
    const types = TYPES.map((t) => {
      const total = 14;
      const have = SPECIES.filter((s) => s.type === t.id).filter((s) => owned(s.id)).length;
      return `<div class="type-progress"><span>${t.name}</span><i><em style="width:${Math.round((have / total) * 100)}%"></em></i><b>${have}/${total}</b></div>`;
    }).join('');
    this.el.panelBody.innerHTML = `
      <div class="gallery-title">Special Variants</div>
      <div class="variant-list">${specials}</div>
      <div class="gallery-title">Variant Progress by Puffle</div>
      <div class="type-progress-list">${types}</div>
      <div class="sheet-note">Special variants drop from Plinko. Colour and rarity variants are in the Puffle Collection.</div>`;
  }

  /* ── collection book ──────────────────────────────────────── */

  card(s, d) {
    const owned = d.species.includes(s.id);
    const selected = d.selectedSpecies === s.id;
    const r = RARITIES[s.rarity];
    const inTeam = (d.team || []).includes(s.id);
    const canBuy = this.save.canAfford(s.price, s.currency);
    let cta;
    if (selected) cta = `<button class="cta select" disabled>EQUIPPED</button>`;
    else if (owned) cta = `<button class="cta owned" data-buy="species:${s.id}">EQUIP</button>`;
    else cta = `<button class="cta locked-btn" data-buy="species:${s.id}" ${canBuy ? '' : 'disabled'}>${PRICE_LABEL(s)}</button>`;
    return `<div class="card ${owned ? '' : 'locked'} ${selected ? 'selected' : ''}" style="--edge:${r.edge};--tint:${r.color}22" data-detail="${s.id}">
      <span class="rarity" style="color:${r.edge}">${r.label}${s.shiny ? ' · ' + SHINY_BY_ID[s.shiny].name : ''}</span>
      <div class="pf-slot">${avatarMarkup(s)}</div>
      <div class="name">${s.name}</div>
      <div class="blurb">${SKILLS[s.skill]?.icon || '✦'} ${s.skill}</div>
      ${inTeam ? '<span class="team-tag">TEAM</span>' : ''}
      ${cta}
    </div>`;
  }

  renderCollection(d) {
    if (this.detail) {
      this.renderDetail(d, getSpecies(this.detail));
      return;
    }
    const f = this.filter;
    let list = SPECIES;
    if (f.type !== 'all') list = list.filter((s) => s.type === f.type || s.id.includes(f.type));
    if (f.owned) list = list.filter((s) => d.species.includes(s.id));
    const shown = list.slice(0, this.limit);
    const chips = [{ id: 'all', name: 'All types' }, ...TYPES.map((t) => ({ id: t.id, name: t.name.replace(' Puffle', '') }))]
      .map((t) => `<button class="chip-btn ${f.type === t.id ? 'on' : ''}" data-filter="${t.id}">${t.name}</button>`)
      .join('');
    this.el.panelBody.innerHTML = `
      <div class="filter-row">${chips}<button class="chip-btn ${f.owned ? 'on' : ''}" data-owned="1">Owned only</button></div>
      <div class="collect-count">${list.length} puffles · ${SPECIES.length} in the collection · ${d.species.length} owned · ${this.save.completion().pct}% complete</div>
      <div class="grid">${shown.map((s) => this.card(s, d)).join('')}</div>
      ${list.length > shown.length ? `<button class="more-btn" data-more="1">SHOW MORE · ${list.length - shown.length} LEFT</button>` : ''}`;
  }

  renderDetail(d, s) {
    const owned = d.species.includes(s.id);
    const selected = d.selectedSpecies === s.id;
    const r = RARITIES[s.rarity];
    const type = TYPES.find((t) => t.id === s.type) || TYPES[0];
    const stage = stageForXp(this.save.petXp(s.id));
    const inTeam = (d.team || []).includes(s.id);
    const shinies = SHINIES.map((sh) => {
      const vid = s.special ? s.id : `${s.type}.${s.rarity}.${sh.id}`;
      const v = getSpecies(vid);
      const own = d.species.includes(vid);
      return `<button class="chip-btn ${s.shiny === sh.id ? 'on' : ''}" data-detail="${vid}">${sh.name}${own ? '' : ' · ' + v.price + 'c'}</button>`;
    }).join('');
    this.el.panelBody.innerHTML = `<div class="detail" style="--edge:${r.edge};--tint:${r.color}22">
      <button class="close-btn detail-close" data-close-detail="1">✕</button>
      <div class="detail-art">${avatarMarkup(s)}</div>
      <div class="detail-info">
        <span class="rarity" style="color:${r.edge}">${r.label} · ${type.element}</span>
        <h3>${s.name}</h3>
        <p>${s.blurb}</p>
        <div class="stat-bars">
          <div><span>Speed</span><i style="width:${Math.min(100, s.stats.speed * 62)}%"></i></div>
          <div><span>Luck</span><i style="width:${Math.min(100, s.stats.luck * 55)}%"></i></div>
          <div><span>Charm</span><i style="width:${Math.min(100, s.stats.charm * 48)}%"></i></div>
        </div>
        <div class="detail-skill">${SKILLS[s.skill]?.icon || '✦'} <b>${s.skill}</b> — ${SKILLS[s.skill]?.blurb || ''}</div>
        <div class="detail-skill">◈ <b>${ELEMENTS[s.element]?.name || 'Candy'}</b> element · beats ${(ELEMENTS[s.element]?.strong || []).map((n) => ELEMENTS[n]?.name || n).join(', ') || '—'}</div>
        <div class="detail-stage">Evolution <b>${stage.name}</b> · ${this.save.petXp(s.id)} xp</div>
        <div class="detail-actions">
          ${owned
            ? `<button class="cta ${selected ? 'select' : 'owned'}" data-buy="species:${s.id}" ${selected ? 'disabled' : ''}>${selected ? 'EQUIPPED' : 'EQUIP'}</button>
               <button class="cta ghost" data-team="${s.id}">${inTeam ? 'LEAVE TEAM' : 'ADD TO TEAM'}</button>`
            : `<button class="cta locked-btn" data-buy="species:${s.id}">${PRICE_LABEL(s)}</button>`}
        </div>
        <div class="detail-shiny">${shinies}</div>
      </div>
    </div>`;
  }

  /* ── realm portals ────────────────────────────────────────── */

  renderRealms(d) {
    const current = d.realm || 0;
    const pageSize = 50;
    const totalPages = Math.ceil(BIOMES.length / pageSize);
    this.realmPage = Math.min(this.realmPage, Math.max(0, totalPages - 1));
    const startIndex = this.realmPage * pageSize;
    const visibleBiomes = BIOMES.slice(startIndex, startIndex + pageSize);
    this.el.panelBody.innerHTML = `<div class="realm-list">${visibleBiomes.map((b, localIndex) => {
      const i = startIndex + localIndex;
      const open = i <= current;
      const clears = (d.mastery && d.mastery[b.id]) || 0;
      const boss = BOSSES[clears > 0 && b.bossAlt ? b.bossAlt : b.boss];
      return `<div class="realm-card ${open ? '' : 'locked'}" style="--a:${b.grass};--b:${b.rock};--c:${b.crystal}">
        <div class="realm-swatch"><span></span><i></i><b></b></div>
        <div class="realm-info">
          <span class="realm-idx">REALM ${i + 1}</span>
          <h3>${b.name}</h3>
          <p>${b.biome} · ${b.weather.join(' / ')}</p>
          ${b.galaxyId ? `<p>GALAXY ${b.galaxyId} · WORLD ${b.worldId.toLocaleString()} · DISH POWER ${b.dishId}</p>` : ''}
          <div class="realm-boss">${boss ? 'BOSS · ' + boss.name : 'no guardian'}${clears ? ` · CLEARED ×${clears}` : ''}</div>
        </div>
        ${open
          ? `<button class="cta ${i === (d.startRealm || 0) ? 'select' : 'owned'}" data-startrealm="${i}" ${i === (d.startRealm || 0) ? 'disabled' : ''}>${i === (d.startRealm || 0) ? 'STARTING HERE' : 'TRAVEL'}</button>`
          : `<button class="cta locked-btn" disabled>LOCKED</button>`}
      </div>`;
    }).join('')}</div>
    <div class="realm-pagination"><button class="cta ghost" data-realm-page="${Math.max(0, this.realmPage - 1)}" ${this.realmPage === 0 ? 'disabled' : ''}>PREVIOUS</button><span>PAGE ${this.realmPage + 1} / ${totalPages} · ${BIOMES.length.toLocaleString()} PLAYABLE WORLDS</span><button class="cta ghost" data-realm-page="${Math.min(totalPages - 1, this.realmPage + 1)}" ${this.realmPage >= totalPages - 1 ? 'disabled' : ''}>NEXT</button></div>
    <div class="sheet-note">Clear a realm's portal to unlock the next. Your furthest realm is Realm ${current + 1}. Galaxy portals group 100 worlds each; each world has its own course theme and dish power-up.</div>`;
  }

  /* ── codex ────────────────────────────────────────────────── */

  renderCodex(d) {
    const types = TYPES.map((t) => `<div class="codex-row" style="--c:${t.pal.b}"><b>${t.name}</b><span>${t.element} · ${t.skill}</span></div>`).join('');
    const rarities = Object.entries(RARITIES).map(([k, r]) => `<span class="rarity-pill" style="--c:${r.edge}">${r.label}<i>${r.weight}%</i></span>`).join('');
    const weather = Object.entries(WEATHERS).map(([n, w]) => `<span class="rarity-pill" style="--c:${w.color}">${w.icon} ${n}</span>`).join('');
    const bosses = Object.values(BOSSES).map((b) => `<span class="rarity-pill" style="--c:${b.color}">☠ ${b.name}</span>`).join('');
    const skills = Object.entries(SKILLS).map(([n, s]) => `<div class="codex-row"><b>${s.icon} ${n}</b><span>${s.blurb}</span></div>`).join('');
    const stages = STAGES.map((s) => `<span class="rarity-pill" style="--c:#bfa8ff">${s.name} · ${s.xp}xp</span>`).join('');
    const curr = CURRENCIES.map((c) => `<span class="rarity-pill" style="--c:${c.color}">${c.icon} ${c.name}</span>`).join('');
    const elements = Object.entries(ELEMENTS)
      .map(([id, e]) => `<div class="codex-row" style="--c:${e.color}"><b>${e.name}</b><span>beats ${e.strong.map((n) => ELEMENTS[n]?.name || n).join(', ')} · loses to ${e.weak.map((n) => ELEMENTS[n]?.name || n).join(', ')}</span></div>`)
      .join('');
    this.el.panelBody.innerHTML = `
      <h4 class="codex-h">Elements</h4><div class="codex-grid">${elements}</div>
      <h4 class="codex-h">Puffle types</h4><div class="codex-grid">${types}</div>
      <h4 class="codex-h">Rarities</h4><div class="codex-pills">${rarities}</div>
      <h4 class="codex-h">Weather</h4><div class="codex-pills">${weather}</div>
      <h4 class="codex-h">Bosses</h4><div class="codex-pills">${bosses}</div>
      <h4 class="codex-h">Evolution</h4><div class="codex-pills">${stages}</div>
      <h4 class="codex-h">Skills</h4><div class="codex-grid">${skills}</div>
      <h4 class="codex-h">Collectibles</h4><div class="codex-pills">${curr}</div>
      <h4 class="codex-h">Millionfold Bloodline Scanner</h4>
      <p class="sheet-note">Look up any of the 1,000,000 procedural Puffle bloodlines by stable number. The same number always creates the same Puffle.</p>
      <div class="codex-row"><input id="cosmosBloodlineId" type="number" min="1" max="1000000" value="1" inputmode="numeric" aria-label="Puffle bloodline number"><button class="cta" data-cosmos-bloodline>DISCOVER PUFFLE</button></div>`;
  }

  /* ── companion team ───────────────────────────────────────── */

  renderPets(d) {
    const team = d.team || [];
    const slots = Array.from({ length: 5 }, (_, i) => {
      const id = team[i];
      if (!id) return `<div class="pet-slot empty"><span>+</span><small>empty</small></div>`;
      const s = getSpecies(id);
      const stage = stageForXp(this.save.petXp(id));
      return `<div class="pet-slot" style="--edge:${RARITIES[s.rarity].edge}">
        <div class="pf-slot">${avatarMarkup(s)}</div>
        <b>${stage.name}</b>
        <small>${this.save.petXp(id)} xp</small>
        <button class="cta ghost mini" data-team="${id}">REMOVE</button>
      </div>`;
    }).join('');
    const owned = d.species.slice(0, 60).map((id) => {
      const s = getSpecies(id);
      const inTeam = team.includes(id);
      return `<button class="chip-btn ${inTeam ? 'on' : ''}" data-team="${id}">${s.name}</button>`;
    }).join('');
    this.el.panelBody.innerHTML = `<div class="pet-slots">${slots}</div>
      <div class="sheet-note">5 active companions fight alongside you · 20 reserve slots · they orbit, boost pickups and evolve as they travel.</div>
      <h4 class="codex-h">Reserve</h4>
      <div class="filter-row">${owned}</div>`;
  }

  setMissions() {
    if (this.activeTab === 'missions' && !this.el.panel.classList.contains('hidden')) this.renderPanel();
    this.renderPauseMissions();
  }

  renderPauseMissions() {
    if (!this.save) return;
    const list = this.save.d.missions || [];
    this.el.pauseMissions.innerHTML = list
      .map(
        (m) =>
          `<div class="row"><span>${m.done ? '✓ ' : ''}${m.label}</span><b>${Math.min(m.progress, m.target)}/${m.target}</b></div>`
      )
      .join('');
  }

  /* ── HUD ──────────────────────────────────────────────────── */

  buildHearts(n) {
    this.el.hearts.innerHTML = Array.from(
      { length: n },
      () => `<svg viewBox="0 0 24 24"><path d="${HEART_PATH}"/></svg>`
    ).join('');
    this.heartEls = [...this.el.hearts.querySelectorAll('svg')];
  }

  resetCounters() {
    this.last = { ...this.last, hearts: -1, score: -1, dist: -1, mult: -1, coins: -1, blossoms: -1, board: '' };
    this.powerEls.clear();
    this.el.powers.innerHTML = '';
  }

  setHearts(n) {
    if (n === this.last.hearts) return;
    this.last.hearts = n;
    this.heartEls.forEach((h, i) => h.classList.toggle('off', i >= n));
  }

  setHud(v) {
    this.setHearts(v.hearts);
    if (v.score !== this.last.score) {
      this.last.score = v.score;
      this.el.score.textContent = String(v.score);
    }
    if (v.dist !== this.last.dist) {
      this.last.dist = v.dist;
      this.el.dist.textContent = String(v.dist);
    }
    if (v.coins !== this.last.coins) {
      this.last.coins = v.coins;
      this.el.hudCoins.textContent = String(v.coins);
    }
    if (v.blossoms !== this.last.blossoms) {
      this.last.blossoms = v.blossoms;
      this.el.hudBlossoms.textContent = String(v.blossoms);
    }
    if (v.mult !== this.last.mult) {
      this.last.mult = v.mult;
      this.el.mult.textContent = `x${v.mult}`;
      if (v.mult > 1) {
        this.el.mult.classList.add('up');
        setTimeout(() => this.el.mult.classList.remove('up'), 180);
      }
    }
    if (v.board && v.board !== this.last.board) {
      this.last.board = v.board;
      this.el.btnBoard.classList.toggle('used', v.board === 'used');
      this.el.btnBoard.classList.toggle('using', v.board === 'active');
    }
    if (v.powers) this.setPowers(v.powers);
  }

  setPowers(power) {
    for (const [kind, value] of Object.entries(power)) {
      if (!POWERUPS[kind] || kind === 'berry') continue;
      let node = this.powerEls.get(kind);
      if (value <= 0) {
        if (node) {
          node.remove();
          this.powerEls.delete(kind);
        }
        continue;
      }
      if (!node) {
        const def = POWERUPS[kind];
        node = document.createElement('div');
        node.className = 'power';
        node.style.setProperty('--c', def.color);
        node.innerHTML = `<span class="pip">${def.icon}</span><span>${def.name.split(' ')[1] || def.name}</span><span class="bar"><i></i></span>`;
        this.el.powers.appendChild(node);
        this.powerEls.set(kind, node);
      }
      const bar = node.querySelector('.bar i');
      bar.style.width = `${Math.max(0, Math.min(1, value / POWERUPS[kind].duration)) * 100}%`;
    }
  }

  toast(text, tone = '') {
    const t = this.el.toast;
    t.textContent = text;
    t.className = `toast ${tone}`;
    void t.offsetWidth;
    t.classList.add('show');
  }

  flashDamage() {
    this.flash.style.opacity = '1';
    setTimeout(() => {
      this.flash.style.opacity = '0';
    }, 130);
  }

  /* ── results ──────────────────────────────────────────────── */

  showOver({ distance, blossoms, coins, score, gates, newBest, revive, keys, deathReason }) {
    this.el.overTitle.textContent = deathReason === 'fall' ? 'GAME OVER' : newBest ? 'New best!' : 'Run ended';
    this.el.overSub.textContent = deathReason === 'fall' ? 'You fell off the cliff!' : newBest ? 'the hollow remembers you' : 'petals for the next run';
    this.el.rDist.textContent = `${distance} m`;
    this.el.rBlossoms.textContent = String(blossoms);
    this.el.rCoins.textContent = String(coins);
    this.el.rScore.textContent = String(score);
    this.el.gateLine.textContent = `${gates} Hollow Gate${gates === 1 ? '' : 's'} passed`;
    this.el.btnRevive.classList.toggle('hidden', !revive);
    this.el.reviveKeys.textContent = String(keys || 1);
    this.showLayer(this.el.over);
  }
}

