/* Armyverse procedural cosmos: one million collectible Puffle bloodlines,
 * 100 galaxies, 10,000 worlds and 400 edible power-ups. All IDs are stable;
 * entries are generated on demand so the mobile game never allocates a million rows.
 */
export const COSMOS_COUNTS = Object.freeze({ bloodlines: 1000000, galaxies: 100, worlds: 10000, dishes: 400, worldsPerGalaxy: 100 });
const STEMS = ['Star','Moon','Nova','Void','Frost','Ember','Tide','Grove','Storm','Prism'];
const A = ['', 'a','ion','is','yx','ora','ine','ath','ul','eth'];
const B = ['en','ar','um','elle','oth','ix','une','ael','ys','or'];
const C = ['ic','al','ine','or','ara','eon','ith','us','ym','ath'];
const ELEMENTS = ['star','moon','crystal','void','frost','ember','tide','grove','storm','prism'];
const DISH_BASES = ['Moonberry','Starfruit','Crystal','Ember','Tide','Grove','Storm','Prism','Void','Nova','Honey','Frost','Solar','Lunar','Comet','Dusk','Dawn','Mist','Coral','Amber'];
const DISH_STYLES = ['Tart','Pie','Stew','Sorbet','Broth','Cake','Roll','Jam','Fizz','Latte','Pudding','Skewer','Bun','Cream','Tea','Crisp','Muffin','Soup','Gelato','Toast'];
const DISH_KINDS = ['meal','drink','snack'];
const POWER_EFFECTS = ['magnet','shield','boost','freeze','spring','glide','dash','collector','rainbowDash','doubleRewards'];
const COLORS = ['#ffd75e','#b39dff','#8fe4f0','#8fd98f','#ff9ec4','#ff8a5c','#5aa9e6','#c6a8ff','#dfe9ff','#fff6c9'];
const hash = (n) => { let x = (Number(n) >>> 0) || 1; x ^= x >>> 16; x = Math.imul(x,0x7feb352d); x ^= x >>> 15; x = Math.imul(x,0x846ca68b); return (x ^ (x >>> 16)) >>> 0; };
const index = (id,total) => (Math.max(1,Math.floor(Number(id)||1))-1)%total;
const tokens = (suffixes) => STEMS.flatMap(stem => suffixes.map(s => stem+s));
const TA=tokens(A), TB=tokens(B), TC=tokens(C);
export function cosmosBloodline(id) {
  const n=index(id,COSMOS_COUNTS.bloodlines), seed=hash(n+1), element=ELEMENTS[n%ELEMENTS.length];
  const name=[TA[n%100],TB[Math.floor(n/100)%100],TC[Math.floor(n/10000)%100]].join(' ');
  const rarity=['common','uncommon','rare','epic','legendary','mythic','ancient','divine','cosmic','celestial'][seed%10];
  const c=COLORS[seed%COLORS.length], a=COLORS[(seed>>>5)%COLORS.length];
  return { id:'cosmos.'+(n+1), bloodlineId:n+1, name, element, rarity, body:[c,a], fluff:c, belly:'#fff0f6', cheek:'#ffb3c9', iris:COLORS[(seed>>>9)%COLORS.length], crystal:a, aura:a, accessory:['crystal','crown','star','halo','leaf','comet'][seed%6], price:0, currency:'coins', starter:true, stats:{speed:1.05,luck:1.05,charm:1.05}, skill:['Nova Burst','Gravity Warp','Starbeam','Tide Surge','Prism Ward'][seed%5], rainbow:seed%97===0, familyId:n+1, modelFamilyId:(n%300)+1, galaxyId:Math.floor(n/10000)+1, worldId:Math.floor(n/100)+1 };
}
export function cosmosGalaxy(id) {
  const n=index(id,100), name=TA[n]+' Spiral', element=ELEMENTS[n%ELEMENTS.length];
  return { id:n+1, name, element, worldStart:n*100+1, worldEnd:(n+1)*100, color:COLORS[n%COLORS.length], powerEffect:POWER_EFFECTS[n%POWER_EFFECTS.length] };
}
export function cosmosWorld(id) {
  const n=index(id,10000), galaxy=cosmosGalaxy(Math.floor(n/100)+1), base=DISH_BASES[n%20];
  return { id:n+1, name:TB[n%100]+' '+['Reach','Deep','Haven','Drift','Cradle'][n%5], galaxyId:galaxy.id, galaxy:galaxy.name, element:ELEMENTS[n%10], level:n+1, meal:base+' '+DISH_STYLES[(n*3)%20], dishId:(n%400)+1 };
}
export function cosmosDish(id) {
  const n=index(id,400), world=cosmosWorld((n*37)+1), kind=DISH_KINDS[n%3];
  return { id:n+1, name:DISH_BASES[n%20]+' '+DISH_STYLES[Math.floor(n/20)%20], kind, worldId:world.id, world:world.name, galaxy:world.galaxy, effect:POWER_EFFECTS[n%POWER_EFFECTS.length], duration:6+(n%7), potency:1+(n%4) };
}
export function cosmosPowerUpForWorld(worldId) { const w=cosmosWorld(worldId); return cosmosDish(w.dishId); }
export function cosmosWorldBiome(id) {
  const w = cosmosWorld(id), g = cosmosGalaxy(w.galaxyId);
  const palettes = [
    {grass:'#7ee04e',grassAlt:'#6bd23f',dirt:'#c98a62',rock:'#ff9ecf',rockDark:'#e0709f',leaf:'#58d84a',leafDark:'#3fbf3d',blossom:'#ff9ecf',crystal:'#ffd36e',sky:'#ffd6ea',fog:'#ffe0f0'},
    {grass:'#b6e84a',grassAlt:'#9fd83a',dirt:'#6a7a3a',rock:'#8fae4a',rockDark:'#5f7a2a',leaf:'#c6ff4a',leafDark:'#8fbf2a',blossom:'#e0ff7a',crystal:'#c6ff4a',sky:'#dfffc4',fog:'#d2f0b0'},
    {grass:'#7ef0d6',grassAlt:'#63e0c6',dirt:'#6a7ac0',rock:'#8fa8e8',rockDark:'#5f78c0',leaf:'#7ee8d8',leafDark:'#5fc0b8',blossom:'#c6fff6',crystal:'#8ff0ff',sky:'#d8f6ff',fog:'#c6ecff'},
    {grass:'#dff6ff',grassAlt:'#c6ecff',dirt:'#9fb8d6',rock:'#b0cbe8',rockDark:'#8aa4c8',leaf:'#d8f4ff',leafDark:'#a8d0e8',blossom:'#ffffff',crystal:'#a8f0ff',sky:'#eaf8ff',fog:'#d8eefc'}
  ];
  const p = palettes[index(w.galaxyId,4)];
  return { id:'cosmos-world-'+String(w.id).padStart(5,'0'), name:w.name, biome:g.name+' · '+w.element+' world', blurb:'Galaxy '+g.id+' · World '+w.id+' · generated portal stage', weather:['Starfall','Aurora Winds','Cosmic Rain'], boss:'', ...p, galaxyId:g.id, worldId:w.id, dishId:w.dishId };
}

