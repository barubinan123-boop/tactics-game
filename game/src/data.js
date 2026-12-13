// Emberfall Tactics — classes, terrain and the three missions of the Ember War.
export const COLS = 12, ROWS = 10, TILE = 64;

export const TERRAIN = {
  '.': { name: 'Embergrass', cost: 1, def: 0, avo: 0,  col: '#7fa653', col2: '#74984a' },
  'R': { name: "Old King's Road", cost: 1, def: 0, avo: 0, col: '#c9a86a', col2: '#bfa05f' },
  'F': { name: 'Cinderwood', cost: 2, def: 1, avo: 20, col: '#3e6b34', col2: '#35602c' },
  'H': { name: 'Ashen Hill', cost: 2, def: 2, avo: 10, col: '#a98a5a', col2: '#9c7d50' },
  '~': { name: 'River Sarn', cost: 99, def: 0, avo: 0, col: '#3d7ea6', col2: '#35718f' },
  'B': { name: 'Stone Bridge', cost: 1, def: 0, avo: 0, col: '#9a8f7d', col2: '#8d8271' },
  'V': { name: 'Village', cost: 1, def: 1, avo: 10, heal: 4, col: '#c2a15c', col2: '#b3924f' },
  'T': { name: 'Fortress', cost: 1, def: 3, avo: 15, heal: 3, col: '#8d8578', col2: '#7e7668' },
};

// Weapon triangle: sword > axe > lance > sword. Bow, tome, dagger, staff are neutral.
export const BEATS = { sword: 'axe', axe: 'lance', lance: 'sword' };

export const CLASSES = {
  knight:   { label: 'Knight',   icon: '♞', weapon: 'sword',  move: 4, range: [1, 1], hp: 30, atk: 11, def: 7, spd: 5, skl: 8,  col: '#2f6fb4', ability: 'Bulwark: +2 DEF beside an ally.' },
  cavalier: { label: 'Cavalier', icon: '♜', weapon: 'lance',  move: 6, range: [1, 1], hp: 27, atk: 10, def: 5, spd: 9, skl: 7,  col: '#7a4fb0', ability: 'Charge: +3 damage after moving 4+ tiles.' },
  archer:   { label: 'Archer',   icon: '➶', weapon: 'bow',    move: 4, range: [2, 3], hp: 22, atk: 10, def: 3, spd: 8, skl: 11, col: '#3f9e57', ability: 'Longshot: +15 hit from a hill.' },
  mage:     { label: 'Pyromancer', icon: '✦', weapon: 'tome', move: 4, range: [1, 2], hp: 20, atk: 13, def: 2, spd: 7, skl: 9,  col: '#d96a1e', ability: 'Emberburst: ignores half of DEF.' },
  rogue:    { label: 'Rogue',    icon: '🗡', weapon: 'dagger', move: 5, range: [1, 1], hp: 23, atk: 9,  def: 3, spd: 12, skl: 12, col: '#4a4a55', ability: 'Backstab: +25 crit flanking with an ally.' },
  cleric:   { label: 'Cleric',   icon: '✚', weapon: 'staff',  move: 4, range: [1, 2], hp: 21, atk: 6,  def: 3, spd: 8, skl: 8,  col: '#d9b23a', ability: 'Mend: heal an ally for 12 HP (Heal button).', heals: true },
  brute:    { label: 'Ash Brute', icon: '♟', weapon: 'axe',   move: 4, range: [1, 1], hp: 32, atk: 12, def: 4, spd: 4, skl: 6,  col: '#a63a2e', ability: 'Reckless: +2 ATK, -10 hit.' },
  lancer:   { label: 'Dusk Lancer', icon: '♝', weapon: 'lance', move: 5, range: [1, 1], hp: 26, atk: 10, def: 5, spd: 7, skl: 8, col: '#8a3a4a', ability: 'Holds the line at bridges and gates.' },
  hexer:    { label: 'Hexer',    icon: '☾', weapon: 'tome',   move: 4, range: [1, 2], hp: 19, atk: 12, def: 2, spd: 6, skl: 9,  col: '#6a2a6a', ability: 'Cinder hex: burns for 2 at turn start.' },
  raider:   { label: 'Raider',   icon: '♞', weapon: 'sword',  move: 6, range: [1, 1], hp: 25, atk: 10, def: 4, spd: 10, skl: 8, col: '#b04a2a', ability: 'Fast rider; hunts your back line.' },
  bowman:   { label: 'Ash Bowman', icon: '➶', weapon: 'bow',  move: 4, range: [2, 3], hp: 21, atk: 9,  def: 3, spd: 8, skl: 10, col: '#7a5a2a', ability: 'Shoots over the river.' },
  warlord:  { label: 'Ember Warlord', icon: '♛', weapon: 'axe', move: 5, range: [1, 1], hp: 44, atk: 15, def: 8, spd: 8, skl: 11, col: '#7a1a12', ability: 'Boss: counterattacks twice as hard. Slay him!' },
};

// The six heroes of the Ember Company — same roster all campaign, wounds carry the story.
export const HEROES = [
  { cls: 'knight',   name: 'Kael',   title: 'Captain of the Ember Company' },
  { cls: 'cavalier', name: 'Thorne', title: 'Lancer of the Long Road' },
  { cls: 'archer',   name: 'Mira',   title: 'Eagle of Brindle Ford' },
  { cls: 'mage',     name: 'Sera',   title: 'Last Pyromancer of Vess' },
  { cls: 'rogue',    name: 'Wren',   title: 'Knife in the Cinderwood' },
  { cls: 'cleric',   name: 'Odette', title: 'Sister of the Dawn Bell' },
];

