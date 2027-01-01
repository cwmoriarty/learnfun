import type { ChildProfile } from '../types/models';

export interface PasswordPicture {
  id: string;
  label: string;
  category: 'nature' | 'animals' | 'objects' | 'sky';
}

/**
 * Legacy v1 16-picture set (preserved permanently for backwards compatibility
 * with existing 4-picture accounts, Picture Sudoku, and Sun & Moon).
 */
export const PASSWORD_PICTURES: PasswordPicture[] = [
  // Row 1: Nature
  { id: 'acorn', label: 'Acorn', category: 'nature' },
  { id: 'leaf', label: 'Leaf', category: 'nature' },
  { id: 'tulip', label: 'Tulip', category: 'nature' },
  { id: 'mushroom', label: 'Mushroom', category: 'nature' },
  // Row 2: Animals
  { id: 'fox', label: 'Fox', category: 'animals' },
  { id: 'owl', label: 'Owl', category: 'animals' },
  { id: 'turtle', label: 'Turtle', category: 'animals' },
  { id: 'whale', label: 'Whale', category: 'animals' },
  // Row 3: Objects
  { id: 'boat', label: 'Boat', category: 'objects' },
  { id: 'kite', label: 'Kite', category: 'objects' },
  { id: 'train', label: 'Train', category: 'objects' },
  { id: 'lantern', label: 'Lantern', category: 'objects' },
  // Row 4: Sky & Shapes
  { id: 'sun', label: 'Sun', category: 'sky' },
  { id: 'moon', label: 'Moon', category: 'sky' },
  { id: 'cloud', label: 'Cloud', category: 'sky' },
  { id: 'star', label: 'Star', category: 'sky' },
];

export type PasscodeCategoryId = 'animal' | 'food' | 'vehicle' | 'letter' | 'clothing';

export interface PasscodeItem {
  id: string;
  label: string;
  category: PasscodeCategoryId;
}

export interface PasscodeCategory {
  id: PasscodeCategoryId;
  label: string;
  prompt: string;
  items: readonly PasscodeItem[];
}

/**
 * Production v2 ST Math-style 5-step category passcode (16^5 = 1,048,576 unique keys).
 * Because step 1 is always Animal and step 5 is always Clothing, forward (child) and
 * reverse (Parent Mode) keys are completely disjoint and can never be palindromes.
 */
