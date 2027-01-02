import type { WorldId } from '../types/models';

export interface AdventureWorld {
  id: WorldId;
  name: string;
  shortName: string;
  unlockSolves: number;
  tagline: string;
  accent: string;
  tint: string;
  border: string;
  offScreenQuests: Array<{
    title: string;
    prompt: string;
    skill: string;
  }>;
}

/**
 * 6 progressive themed worlds providing authentic Months 1–12+ expedition depth.
 * Unlock thresholds reward deliberate thinking (never rapid guessing or paid timers).
 */
export const ADVENTURE_WORLDS: readonly AdventureWorld[] = [
  {
    id: 'meadow',
    name: 'Sunlit Meadow',
    shortName: 'Meadow',
    unlockSolves: 0,
    tagline: 'Rolling hills & pattern flowers',
    accent: '#2d6a4f',
    tint: '#edf6f0',
    border: '#74c69d',
    offScreenQuests: [
      {
        title: 'Tabletop Pattern Maker',
        prompt: 'Line up 8 spoons, cups, or blocks in a secret repeating pattern and see if someone can guess what comes next.',
        skill: 'Pattern reasoning',
      },
      {
        title: 'Body Weather Check',
        prompt: 'Before snack time, notice one clue in your body (warm hands, wiggly feet, rumbling tummy) and name it out loud.',
        skill: 'Interoception',
      },
      {
        title: 'Slow-Motion Freeze',
        prompt: 'Play 2 minutes of freeze dance where "Go" means move in slow motion and "Freeze" means hold a silly statue.',
        skill: 'Inhibitory control',
      },
    ],
  },
  {
    id: 'island',
    name: 'Island Adventure',
    shortName: 'Island',
    unlockSolves: 12,
    tagline: 'Turquoise lagoons & treasure maps',
    accent: '#1b7a8c',
    tint: '#eaf6f8',
    border: '#6ec4d4',
    offScreenQuests: [
      {
        title: '3-Landmark Treasure Map',
        prompt: 'Hide a small toy in a room and draw a simple map with 3 landmarks (couch, lamp, rug) so someone else can find it.',
        skill: 'Visuospatial mapping',
      },
      {
        title: 'Two-Friend Island Rule',
        prompt: 'Ask a sibling or parent what they like about a game you love — and notice one thing you both like differently.',
        skill: 'Perspective taking',
      },
      {
        title: 'Kitchen Balance Test',
        prompt: 'Hold two household objects in your hands like a balance beam and predict which is heavier before checking.',
        skill: 'Proportional reasoning',
      },
    ],
  },
  {
    id: 'ice_cave',
    name: 'Ice Cave',
    shortName: 'Ice Cave',
    unlockSolves: 30,
    tagline: 'Glowing crystals & frost lanterns',
    accent: '#3b6ea5',
    tint: '#edf4fc',
    border: '#8ab8e6',
    offScreenQuests: [
      {
        title: 'Salt vs. Plain Ice Experiment',
        prompt: 'Put two ice cubes on a plate — sprinkle salt on one and leave one plain. Predict which melts faster and watch why.',
        skill: 'Hypothesis testing',
      },
      {
        title: 'Frost Breath Reset',
        prompt: 'When a puzzle or real-life task feels frustrating, breathe in for 4 counts and blow out gently like fogging up a cold window.',
        skill: 'Emotional regulation',
      },
      {
        title: 'Backwards Echo Game',
        prompt: 'Take turns saying 3 silly words (like "penguin, taco, moon") and repeating them backwards from last to first.',
        skill: 'Working memory',
      },
    ],
  },
  {
    id: 'observatory',
    name: 'Cloud Observatory',
    shortName: 'Clouds',
    unlockSolves: 55,
    tagline: 'Telescope domes & sky bridges',
    accent: '#6c58a3',
    tint: '#f3effa',
    border: '#b29ee0',
    offScreenQuests: [
      {
        title: 'Cloud Perspective Story',
        prompt: 'Look out a window and find two shapes in the clouds or trees. Ask someone else what they see — notice how two brains spot different shapes!',
        skill: 'Double empathy & perspective',
      },
      {
        title: '3-Step Plan Ahead',
        prompt: 'Before building a fort or Lego model, say your first 3 steps out loud before touching a single piece.',
        skill: 'Executive planning',
      },
      {
        title: 'Rule-Switch Sorting',
        prompt: 'Sort a pile of books or toys by color first — then switch rules and sort the exact same pile by size.',
        skill: 'Cognitive flexibility',
      },
    ],
  },
  {
    id: 'coral_reef',
    name: 'Coral Reef',
    shortName: 'Reef',
    unlockSolves: 90,
    tagline: 'Glowing kelp & sea-turtle mosaics',
    accent: '#b85b47',
    tint: '#fdf2ef',
    border: '#eb9d8b',
    offScreenQuests: [
      {
        title: 'Sensory Submarine Check',
        prompt: 'Design a cozy "quiet reef corner" at home with 2 things that help your body feel calm (a pillow, headphones, or a dim lamp).',
        skill: 'Sensory self-advocacy',
      },
      {
        title: 'Secret Code Mastermind',
        prompt: 'Hide 3 colored crayons behind a book and give warm/cold clues ("1 right color, right spot") until your partner cracks the code.',
        skill: 'Deductive logic',
      },
      {
        title: 'Tangram Shadow Art',
        prompt: 'Cut 4 triangles from paper and see how many different sea creatures you can build using the exact same 4 pieces.',
        skill: 'Spatial rotation',
      },
    ],
  },
  {
    id: 'starlight',
    name: 'Starlight Summit',
    shortName: 'Summit',
    unlockSolves: 135,
    tagline: 'Aurora ridge & ancient stone trails',
    accent: '#2c5d63',
    tint: '#ecf6f6',
    border: '#76b5bc',
    offScreenQuests: [
      {
        title: 'Plan B Problem Solver',
        prompt: 'Pick one tricky daily routine (like turning off screens or bedtime) and brainstorm 3 win-win ideas together with a grown-up.',
        skill: 'Collaborative problem solving',
      },
      {
        title: 'Teach Back a Strategy',
        prompt: 'Teach a parent or sibling one trick you use when you get stuck on a hard puzzle — explaining it out loud strengthens your brain!',
        skill: 'Metacognition',
      },
      {
        title: 'Cardboard Marble Run',
        prompt: 'Tape 3 paper tubes or cereal boxes at angles to build a real tabletop ramp that rolls a ball into a cup.',
        skill: 'Iterative engineering',
      },
    ],
  },
] as const;

export const VALID_WORLD_IDS = new Set<WorldId>(ADVENTURE_WORLDS.map((w) => w.id));

export function getUnlockedWorlds(totalSolves: number): AdventureWorld[] {
  return ADVENTURE_WORLDS.filter((w) => totalSolves >= w.unlockSolves);
}

export function getHighestUnlockedWorld(totalSolves: number): AdventureWorld {
  const unlocked = getUnlockedWorlds(totalSolves);
  return unlocked[unlocked.length - 1] ?? ADVENTURE_WORLDS[0];
}

export function getNextLockedWorld(totalSolves: number): AdventureWorld | null {
  return ADVENTURE_WORLDS.find((w) => totalSolves < w.unlockSolves) ?? null;
}

export function resolveActiveWorld(activeWorldId: WorldId | undefined, totalSolves: number): AdventureWorld {
  if (activeWorldId) {
    const found = ADVENTURE_WORLDS.find((w) => w.id === activeWorldId && totalSolves >= w.unlockSolves);
    if (found) return found;
  }
  return getHighestUnlockedWorld(totalSolves);
}

export function pickOffScreenQuest(world: AdventureWorld, seed: number) {
  return world.offScreenQuests[Math.abs(seed) % world.offScreenQuests.length];
}
