/** The size of each picture of the story, in pixels of its file. */
export const ART_SIZES = {
  // The hero, never twice in the same pose
  meetup: [1100, 707],
  counter: [1360, 883],
  typo: [480, 476],
  pile: [340, 523],
  typing: [760, 530],
  morning: [1600, 1057],
  camera: [832, 991],
  back: [1400, 720],
  sofa: [1500, 713],
  hammock: [1480, 741],
  // The origin story
  kids: [680, 454],
  office: [640, 435],
  empty: [860, 556],
  auto: [640, 445],
  crowd: [1100, 561],
  universe: [1200, 598],
  doctor: [800, 513],
  boxes: [800, 519],
  track: [1560, 539],
  // The bug that got away
  reads: [480, 610],
  stowaway: [480, 368],
  jar: [480, 486],
  sleeps: [400, 223],
  escape: [480, 408],
  eaten: [900, 755],
  keys: [1600, 506],
  // The gear
  cape: [2000, 664],
  belt: [2580, 835],
  lab: [1800, 900],
  // The crew: helpers with one job each
  bouncer: [720, 930],
  mail: [368, 516],
  sweeper: [512, 420],
  watch: [351, 420],
  clerk: [440, 641],
  librarian: [213, 421],
  // The rogues: everyday trouble
  gremlin: [178, 211],
  token: [160, 266],
  storm: [379, 419],
  slime: [224, 223],
  snail: [190, 161]
} as const;

export type ArtName = keyof typeof ART_SIZES;