export const PASSCODE_CATEGORIES: readonly PasscodeCategory[] = [
  {
    id: 'animal',
    label: 'Animal',
    prompt: 'Pick an animal',
    items: [
      { id: 'an_fox', label: 'Fox', category: 'animal' },
      { id: 'an_cat', label: 'Cat', category: 'animal' },
      { id: 'an_dog', label: 'Dog', category: 'animal' },
      { id: 'an_bear', label: 'Bear', category: 'animal' },
      { id: 'an_rabbit', label: 'Rabbit', category: 'animal' },
      { id: 'an_owl', label: 'Owl', category: 'animal' },
      { id: 'an_frog', label: 'Frog', category: 'animal' },
      { id: 'an_whale', label: 'Whale', category: 'animal' },
      { id: 'an_penguin', label: 'Penguin', category: 'animal' },
      { id: 'an_turtle', label: 'Turtle', category: 'animal' },
      { id: 'an_lion', label: 'Lion', category: 'animal' },
      { id: 'an_panda', label: 'Panda', category: 'animal' },
      { id: 'an_duck', label: 'Duck', category: 'animal' },
      { id: 'an_bee', label: 'Bee', category: 'animal' },
      { id: 'an_octopus', label: 'Octopus', category: 'animal' },
      { id: 'an_dino', label: 'Dino', category: 'animal' },
    ],
  },
  {
    id: 'food',
    label: 'Food',
    prompt: 'Pick a food',
    items: [
      { id: 'fd_apple', label: 'Apple', category: 'food' },
      { id: 'fd_banana', label: 'Banana', category: 'food' },
      { id: 'fd_berry', label: 'Berry', category: 'food' },
      { id: 'fd_pizza', label: 'Pizza', category: 'food' },
      { id: 'fd_cake', label: 'Cake', category: 'food' },
      { id: 'fd_donut', label: 'Donut', category: 'food' },
      { id: 'fd_icecream', label: 'Ice Cream', category: 'food' },
      { id: 'fd_cookie', label: 'Cookie', category: 'food' },
      { id: 'fd_carrot', label: 'Carrot', category: 'food' },
      { id: 'fd_cheese', label: 'Cheese', category: 'food' },
      { id: 'fd_egg', label: 'Egg', category: 'food' },
      { id: 'fd_bread', label: 'Bread', category: 'food' },
      { id: 'fd_corn', label: 'Corn', category: 'food' },
      { id: 'fd_melon', label: 'Melon', category: 'food' },
      { id: 'fd_pretzel', label: 'Pretzel', category: 'food' },
      { id: 'fd_cherry', label: 'Cherry', category: 'food' },
    ],
  },
  {
    id: 'vehicle',
    label: 'Vehicle',
    prompt: 'Pick a vehicle',
    items: [
      { id: 'vh_car', label: 'Car', category: 'vehicle' },
      { id: 'vh_bus', label: 'Bus', category: 'vehicle' },
      { id: 'vh_train', label: 'Train', category: 'vehicle' },
      { id: 'vh_boat', label: 'Boat', category: 'vehicle' },
      { id: 'vh_plane', label: 'Plane', category: 'vehicle' },
      { id: 'vh_rocket', label: 'Rocket', category: 'vehicle' },
      { id: 'vh_bike', label: 'Bike', category: 'vehicle' },
      { id: 'vh_truck', label: 'Truck', category: 'vehicle' },
      { id: 'vh_heli', label: 'Copter', category: 'vehicle' },
      { id: 'vh_sub', label: 'Sub', category: 'vehicle' },
      { id: 'vh_balloon', label: 'Balloon', category: 'vehicle' },
      { id: 'vh_tractor', label: 'Tractor', category: 'vehicle' },
      { id: 'vh_scooter', label: 'Scooter', category: 'vehicle' },
      { id: 'vh_ship', label: 'Ship', category: 'vehicle' },
      { id: 'vh_blimp', label: 'Blimp', category: 'vehicle' },
      { id: 'vh_sled', label: 'Sled', category: 'vehicle' },
    ],
  },
  {
    id: 'letter',
    label: 'Letter',
    prompt: 'Pick a letter',
    items: [
      { id: 'lt_a', label: 'A', category: 'letter' },
      { id: 'lt_b', label: 'B', category: 'letter' },
      { id: 'lt_c', label: 'C', category: 'letter' },
      { id: 'lt_d', label: 'D', category: 'letter' },
      { id: 'lt_e', label: 'E', category: 'letter' },
      { id: 'lt_f', label: 'F', category: 'letter' },
      { id: 'lt_g', label: 'G', category: 'letter' },
      { id: 'lt_h', label: 'H', category: 'letter' },
      { id: 'lt_k', label: 'K', category: 'letter' },
      { id: 'lt_m', label: 'M', category: 'letter' },
      { id: 'lt_n', label: 'N', category: 'letter' },
      { id: 'lt_p', label: 'P', category: 'letter' },
      { id: 'lt_r', label: 'R', category: 'letter' },
      { id: 'lt_s', label: 'S', category: 'letter' },
      { id: 'lt_t', label: 'T', category: 'letter' },
      { id: 'lt_w', label: 'W', category: 'letter' },
    ],
  },
  {
    id: 'clothing',
    label: 'Clothing',
    prompt: 'Pick clothing',
    items: [
      { id: 'cl_hat', label: 'Hat', category: 'clothing' },
      { id: 'cl_crown', label: 'Crown', category: 'clothing' },
      { id: 'cl_boot', label: 'Boot', category: 'clothing' },
      { id: 'cl_sock', label: 'Sock', category: 'clothing' },
      { id: 'cl_coat', label: 'Coat', category: 'clothing' },
      { id: 'cl_shirt', label: 'Shirt', category: 'clothing' },
      { id: 'cl_dress', label: 'Dress', category: 'clothing' },
      { id: 'cl_scarf', label: 'Scarf', category: 'clothing' },
      { id: 'cl_mitten', label: 'Mitten', category: 'clothing' },
      { id: 'cl_glasses', label: 'Glasses', category: 'clothing' },
      { id: 'cl_cap', label: 'Cap', category: 'clothing' },
      { id: 'cl_shorts', label: 'Shorts', category: 'clothing' },
      { id: 'cl_bow', label: 'Bow', category: 'clothing' },
      { id: 'cl_bag', label: 'Backpack', category: 'clothing' },
      { id: 'cl_cape', label: 'Cape', category: 'clothing' },
      { id: 'cl_beanie', label: 'Beanie', category: 'clothing' },
    ],
  },
] as const;