export const MISSIONS = [
  {
    name: 'Ashes of Brindle Ford', turnLimit: 12,
    objective: 'Rout the raiders — defeat all 7 enemies',
    bonus: 'Keep every hero standing',
    intro: 'Raiders burned the mill at dawn. Kael holds the bridge; Mira watches from the hill.',
    map: [
      '..FF...~~.FF',
      '.FFF.H.~~...',
      '..F..H.~~.V.',
      '....RRBRR...',
      '.V..R.~~..F.',
      '....R.~~.FF.',
      '..H.R.~~....',
      '.HH.RR~~.H..',
      '....R.~~....',
      '..F.R...FF..',
    ],
    labels: [ { x: 1, y: 4, t: 'Brindle' }, { x: 9, y: 2, t: 'Millow' }, { x: 6, y: 3, t: 'Sarn Bridge' }, { x: 2, y: 0, t: 'Cinderwood' } ],
    heroes: [ [4, 3], [3, 5], [5, 1], [2, 6], [5, 5], [3, 3] ],
    enemies: [
      { cls: 'brute',  name: 'Ghor',    x: 8, y: 3 },
      { cls: 'lancer', name: 'Vex',     x: 9, y: 4 },
      { cls: 'bowman', name: 'Skit',    x: 10, y: 2 },
      { cls: 'raider', name: 'Marr',    x: 9, y: 7 },
      { cls: 'brute',  name: 'Ullo',    x: 8, y: 6 },
      { cls: 'hexer',  name: 'Nyssa',   x: 10, y: 5 },
      { cls: 'lancer', name: 'Captain Rook', x: 10, y: 3, hp: 34, atk: 12 },
    ],
  },
  {
    name: 'The Drowned Chapel', turnLimit: 14,
    objective: 'Seize the chapel fort (T) or rout all 8 enemies',
    bonus: 'Win by turn 10 for a dawn bonus',
    intro: 'Floodwater took the chapel road. Hexers ring the bell backwards — silence them.',
    seize: { x: 10, y: 1 },
    map: [
      '.FF....~~.FT',
      '..F.H..~~.V.',
      '....H.RR....',
      '.V..RR~~.FF.',
      '....R.~~....',
      '.HH.R.BB.F..',
      '.H..R.~~..V.',
      '....RR~~....',
      '..F...~~.HH.',
      '.FF..H...F..',
    ],
    labels: [ { x: 10, y: 0, t: 'Drowned Chapel' }, { x: 1, y: 3, t: 'Low Fen' }, { x: 8, y: 5, t: 'Bell Causeway' } ],
    heroes: [ [3, 4], [2, 6], [4, 2], [3, 7], [4, 5], [2, 4] ],
    enemies: [
      { cls: 'hexer',  name: 'Mother Vail', x: 10, y: 2, hp: 26, atk: 14 },
      { cls: 'lancer', name: 'Pell',    x: 9, y: 3 },
      { cls: 'bowman', name: 'Ivo',     x: 11, y: 4 },
      { cls: 'brute',  name: 'Hask',    x: 8, y: 5 },
      { cls: 'raider', name: 'Fenwick', x: 9, y: 8 },
      { cls: 'hexer',  name: 'Cinder',  x: 8, y: 2 },
      { cls: 'brute',  name: 'Boro',    x: 10, y: 6 },
      { cls: 'lancer', name: 'Sable',   x: 11, y: 7 },
    ],
  },
  {
    name: 'Emberfall Keep', turnLimit: 16,
    objective: 'Slay Warlord Kharzun on his throne-fort',
    bonus: 'Defeat all 9 of the garrison',
    intro: 'Kharzun lit the sky over Emberfall. Tonight the Company takes the keep back.',
    boss: 'Warlord Kharzun',
    map: [
      'FF...HH..TTT',
      'F..H....HTTT',
      '...RRRRR....',
      '.V.R.FF.R.F.',
      '...R.FF.R...',
      '.H.R....R.H.',
      '.HH.RR.RR...',
      '....R..R.V..',
      '..F.R..R....',
      '.FF.RR......',
    ],
    labels: [ { x: 9, y: 0, t: 'Emberfall Keep' }, { x: 1, y: 3, t: 'Thornwick' }, { x: 5, y: 2, t: 'Ember Road' } ],
    heroes: [ [4, 8], [3, 6], [5, 9], [3, 8], [6, 7], [4, 9] ],
    enemies: [
      { cls: 'warlord', name: 'Warlord Kharzun', x: 10, y: 1 },
      { cls: 'lancer',  name: 'Gatewarden Osk',  x: 8, y: 2 },
      { cls: 'bowman',  name: 'Yara',    x: 11, y: 3 },
      { cls: 'hexer',   name: 'Ashmother', x: 9, y: 0, hp: 24 },
      { cls: 'brute',   name: 'Durg',    x: 7, y: 4 },
      { cls: 'raider',  name: 'Vandal',  x: 8, y: 6 },
      { cls: 'lancer',  name: 'Mireille', x: 10, y: 5 },
      { cls: 'bowman',  name: 'Tommas',  x: 6, y: 3 },
      { cls: 'brute',   name: 'Karg',    x: 9, y: 7 },
    ],
  },
];
