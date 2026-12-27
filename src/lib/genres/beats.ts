import {
  BACKBEAT,
  EIGHTHS,
  EVERY_BEAT,
  EVERY_OTHER_BAR,
  HALF_TIME,
  OFFBEATS,
  SIXTEENTHS,
  SKIPPING,
  SOFT_BACKBEAT,
  type Beat,
} from './genre.ts'

/**
 * Beats of all kinds. Backing tracks share them, and anyone can put one under any genre. Links hold their names, so
 * those have to stay the same.
 */
export const BEAT_GROUPS = {
  'Hip hop': {
    boombap: {
      name: 'Boom bap',
      about: 'Hard kicks and snares that lean back, as on records from the nineties.',
      drums: {
        kick: 'X......x..X..... X..x...x.xX.....',
        snare: '....X.......X..o ....X..o....X..o',
        hat: 'x.x.x.x.x.x.xox. x.x.x.xox.x.x.x.',
      },
      fill: { kick: 'X......x..X.X...', snare: '....X.......X.xX', crash: 'x.......x.......' },
      swing: 0.3,
    },
    trap: {
      name: 'Trap',
      about: 'A slow clap under hi-hats that rattle.',
      drums: {
        kick: 'X......x..X..... X.....x...x.....',
        clap: HALF_TIME,
        hat: 'x.x.x.2.x.x.x.22 x.x.3.x.x.x.2222',
        open: '......x......... ................',
      },
      fill: { hat: 'x.x.2.x.22223333', snare: '........X...x.xX' },
    },
    drill: {
      name: 'Drill',
      about: 'Hi-hats in threes, and a second snare that comes late.',
      drums: {
        kick: 'X.....x...x..... X..x......x.....',
        snare: '........X....... ............X...',
        clap: '........X....... ............X...',
        hat: 'x..x..x.x..x..x. x..x..3.x..x..22',
      },
      fill: { snare: '........X..X..XX', hat: 'x..x..3.2.2.3333' },
    },
    westcoast: {
      name: 'West Coast',
      about: 'A relaxed kick that skips along, made for driving.',
      drums: {
        kick: 'X..X......X..x.. X..X..x...X.....',
        snare: BACKBEAT,
        clap: BACKBEAT,
        hat: 'x.xox.xox.xox.xo',
      },
      fill: { kick: 'X..X..x...X..xX.', open: '..............x.' },
      swing: 0.14,
    },
    phonk: {
      name: 'Phonk',
      about: 'A busy kick with an open hi-hat between the beats.',
      drums: { kick: 'X..x..X...X..x..', clap: BACKBEAT, hat: 'x.x.x.x.x.x.x.22', open: OFFBEATS },
      fill: { clap: '....X.......XxXx', crash: 'x.......x.......' },
    },
    electro: {
      name: 'Old school',
      about: 'A drum machine from the early eighties.',
      drums: {
        kick: 'X.....X...X..... X..x..X...X.....',
        snare: BACKBEAT,
        hat: SKIPPING,
        open: '..............x.',
        clap: '....X.......X..x',
      },
      fill: { tom: '......x.x.xx.xx.', crash: 'x.......x.......' },
    },
    lofi: {
      name: 'Lo-fi',
      about: 'A lazy, dusty beat that drags a little.',
      drums: {
        kick: 'X......x..X..... X..x......X...o.',
        snare: '....X.......X..o',
        hat: 'x.x.x.x.x.xox.x.',
      },
      fill: { snare: '....X..o....X.oo', hat: 'x.x.x.x.x.x.....' },
      swing: 0.32,
    },
  },
  Dance: {
    house: {
      name: 'House',
      about: 'A kick on every beat, a clap on every other one and open hi-hats in between.',
      drums: { kick: EVERY_BEAT, clap: BACKBEAT, open: OFFBEATS, hat: 'o.ooo.ooo.ooo.oo' },
      fill: { kick: 'X...X...X.......', clap: '....X.......X.xX' },
      swing: 0.08,
    },
    techno: {
      name: 'Techno',
      about: 'A kick on every beat that never lets go.',
      drums: { kick: EVERY_BEAT, open: OFFBEATS, clap: SOFT_BACKBEAT, hat: 'ooxoooxoooxoooxo' },
      fill: { kick: 'X...X...X.......', tom: '..........x.xx.x' },
    },
    disco: {
      name: 'Disco',
      about: 'A kick on every beat under busy hi-hats, as in the seventies.',
      drums: { kick: EVERY_BEAT, snare: BACKBEAT, hat: 'xx.xxx.xxx.xxx.x', open: OFFBEATS },
      fill: { snare: '....X...x.x.XxXx' },
    },
    garage: {
      name: 'UK garage',
      about: 'A kick that skips and hi-hats that shuffle.',
      drums: {
        kick: 'X.........X..... X......x..X.....',
        snare: BACKBEAT,
        hat: 'x.xx.xx.x.xx.xxo',
        rim: '.......o.o.....o',
      },
      fill: { snare: '....X..o.oX.X.xX' },
      swing: 0.3,
    },
    tribal: {
      name: 'Tribal house',
      about: 'Rolling hand drums over a kick on every beat.',
      drums: {
        kick: EVERY_BEAT,
        tom: '..x..x.x..x..xx.',
        rim: 'x..x..x...x.x...',
        shaker: 'oxoxoxoxoxoxoxox',
      },
      fill: { tom: 'x.xxx.xxx.xxxxxx' },
      swing: 0.08,
    },
    drumandbass: {
      name: 'Drum & bass',
      about: 'Two kicks and two snares, with quiet hits in between. Made to be fast.',
      drums: {
        kick: 'X.........X..... X.....x...X.....',
        snare: '....X..o.o..X..o',
        hat: 'x.x.x.x.x.x.x.xo',
      },
      fill: { snare: '....X..o.oX.XxXX', open: '........x.......' },
    },
    jungle: {
      name: 'Jungle',
      about: 'An old drum break, cut up and put back in another order.',
      drums: {
        kick: 'X.X.......XX.... X.X.......X.....',
        snare: '....X..o.o..X..o .o..X..o.o....X.',
        hat: EIGHTHS,
      },
      fill: { snare: '....X..2.oX.X.34', kick: 'X.X.............' },
    },
    dubstep: {
      name: 'Dubstep',
      about: 'One big snare in every bar, and a lot of room around it.',
      drums: { kick: 'X.....x...x.....', snare: HALF_TIME, hat: 'x.x.x.x.x.x.x.xx' },
      fill: { snare: '........X.....XX' },
    },
    jerseyclub: {
      name: 'Jersey club',
      about: 'Five kicks that stumble through the bar.',
      drums: { kick: 'X...X...X..X..X.', clap: BACKBEAT, open: OFFBEATS },
      fill: { clap: '....X.......X.XX' },
    },
    breakbeat: {
      name: 'Breakbeat',
      about: 'A hard drum break, as on dance records from the nineties.',
      drums: { kick: 'X.....XX..X..... X.X....X..X..X..', snare: '....X..o.o..X..o', hat: EIGHTHS },
      fill: { snare: '....X..o.oX.X.xX' },
    },
    amapiano: {
      name: 'Amapiano',
      about: 'Shakers and a deep log drum that answers them, from South Africa.',
      drums: {
        kick: 'x...x...x...x...',
        tom: '...X..X....X..X. ...X..X.X..X.XX.',
        shaker: 'xoxxxoxxxoxxxoxx',
        rim: '......x......x..',
      },
    },
  },
  'Funk and soul': {
    funk: {
      name: 'Funk',
      about: 'Everything lands on the one, with quiet snares in between.',
      drums: {
        kick: 'X.X...X...X..X..',
        snare: '....X..o.o.oX..o',
        hat: 'xxxxxxx.xxxxx.xx',
        open: '.......x.....x..',
      },
      fill: { kick: 'X.X...x...X.....', snare: '....X..o.oX.XxxX' },
      swing: 0.12,
    },
    soulclap: {
      name: 'Soul',
      about: 'A snare on every beat, as on sixties soul records.',
      drums: { kick: 'X..xX...X..xX...', snare: EVERY_BEAT, shaker: OFFBEATS },
      fill: { snare: 'X...X...X.X.XXXX' },
    },
    gogo: {
      name: 'Go-go',
      about: 'A swinging party beat full of congas, from Washington.',
      drums: {
        kick: 'X..x..X...x.x...',
        snare: BACKBEAT,
        tom: '..x..xx.x.x..xx.',
        open: 'x...x.x.x...x.x.',
      },
      fill: { tom: 'x.xxx.xx.xx.xxxx' },
      swing: 0.3,
    },
    newjack: {
      name: 'New jack swing',
      about: 'Quick, swinging hi-hats over a hard beat.',
      drums: {
        kick: 'X..x..x...X.x...',
        snare: '....X.......X..x',
        hat: SIXTEENTHS,
        clap: SOFT_BACKBEAT,
      },
      fill: { snare: '....X..x.xX.XxXX' },
      swing: 0.3,
    },
    slowjam: {
      name: 'Slow jam',
      about: 'A slow, smooth beat with a clap.',
      drums: { kick: 'X......x..X.....', clap: BACKBEAT, hat: 'x.xxx.x.x.xxx.xx' },
      fill: { clap: '....X.......X..X' },
      swing: 0.12,
    },
    gospel: {
      name: 'Gospel',
      about: 'Every beat split in three, with claps.',
      drums: { clap: BACKBEAT, kick: 'X.......X.x.....', hat: 'xxx.xxx.xxx.xxx.' },
      fill: { clap: '....X...X...X.X.' },
      triplets: true,
    },
    secondline: {
      name: 'Second line',
      about: 'The rolling snare of a street parade in New Orleans.',
      drums: { kick: 'X..X..X.....X...', snare: 'xooXooXoxoXoXoxo', open: SOFT_BACKBEAT },
      fill: { snare: 'XooXooXoXxXxXXXX' },
      swing: 0.26,
    },
    afrobeat: {
      name: 'Afrobeat',
      about: 'Bell, shaker and drums that weave around each other, from Lagos.',
      drums: {
        kick: 'X..x..X...x..x..',
        snare: '....o..x..o.x...',
        rim: 'x..x..x...x.x...',
        shaker: SKIPPING,
      },
      fill: { tom: '........x..x..xx' },
      swing: 0.06,
    },
  },
  'Rock and metal': {
    rock: {
      name: 'Rock',
      about: 'Kick, snare, kick-kick, snare: the beat every drummer learns first.',
      drums: { kick: 'X.......X.x.....', snare: BACKBEAT, hat: EIGHTHS, crash: EVERY_OTHER_BAR },
      fill: { snare: '....X.....x.XxXx', tom: '........x.x.....' },
    },
    rocknroll: {
      name: "Rock 'n' roll",
      about: 'A snare on every offbeat, as in the fifties.',
      drums: { kick: EVERY_BEAT, snare: '..X...X...X...X.', hat: SIXTEENTHS },
      fill: { snare: '..X...X.XxXxXXXX' },
      swing: 0.2,
    },
    blues: {
      name: 'Slow blues',
      about: 'Every beat split in three, slow and heavy.',
      drums: { kick: 'X.......X.x.....', snare: BACKBEAT, hat: 'xxx.xxx.xxx.xxx.' },
      fill: { snare: '....X.....x.XxX.' },
      triplets: true,
    },
    surf: {
      name: 'Surf',
      about: 'A double snare that keeps running.',
      drums: { snare: '....X.X.....X...', kick: 'X.......X.X.....', hat: EIGHTHS },
      fill: { snare: 'XxXxXxXxXxXxXxXx' },
    },
    stomp: {
      name: 'Stomp and clap',
      about: 'Two stomps and a clap, for a whole stadium.',
      drums: { kick: 'X.X.....X.X.....', clap: BACKBEAT },
      fill: { clap: '....X.......X.XX', crash: 'x...............' },
    },
    punk: {
      name: 'Punk',
      about: 'Short, simple and as fast as it goes.',
      drums: { kick: 'X.....X.X.......', snare: BACKBEAT, hat: EIGHTHS },
      fill: { snare: '....X...X.X.XXXX' },
    },
    gallop: {
      name: 'Gallop',
      about: 'A kick drum that runs like a horse.',
      drums: { kick: 'X.xxX.xxX.xxX.xx', snare: BACKBEAT, hat: EIGHTHS },
      fill: { snare: '....X...X.XxX.XX', tom: '......xx........' },
    },
    blastbeat: {
      name: 'Blast beat',
      about: 'Kick and snare as quick as they can.',
      drums: { kick: 'XxxxXxxxXxxxXxxx', snare: EIGHTHS, hat: EVERY_BEAT, crash: EVERY_OTHER_BAR },
      fill: { snare: '....X...X.X.XXXX' },
    },
    bodiddley: {
      name: 'Bo Diddley',
      about: 'Three hits and then two, on the toms of an old rock band.',
      drums: { tom: 'X..X..X...X.X...', kick: 'X.......X.......', shaker: SIXTEENTHS },
      fill: { tom: 'X..X..X...X.XxXx' },
    },
  },
  Jazz: {
    swing: {
      name: 'Swing',
      about: 'The skipping cymbal of a jazz band.',
      drums: { kick: 'o...o...o...o...', hat: SKIPPING, rim: OFFBEATS },
      fill: { snare: '....x.x.x.xxx.xx' },
      swing: 0.33,
    },
    brushes: {
      name: 'Brushes',
      about: 'Brushes that circle on a snare, late at night.',
      drums: { snare: 'o.x.o.x.o.x.o.x.', kick: 'o.......o.......', hat: 'x..ox..ox..ox..o' },
      swing: 0.33,
    },
  },
  Latin: {
    salsa: {
      name: 'Salsa',
      about: 'Congas, cowbell and the clave that holds them together.',
      drums: {
        tom: '..x...xx..x...xx',
        rim: 'x..x..x...x.x...',
        open: 'x...x...x...x...',
        hat: SKIPPING,
      },
      fill: { snare: '........x.xxx.Xx' },
    },
    bossanova: {
      name: 'Bossa nova',
      about: 'A soft kick like a heartbeat under a gentle clave.',
      drums: { kick: 'x..ox..ox..ox..o', rim: 'x..x..x...x..x..', shaker: 'xoxoxoxoxoxoxoxo' },
    },
    samba: {
      name: 'Samba',
      about: 'Drums of a carnival, with the weight on the second beat.',
      drums: {
        kick: 'o...X...o...X...',
        tom: 'x.x.xx.x.x.x.xx.',
        snare: 'XooXooXoXooXoXoo',
        shaker: 'xoxxxoxxxoxxxoxx',
      },
      fill: { snare: 'X.XX.XX.X.XX.XXX' },
    },
    reggaeton: {
      name: 'Reggaeton',
      about: 'The boom, ch-boom, chick of every summer hit.',
      drums: { kick: EVERY_BEAT, snare: '...X..X....X..X.', hat: EIGHTHS },
      fill: { snare: '...X..X....XxXXx' },
    },
    cumbia: {
      name: 'Cumbia',
      about: 'A scraper that goes long, short-short over a kick on every beat.',
      drums: { hat: 'X.xxX.xxX.xxX.xx', kick: EVERY_BEAT, tom: '..x...xx..x...xx' },
      fill: { tom: '..x.x.xx.xx.xxxx' },
    },
    merengue: {
      name: 'Merengue',
      about: 'A fast, rolling drum over a kick on every beat.',
      drums: { tom: 'x...x.xxx...xxxx', kick: EVERY_BEAT, hat: 'xoxxxoxxxoxxxoxx' },
      fill: { tom: 'x.x.x.x.xxxxxxxx' },
    },
    chacha: {
      name: 'Cha-cha-cha',
      about: 'Four steady beats that end in cha-cha-cha.',
      drums: { hat: 'X...x.x.X...x.x.', tom: '....x.......x.x.', open: 'X...x...X...x...' },
      fill: { snare: '........x.x.X.X.' },
    },
    flamenco: {
      name: 'Flamenco',
      about: 'Hand claps in threes, with the strong ones moving around.',
      drums: { clap: 'Xxx.Xxx.XxX.xXx.', kick: 'X...X...X.X..X..' },
      fill: { clap: 'XxX.XxX.XXX.XXX.', kick: EVERY_BEAT },
      triplets: true,
    },
  },
  Reggae: {
    onedrop: {
      name: 'One drop',
      about: 'Nothing on the first beat: the kick drops together with the rim.',
      drums: { kick: BACKBEAT, rim: BACKBEAT, hat: 'x.x.x.xox.x.x.xo' },
      fill: { snare: '..........x.xxX.', kick: '....X.........X.' },
      swing: 0.18,
    },
    steppers: {
      name: 'Steppers',
      about: 'A steady kick that marches on, for big sound systems.',
      drums: {
        kick: 'X.X.X.X.X.X.X.X.',
        snare: BACKBEAT,
        hat: OFFBEATS,
        shaker: 'oooooooooooooooo',
      },
      fill: { snare: '....X..x....X.Xx' },
      swing: 0.18,
    },
    ska: {
      name: 'Ska',
      about: 'A quick beat to jump to.',
      drums: { kick: 'X.......X.......', rim: BACKBEAT, hat: EIGHTHS },
      fill: { snare: '....X...x.x.XxXx' },
      swing: 0.1,
    },
  },
  'Folk and marches': {
    train: {
      name: 'Train beat',
      about: 'A snare that rattles along like a train.',
      drums: { kick: 'X...x...X...x...', snare: 'xoXoxoXoxoXoxoXo' },
      fill: { snare: 'xoXoxoXoXxXxXXXX' },
    },
    shuffle: {
      name: 'Honky-tonk',
      about: 'A swinging beat for a bar with a dance floor.',
      drums: { snare: OFFBEATS, kick: EVERY_BEAT, hat: SKIPPING },
      swing: 0.33,
    },
    jig: {
      name: 'Jig',
      about: 'Quick threes on a hand drum, for dancing.',
      drums: { tom: 'Xxx.Xxx.Xxx.Xxx.', kick: EVERY_BEAT },
      fill: { clap: '....X...X...X.X.' },
      triplets: true,
    },
    waltz: {
      name: 'Waltz',
      about: 'One big beat and two small ones: oom-pah-pah.',
      drums: { kick: EVERY_BEAT, clap: '.xx..xx..xx..xx.' },
      triplets: true,
    },
    march: {
      name: 'March',
      about: 'The snare drums of a parade.',
      drums: { kick: 'X.......X.......', snare: 'X.xxX.X.X.xxXxXx', crash: '........x.......' },
      fill: { snare: 'XxxxXxxxXxxxXxXx' },
    },
    heartbeat: {
      name: 'Heartbeat',
      about: 'Only a slow, soft heart.',
      drums: { kick: 'x.o.....x.o.....' },
    },
  },
} satisfies Record<string, Record<string, Beat>>

type Groups = typeof BEAT_GROUPS
export type BeatId = { [Group in keyof Groups]: keyof Groups[Group] }[keyof Groups]

const BEATS: Record<string, Beat> = Object.assign({}, ...Object.values(BEAT_GROUPS))

export const beatOf = (id: BeatId): Beat => BEATS[id]!
export const isBeat = (text: string): text is BeatId => Object.hasOwn(BEATS, text)