export const AVATAR_OPTIONS = [
  { id: 'raccoon', label: 'Raccoon' },
  { id: 'penguin', label: 'Penguin' },
  { id: 'fox', label: 'Fox' },
  { id: 'dragon', label: 'Dragon' },
  { id: 'sparky', label: 'Sparky' },
  { id: 'mossy', label: 'Mossy' },
  { id: 'bubbles', label: 'Bubbles' },
  { id: 'ember', label: 'Ember' },
  { id: 'owl', label: 'Owl' },
  { id: 'bear', label: 'Bear' },
  { id: 'rabbit', label: 'Rabbit' },
  { id: 'red_panda', label: 'Red Panda' },
] as const;

export const AVATAR_JACKET_OPTIONS = [
  { id: 'none', label: 'None', swatch: '#efe9dd' },
  { id: 'red', label: 'Berry Red', swatch: '#df5d52' },
  { id: 'blue', label: 'Sky Denim', swatch: '#5a98c8' },
  { id: 'yellow', label: 'Raincoat', swatch: '#f2c14e' },
  { id: 'green', label: 'Forest', swatch: '#4a9b6f' },
  { id: 'purple', label: 'Plum', swatch: '#8b6ab0' },
  { id: 'pink', label: 'Peach', swatch: '#eb8fa0' },
  { id: 'stripe', label: 'Striped', swatch: '#4977a8' },
] as const;

export const PASSWORD_LENGTH = 5;
export const LEGACY_PASSWORD_LENGTH = 4;

const LEGACY_PICTURE_ID_SET = new Set<string>(PASSWORD_PICTURES.map((p) => p.id));
const CATEGORY_ITEM_SETS: ReadonlyArray<Set<string>> = PASSCODE_CATEGORIES.map(
  (c) => new Set(c.items.map((i) => i.id))
);
const ITEM_LABEL_MAP = new Map<string, string>([
  ...PASSWORD_PICTURES.map((p) => [p.id, p.label] as [string, string]),
  ...PASSCODE_CATEGORIES.flatMap((c) => c.items.map((i) => [i.id, i.label] as [string, string])),
]);

export function getPasscodeItemLabel(id: string): string {
  return ITEM_LABEL_MAP.get(id) ?? id;
}

export function isValidV2ForwardSequence(sequence: readonly string[]): boolean {
  if (sequence.length !== PASSWORD_LENGTH) return false;
  for (let i = 0; i < PASSWORD_LENGTH; i++) {
    if (!CATEGORY_ITEM_SETS[i].has(sequence[i])) return false;
  }
  return true;
}

export function isValidV2ReverseSequence(sequence: readonly string[]): boolean {
  if (sequence.length !== PASSWORD_LENGTH) return false;
  for (let i = 0; i < PASSWORD_LENGTH; i++) {
    if (!CATEGORY_ITEM_SETS[PASSWORD_LENGTH - 1 - i].has(sequence[i])) return false;
  }
  return true;
}

export function isValidLegacyV1Sequence(sequence: readonly string[]): boolean {
  if (sequence.length !== LEGACY_PASSWORD_LENGTH) return false;
  if (!sequence.every((id) => LEGACY_PICTURE_ID_SET.has(id))) return false;
  return !isPalindromicSequence(sequence);
}

