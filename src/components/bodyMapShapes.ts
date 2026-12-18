import type { Muscle } from '../lib/muscles';

/**
 * Hand-drawn body figure in a 200 × 420 box, centred on x = 100.
 * Only the left half (as seen on screen) is drawn; it is mirrored for the right.
 */
export interface Shape {
  muscle: Muscle;
  d: string;
}

/** Non-muscle parts (head, hands, joints, feet). Drawn once, already symmetric or mirrored. */
export const FRONT_BASE = [
  'M100 8 C112 8 120 18 120 32 C120 46 112 56 100 56 C88 56 80 46 80 32 C80 18 88 8 100 8 Z', // head
  'M92 54 L108 54 L110 66 L90 66 Z', // neck
  'M82 66 L118 66 C134 68 140 78 140 92 L132 184 L68 184 L60 92 C60 78 66 68 82 66 Z', // torso
  'M78 182 L122 182 L118 200 L100 206 L82 200 Z', // pelvis
];
export const BACK_BASE = FRONT_BASE;

/** Left-half parts mirrored to the right as well. */
export const SIDE_BASE = [
  'M46 196 C42 204 42 214 46 220 C50 222 54 220 55 214 L56 198 Z', // hand
  'M74 282 C76 290 84 292 88 284 L86 292 C82 296 76 296 74 290 Z', // knee
  'M72 364 L88 364 L90 382 C84 386 70 386 66 380 Z', // foot
];

export const FRONT: Shape[] = [
  { muscle: 'trapecio', d: 'M91 64 L80 70 L92 72 Z' },
  { muscle: 'hombros', d: 'M78 68 C66 68 58 78 58 92 C58 99 61 103 65 104 C69 94 75 86 84 79 Z' },
  { muscle: 'pecho', d: 'M98 74 L87 74 C79 78 71 88 68 101 C74 111 88 115 98 111 Z' },
  {
    muscle: 'biceps',
    d: 'M61 106 C57 114 55 126 57 141 C61 145 67 143 69 137 C71 125 69 113 67 106 Z',
  },
  { muscle: 'antebrazos', d: 'M56 146 C51 160 47 176 46 192 L56 195 C60 181 64 165 67 149 Z' },
  { muscle: 'oblicuos', d: 'M84 115 C77 118 73 126 73 138 C73 156 77 170 84 180 Z' },
  {
    muscle: 'abdominales',
    d: 'M86 116 L98 116 L98 132 L86 132 Z M86 135 L98 135 L98 151 L86 151 Z M86 154 L98 154 L98 170 L86 170 Z M86 173 L98 173 L98 186 C92 186 88 182 86 178 Z',
  },
  {
    muscle: 'cuadriceps',
    d: 'M82 204 C73 216 69 236 70 258 C71 271 76 279 83 281 C90 270 94 250 94 232 C94 220 91 211 88 207 Z',
  },
  { muscle: 'aductores', d: 'M98 208 L91 209 C95 220 97 238 95 254 C98 246 99 228 98 208 Z' },
  { muscle: 'gemelos', d: 'M75 298 C69 313 69 336 73 360 L82 361 C86 340 88 317 86 299 Z' },
];

export const BACK: Shape[] = [
  { muscle: 'trapecio', d: 'M100 58 L86 66 L70 72 L86 80 L100 112 Z' },
  { muscle: 'hombros', d: 'M69 72 C60 74 56 84 58 97 C64 95 72 87 80 79 Z' },
  { muscle: 'dorsales', d: 'M86 84 C76 90 71 104 73 120 C77 140 87 153 98 158 L98 116 Z' },
  {
    muscle: 'triceps',
    d: 'M59 102 C55 114 55 128 57 141 C63 143 67 139 69 131 C69 119 67 109 65 101 Z',
  },
  { muscle: 'antebrazos', d: 'M56 146 C51 160 47 176 46 192 L56 195 C60 181 64 165 67 149 Z' },
  { muscle: 'lumbares', d: 'M98 162 L86 156 C84 166 86 176 90 182 L98 184 Z' },
  { muscle: 'gluteos', d: 'M98 188 C86 184 74 190 72 206 C72 222 84 230 98 226 Z' },
  { muscle: 'isquiotibiales', d: 'M76 232 C72 250 72 268 76 282 L87 283 C93 266 96 250 96 232 Z' },
  {
    muscle: 'gemelos',
    d: 'M74 296 C68 310 68 330 74 348 C80 352 86 348 88 334 C88 318 86 304 84 296 Z',
  },
];