export function cosmosGalaxyBiome(id) {
  const g=cosmosGalaxy(id), palette=COLORS[index(id,10)];
  const palettes=[
    ['#7ee04e','#6bd23f','#c98a62','#ff9ecf','#e0709f','#58d84a','#3fbf3d','#ffd6ea','#ffd36e','#ffd6ea','#ffe0f0'],
    ['#b6e84a','#9fd83a','#6a7a3a','#8fae4a','#5f7a2a','#c6ff4a','#8fbf2a','#e0ff7a','#c6ff4a','#dfffc4','#d2f0b0'],
    ['#7ef0d6','#63e0c6','#6a7ac0','#8fa8e8','#5f78c0','#7ee8d8','#5fc0b8','#c6fff6','#8ff0ff','#d8f6ff','#c6ecff'],
    ['#dff6ff','#c6ecff','#9fb8d6','#b0cbe8','#8aa4c8','#d8f4ff','#a8d0e8','#ffffff','#a8f0ff','#eaf8ff','#d8eefc']
  ];
  const p=palettes[index(id,4)];
  return { id:'galaxy-'+g.id, name:g.name, biome:g.element+' galaxy', blurb:'Explore 100 generated worlds across this galaxy.', weather:['Starfall','Aurora Winds','Cosmic Rain'], boss:'', grass:p[0],grassAlt:p[1],dirt:p[2],rock:p[3],rockDark:p[4],leaf:p[5],leafDark:p[6],blossom:p[7],crystal:p[8],sky:p[9],fog:p[10],galaxyId:g.id,worldStart:g.worldStart,worldEnd:g.worldEnd };
}