/** Valid stored sequence for a ChildProfile (accepts both v2 5-step and legacy v1 4-step forever). */
export function isValidStoredProfileSequence(sequence: readonly string[]): boolean {
  return isValidV2ForwardSequence(sequence) || isValidLegacyV1Sequence(sequence);
}

/** Valid sequence submitted on the sign-in pad (forward child, reverse parent, or legacy v1). */
export function isValidLoginSequence(sequence: readonly string[]): boolean {
  return (
    isValidV2ForwardSequence(sequence) ||
    isValidV2ReverseSequence(sequence) ||
    isValidLegacyV1Sequence(sequence)
  );
}

/**
 * Pure TypeScript synchronous SHA-256 returning 64-character lowercase hex.
 * Works identically offline, in browsers, and in Vitest/happy-dom.
 */
export function sha256Hex(input: string): string {
  const utf8 = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  const bitLen = utf8.length * 8;
  const paddedLen = Math.ceil((utf8.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(utf8);
  padded[utf8.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

export function hashSequence(sequence: readonly string[], familySalt: string): string {
  return sha256Hex(`${familySalt}::${sequence.join('>')}`);
}

export function isPalindromicSequence(sequence: readonly string[]): boolean {
  if (sequence.length < 2) return true;
  for (let i = 0; i < Math.floor(sequence.length / 2); i++) {
    if (sequence[i] !== sequence[sequence.length - 1 - i]) {
      return false;
    }
  }
  return true;
}

export function validateNewSequence(
  sequence: string[],
  profiles: ChildProfile[],
  familySalt: string,
  ignoreProfileId?: string
): { valid: boolean; reason?: 'incomplete' | 'palindrome' | 'collision' | 'invalid_category' } {
  const isV2 = sequence.length === PASSWORD_LENGTH;
  const isLegacyV1 =
    sequence.length === LEGACY_PASSWORD_LENGTH &&
    sequence.every((id) => LEGACY_PICTURE_ID_SET.has(id));

  if (!isV2 && !isLegacyV1) {
    return { valid: false, reason: 'incomplete' };
  }
  if (isV2 && !isValidV2ForwardSequence(sequence)) {
    return { valid: false, reason: 'invalid_category' };
  }
  if (isLegacyV1 && isPalindromicSequence(sequence)) {
    return { valid: false, reason: 'palindrome' };
  }

  const forwardHash = hashSequence(sequence, familySalt);
  const reverseHash = hashSequence([...sequence].reverse(), familySalt);

  for (const profile of profiles) {
    if (ignoreProfileId && profile.id === ignoreProfileId) continue;
    // Reserve BOTH forward and reverse of every existing profile so neither
    // child logins nor backwards Parent Mode codes can ever collide.
    if (
      profile.passwordHash === forwardHash ||
      profile.reversePasswordHash === forwardHash ||
      profile.passwordHash === reverseHash ||
      profile.reversePasswordHash === reverseHash
    ) {
      return { valid: false, reason: 'collision' };
    }
  }
  return { valid: true };
}

/**
 * Returns item IDs that should be gently disabled for the final slot so
 * a child cannot collide with an existing local sibling (or pick a legacy palindrome).
 */
export function getBlockedFinalChoices(
  partial: string[],
  profiles: ChildProfile[],
  familySalt: string,
  ignoreProfileId?: string
): Set<string> {
  const blocked = new Set<string>();
  // Production v2 5-step category mode (4 selected -> choosing clothing step 5)
  if (partial.length === PASSWORD_LENGTH - 1 && CATEGORY_ITEM_SETS[0].has(partial[0])) {
    for (const item of PASSCODE_CATEGORIES[PASSWORD_LENGTH - 1].items) {
      const check = validateNewSequence([...partial, item.id], profiles, familySalt, ignoreProfileId);
      if (!check.valid) blocked.add(item.id);
    }
    return blocked;
  }
  // Legacy v1 4-step mode (3 selected -> choosing picture 4)
  if (partial.length === LEGACY_PASSWORD_LENGTH - 1 && LEGACY_PICTURE_ID_SET.has(partial[0])) {
    for (const pic of PASSWORD_PICTURES) {
      const check = validateNewSequence([...partial, pic.id], profiles, familySalt, ignoreProfileId);
      if (!check.valid) blocked.add(pic.id);
    }
  }
  return blocked;
}

export type AuthMatch =
  | { kind: 'child'; profile: ChildProfile }
  | { kind: 'parent'; profile: ChildProfile }
  | { kind: 'none' };

export function authenticatePictureSequence(
  sequence: string[],
  profiles: ChildProfile[],
  familySalt: string
): AuthMatch {
  if (!isValidLoginSequence(sequence)) return { kind: 'none' };
  const inputHash = hashSequence(sequence, familySalt);

  for (const profile of profiles) {
    if (profile.passwordHash === inputHash) {
      return { kind: 'child', profile };
    }
    if (profile.reversePasswordHash === inputHash) {
      return { kind: 'parent', profile };
    }
  }
  return { kind: 'none' };
}

export function getShuffledPictures(seed: number): PasswordPicture[] {
  const arr = [...PASSWORD_PICTURES];
  let s = seed >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getShuffledCategoryItems(categoryIndex: number, seed: number): PasscodeItem[] {
  const cat = PASSCODE_CATEGORIES[categoryIndex];
  if (!cat) return [];
  const arr = [...cat.items];
  let s = ((seed + 1) * 2654435761 + categoryIndex * 97) >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Bijective 1-to-1 encoding of any 5-step ST Math category passcode (16^5 = 1,048,576)
 * into a 7-digit number (`XXX-XXXX`, range `000-0000` to `104-8575`) that parents can
 * write down and use to sign into either the student or parent account on any device.
 */
export function encodePasscodeNumber(sequence: readonly string[]): string | null {
  if (!isValidV2ForwardSequence(sequence)) return null;
  let value = 0;
  for (let i = 0; i < PASSWORD_LENGTH; i++) {
    const idx = PASSCODE_CATEGORIES[i].items.findIndex((item) => item.id === sequence[i]);
    if (idx < 0) return null;
    value = value * 16 + idx;
  }
  const padded = String(value).padStart(7, '0');
  return `${padded.slice(0, 3)}-${padded.slice(3)}`;
}

/**
 * Decodes a 7-digit passcode number (with or without dash/spaces) back into
 * its exact 5-step ST Math forward picture sequence.
 */
export function decodePasscodeNumber(raw: string): string[] | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 0 || digits.length > 7) return null;
  const value = Number.parseInt(digits, 10);
  if (!Number.isFinite(value) || value < 0 || value >= 1_048_576) return null;

  const indices = new Array<number>(PASSWORD_LENGTH);
  let rem = value;
  for (let i = PASSWORD_LENGTH - 1; i >= 0; i--) {
    indices[i] = rem & 15;
    rem = Math.floor(rem / 16);
  }
  return indices.map((idx, step) => PASSCODE_CATEGORIES[step].items[idx].id);
}

/** Formats raw user input into `XXX-XXXX` as digits are typed. */
export function formatPasscodeNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 7);
  if (digits.length <= 3) return digits;
  return `${digits.slice(0, 3)}-${digits.slice(3)}`;
}

/**
 * Generates a memorable random 5-step ST Math category passcode
 * (Animal -> Food -> Vehicle -> Letter -> Clothing) that does not collide locally.
 */
export function generateRandomSequence(
  profiles: ChildProfile[],
  familySalt: string,
  ignoreProfileId?: string
): string[] {
  for (let attempt = 0; attempt < 40; attempt++) {
    const picked = PASSCODE_CATEGORIES.map((cat) => {
      const idx = Math.floor(Math.random() * cat.items.length);
      return cat.items[idx].id;
    });
    if (validateNewSequence(picked, profiles, familySalt, ignoreProfileId).valid) {
      return picked;
    }
  }
  return ['an_fox', 'fd_pizza', 'vh_rocket', 'lt_m', 'cl_crown'];
}
