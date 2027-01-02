import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import { AvatarCharacter } from '../../components/AvatarArt';
import { UiIcon } from '../../components/Icons';
import { soundEngine } from '../../engine/audio';

type SelCategory = 'interoception' | 'regulation' | 'cps_repair';

interface FeelingsScenario {
  id: string;
  category: SelCategory;
  minTier: number;
  maxTier: number;
  avatarId: string;
  jacketId?: 'red' | 'blue' | 'yellow' | 'green' | 'purple' | 'pink' | 'stripe';
  story: string;
  bodyClue: string;
  question: string;
  options: Array<{
    id: string;
    label: string;
    detail: string;
    isHelpful: boolean;
    feedback: string;
  }>;
  hint: string;
}

/**
 * 18 evidence-based interoception, emotional regulation, and collaborative problem-solving
 * scenarios grounded in Kelly Mahler's Interoception Curriculum, Zones of Regulation, and
 * Ross Greene's CPS. Option subtitles stay neutral so children reason from body clues.
 */
const SCENARIOS: FeelingsScenario[] = [
  {
    id: 'loud_blender',
    category: 'interoception',
    minTier: 1,
    maxTier: 4,
    avatarId: 'owl',
    jacketId: 'purple',
    story: 'A loud blender starts buzzing in the kitchen. Owl pulls her shoulders up and presses her hands over her ears.',
    bodyClue: 'Ears hurting · Tight shoulders',
    question: 'What helps Owl’s body feel safe right now?',
    options: [
      { id: 'headphones', label: 'Put on cozy headphones or step back', detail: 'Make the sound quieter', isHelpful: true, feedback: 'Yes! Lowering the volume helps sensitive ears and calms Owl’s nervous system.' },
      { id: 'yell', label: 'Shout back at the kitchen counter', detail: 'Use a very loud voice', isHelpful: false, feedback: 'Adding more loud sound usually makes tight ears feel even more overwhelmed.' },
      { id: 'pretend', label: 'Stand right next to it and stay still', detail: 'Wait beside the blender', isHelpful: false, feedback: 'Listening to painful ear clues and stepping back keeps Owl comfortable.' },
    ],
    hint: 'Notice Owl’s ears — which choice lowers the loud sound?',
  },
  {
    id: 'fallen_tower',
    category: 'regulation',
    minTier: 1,
    maxTier: 5,
    avatarId: 'dragon',
    jacketId: 'red',
    story: 'Dragon worked hard on a tall block tower, and it tumbled down. His cheeks feel hot and his hands squeeze tight.',
    bodyClue: 'Hot cheeks · Tight fists',
    question: 'What is a helpful first step for Dragon?',
    options: [
      { id: 'breath', label: 'Blow out 3 slow dragon breaths', detail: 'Slow down the hot feeling', isHelpful: true, feedback: 'Nice! Slow breaths cool down hot cheeks before deciding what to build next.' },
      { id: 'kick', label: 'Kick the rest of the blocks away', detail: 'Clear the floor fast', isHelpful: false, feedback: 'It makes total sense to feel mad, and kicking blocks can hurt someone or break toys.' },
      { id: 'quit_forever', label: 'Hide all the blocks in the closet', detail: 'Put building away forever', isHelpful: false, feedback: 'Towers tumble for every builder — a quick breath helps Dragon feel ready again.' },
    ],
    hint: 'Hot cheeks and tight hands mean Dragon’s body needs a cool-down first.',
  },
  {
    id: 'wiggly_wait',
    category: 'interoception',
    minTier: 1,
    maxTier: 5,
    avatarId: 'fox',
    jacketId: 'yellow',
    story: 'Fox is waiting in a long line for ice cream. His legs feel bouncy and buzzy like springs.',
    bodyClue: 'Bouncy legs · Buzzy energy',
    question: 'How can Fox help his wiggly body while waiting?',
    options: [
      { id: 'press', label: 'Press his palms together or wiggle his toes', detail: 'Safe, quiet movement', isHelpful: true, feedback: 'Great tool! Quiet squeezing or toe-wiggles give a busy body the movement it needs.' },
      { id: 'freeze_statue', label: 'Lock his knees and freeze totally still', detail: 'Try not to move an inch', isHelpful: false, feedback: 'Holding totally stiff when your body feels buzzy takes lots of extra energy.' },
      { id: 'push', label: 'Squeeze past the friends in front', detail: 'Move to the front fast', isHelpful: false, feedback: 'Everyone is waiting too — quiet movement helps Fox stay comfortable in his spot.' },
    ],
    hint: 'Buzzy bodies feel best with safe, quiet movement while waiting.',
  },
  {
    id: 'tired_tummy',
    category: 'interoception',
    minTier: 1,
    maxTier: 4,
    avatarId: 'bear',
    jacketId: 'green',
    story: 'After a busy afternoon, Bear feels grumpy and his eyelids feel heavy. His tummy feels hollow.',
    bodyClue: 'Heavy eyes · Hollow tummy',
    question: 'What is Bear’s body trying to tell him?',
    options: [
      { id: 'snack_rest', label: 'He needs water, a snack, and quiet rest', detail: 'Refuel and recharge', isHelpful: true, feedback: 'Spot on! Hungry and tired body clues often feel like grumpiness until we refuel.' },
      { id: 'harder_game', label: 'Start the fastest running race outside', detail: 'Run around the yard', isHelpful: false, feedback: 'When eyes are heavy and tummies are empty, racing harder makes frustration grow.' },
      { id: 'skip_eat', label: 'Wait until bedtime to drink or eat', detail: 'Keep playing nonstop', isHelpful: false, feedback: 'Listening to tummy clues helps Bear feel steady again.' },
    ],
    hint: 'Listen to Bear’s hollow tummy and heavy eyes — what does his body need?',
  },
  {
    id: 'bright_sun_eyes',
    category: 'interoception',
    minTier: 1,
    maxTier: 4,
    avatarId: 'penguin',
    jacketId: 'blue',
    story: 'Outside on the bright snow, Penguin squints hard and his forehead starts to ache.',
    bodyClue: 'Squinting eyes · Bright glare',
    question: 'What helps Penguin enjoy playing outside?',
    options: [
      { id: 'hat_shades', label: 'Wear sunglasses or a sun hat with a brim', detail: 'Shade his eyes', isHelpful: true, feedback: 'Smart! Shading sensitive eyes lets Penguin play comfortably in the snow.' },
      { id: 'stare_sky', label: 'Open his eyes extra wide at the sky', detail: 'Look up at the brightness', isHelpful: false, feedback: 'Bright glare hurts eyes more when we look straight into it.' },
      { id: 'rub_hard', label: 'Keep rubbing his eyes with snowy mittens', detail: 'Press mittens on eyes', isHelpful: false, feedback: 'Cold wet mittens will make his eyes sting — shade works much better!' },
    ],
    hint: 'Notice Penguin squinting — what protects eyes from bright glare?',
  },
  {
    id: 'fluttery_new_class',
    category: 'interoception',
    minTier: 2,
    maxTier: 6,
    avatarId: 'rabbit',
    jacketId: 'pink',
    story: 'It is Rabbit’s first day at art club. Her tummy feels fluttery like butterflies and her hands feel chilly.',
    bodyClue: 'Fluttery tummy · Chilly hands',
    question: 'What can Rabbit tell herself or do first?',
    options: [
      { id: 'look_around', label: 'Take a slow breath and look at the art table first', detail: 'Explore at her own pace', isHelpful: true, feedback: 'Yes! Fluttery tummies are a normal "something new" signal — looking around first helps our brain settle.' },
      { id: 'run_out', label: 'Sprint out the door before seeing the paints', detail: 'Leave right away', isHelpful: false, feedback: 'Rabbit loves painting — taking a quiet moment to look around lets her warm up safely.' },
      { id: 'never_talk', label: 'Decide her tummy butterflies mean she cannot draw', detail: 'Skip art club', isHelpful: false, feedback: 'Butterflies just mean something is new, not that Rabbit cannot enjoy art!' },
    ],
    hint: 'Fluttery tummies calm down when we preview a new space slowly.',
  },
  {
    id: 'plan_change',
    category: 'regulation',
    minTier: 3,
    maxTier: 8,
    avatarId: 'penguin',
    jacketId: 'blue',
    story: 'It started raining, so the park trip changed to indoor fort-building. Penguin’s chest feels tight and surprised.',
    bodyClue: 'Tight chest · Big surprise',
    question: 'What helps Penguin handle a sudden plan change?',
    options: [
      { id: 'preview', label: 'Take a breath and ask what the new plan looks like', detail: 'Picture the new plan', isHelpful: true, feedback: 'Yes! Getting a clear picture of the new plan helps a surprised brain feel safe again.' },
      { id: 'hide_feelings', label: 'Pretend he never wanted to go to the park', detail: 'Keep feelings secret', isHelpful: false, feedback: 'It is completely okay to feel disappointed when plans change!' },
      { id: 'shout', label: 'Stand by the window shouting at the rain', detail: 'Wait for clouds to stop', isHelpful: false, feedback: 'Rain is frustrating, and picturing the indoor fort helps Penguin switch gears.' },
    ],
    hint: 'Sudden changes feel much easier when we know what comes next.',
  },
  {
    id: 'stuck_puzzle',
    category: 'regulation',
    minTier: 3,
    maxTier: 8,
    avatarId: 'raccoon',
    jacketId: 'stripe',
    story: 'Raccoon tried a hard math puzzle three times and still got stuck. His brow feels scrunched and his heart beats fast.',
    bodyClue: 'Scrunched brow · Fast heartbeat',
    question: 'Which strategy helps Raccoon’s brain get unstuck?',
    options: [
      { id: 'small_step', label: 'Pause for 3 breaths, then try just ONE small part', detail: 'Start with one piece', isHelpful: true, feedback: 'Smart! Breaking a big hard problem into one tiny piece turns frustration into curiosity.' },
      { id: 'tap_fast', label: 'Tap every button on the screen super quickly', detail: 'Try answers fast', isHelpful: false, feedback: 'Fast tapping makes a racing heartbeat feel even more stressed.' },
      { id: 'call_self_bad', label: 'Close the book and say he is bad at math', detail: 'Decide he cannot do it', isHelpful: false, feedback: 'Struggling means your brain is growing something new — not that you are bad at it!' },
    ],
    hint: 'When a whole puzzle feels too big, shrink it down to one small step.',
  },
  {
    id: 'itchy_tag',
    category: 'interoception',
    minTier: 3,
    maxTier: 7,
    avatarId: 'rabbit',
    jacketId: 'pink',
    story: 'A scratchy shirt tag is poking Rabbit’s neck during story time, making it hard to hear the story.',
    bodyClue: 'Pokey neck · Distracted brain',
    question: 'What is the best self-advocacy move for Rabbit?',
    options: [
      { id: 'ask_fix', label: 'Ask a grown-up to tuck or swap the scratchy shirt', detail: 'Ask for a quick fix', isHelpful: true, feedback: 'Awesome self-advocacy! Fixing a tiny sensory snag frees up your whole brain to focus.' },
      { id: 'suffer', label: 'Sit quietly while it pokes all morning long', detail: 'Try not to say anything', isHelpful: false, feedback: 'You do not have to sit through scratchy tags — speaking up helps you learn!' },
      { id: 'rip', label: 'Pull hard on the collar until the shirt rips', detail: 'Tug the tag off alone', isHelpful: false, feedback: 'Asking a grown-up solves the scratchy tag safely without tearing the shirt.' },
    ],
    hint: 'Sensory discomfort is real — how can Rabbit ask for a simple fix?',
  },
  {
    id: 'waiting_turn_excited',
    category: 'regulation',
    minTier: 2,
    maxTier: 6,
    avatarId: 'sparky',
    jacketId: 'yellow',
    story: 'Sparky has an awesome idea during circle time while another friend is speaking. His words feel like they might pop right out!',
    bodyClue: 'Buzzy mouth · Big idea ready',
    question: 'How can Sparky hold onto his cool idea until his turn?',
    options: [
      { id: 'hold_finger', label: 'Hold one finger on his knee or doodle a reminder word', detail: 'Park the idea safely', isHelpful: true, feedback: 'Clever! Parking a thought with a finger cue or doodle lets Sparky remember it while his friend finishes.' },
      { id: 'talk_over', label: 'Talk louder right over his friend’s sentence', detail: 'Share it immediately', isHelpful: false, feedback: 'Then nobody can hear either great idea — parking it keeps both voices heard!' },
      { id: 'forget_it', label: 'Put his head down and never share ideas again', detail: 'Stay silent all day', isHelpful: false, feedback: 'Sparky’s ideas are awesome — he just needs a quick way to hold them for a moment!' },
    ],
    hint: 'What helps a busy brain remember a great idea without interrupting?',
  },
  {
    id: 'messy_hands_paint',
    category: 'interoception',
    minTier: 2,
    maxTier: 6,
    avatarId: 'mossy',
    jacketId: 'green',
    story: 'Wet fingerpaint feels sticky and uncomfortable on Mossy’s fingers, and he wants to join the class mural.',
    bodyClue: 'Sticky fingers · Uncomfortable hands',
    question: 'How can Mossy still paint the mural comfortably?',
    options: [
      { id: 'brush_sponge', label: 'Use a long paintbrush or foam sponge handle instead', detail: 'Paint with a tool', isHelpful: true, feedback: 'Yes! Using a brush or sponge lets Mossy make awesome art while keeping his hands comfortable.' },
      { id: 'force_hands', label: 'Dip both arms into paint even though it feels awful', detail: 'Copy everyone else', isHelpful: false, feedback: 'Different hands have different texture preferences — tools let everyone join in!' },
      { id: 'spill_cups', label: 'Tip the paint cups off the table', detail: 'Make the paint go away', isHelpful: false, feedback: 'Asking for a brush solves the sticky texture without making a big mess.' },
    ],
    hint: 'Look for a way Mossy can paint while keeping his fingers clean.',
  },
  {
    id: 'hyperfocus_transition',
    category: 'cps_repair',
    minTier: 5,
    maxTier: 10,
    avatarId: 'dragon',
    jacketId: 'green',
    story: 'Dragon is deep in drawing a comic book when dinner is called. Stopping suddenly feels like slamming the brakes.',
    bodyClue: 'Pulled-away feeling · Grumpy rush',
    question: 'What helps Dragon’s focused brain switch gears smoothly?',
    options: [
      { id: 'timer_save', label: 'Ask for 2 minutes to finish one line and bookmark his spot', detail: 'Make a smooth landing', isHelpful: true, feedback: 'Brilliant! Deep focus needs a short runway and a bookmark so you can return later.' },
      { id: 'crumple', label: 'Crumple the comic page because he had to pause', detail: 'Start over tomorrow', isHelpful: false, feedback: 'Your comic is awesome — bookmarking your spot keeps it safe for after dinner!' },
      { id: 'pretend_deaf', label: 'Stay silent and keep drawing while dinner gets cold', detail: 'Do not answer yet', isHelpful: false, feedback: 'Asking kindly for a 2-minute finish line lets everyone know you heard them.' },
    ],
    hint: 'Deeply focused brains switch best with a short warning and a saved spot.',
  },
  {
    id: 'mistake_perfectionism',
    category: 'regulation',
    minTier: 5,
    maxTier: 10,
    avatarId: 'sparky',
    jacketId: 'yellow',
    story: 'Sparky misspelled one word on a cool poster and feels a sudden wave of wanting to throw the whole poster away.',
    bodyClue: 'Sinking tummy · Huge mistake alarm',
    question: 'What is a flexible thinker’s move here?',
    options: [
      { id: 'turn_into_art', label: 'Cover that one spot with a neat patch or sticker', detail: 'Fix just the tiny slip', isHelpful: true, feedback: 'Yes! One tiny mistake never erases all your great work — patching it builds flexible thinking.' },
      { id: 'trash_all', label: 'Recycle the entire poster and start from blank paper', detail: 'Redo the whole sheet', isHelpful: false, feedback: 'Perfection alarms feel loud, yet 99% of Sparky’s poster is already great!' },
      { id: 'hide_poster', label: 'Hide the poster under the bed so nobody sees it', detail: 'Keep it out of sight', isHelpful: false, feedback: 'One small slip is an easy fix — Sparky’s poster deserves to be shared!' },
    ],
    hint: 'Look for the choice that fixes one small spot instead of losing everything.',
  },
  {
    id: 'crowded_party',
    category: 'interoception',
    minTier: 6,
    maxTier: 10,
    avatarId: 'mossy',
    jacketId: 'blue',
    story: 'At a birthday party, music, balloons, and talking happen all at once. Mossy feels floaty, quiet, and drained.',
    bodyClue: 'Floaty head · Low battery',
    question: 'What helps Mossy recharge before rejoining friends?',
    options: [
      { id: 'quiet_recharge', label: 'Take a 5-minute break in a quiet hallway with a grown-up', detail: 'Quiet sensory recharge', isHelpful: true, feedback: 'Wise choice! Taking a quiet recharge break lets Mossy enjoy the rest of the party comfortably.' },
      { id: 'stay_loud', label: 'Stand right next to the loudest music speaker', detail: 'Stay in the middle', isHelpful: false, feedback: 'When a sensory battery is low, louder sound drains it even faster.' },
      { id: 'feel_ashamed', label: 'Worry he is bad at parties for needing quiet', detail: 'Sit alone feeling stuck', isHelpful: false, feedback: 'Different nervous systems have different noise limits — recharging is smart, never weak.' },
    ],
    hint: 'A floaty, drained feeling means Mossy’s sensory battery needs a short quiet pause.',
  },
  {
    id: 'losing_board_game',
    category: 'regulation',
    minTier: 4,
    maxTier: 9,
    avatarId: 'fox',
    jacketId: 'red',
    story: 'Fox lost a close board game on the very last roll. His chest feels prickly and tears feel close.',
    bodyClue: 'Prickly chest · Stingy eyes',
    question: 'What helps Fox take care of that big feeling?',
    options: [
      { id: 'step_water', label: 'Say "That was tough!" and grab a sip of water before the next round', detail: 'Name it and cool off', isHelpful: true, feedback: 'Strong move! Naming disappointment out loud and taking a breather keeps games fun for everyone.' },
      { id: 'flip_board', label: 'Swipe all the game pieces off the table', detail: 'End the game fast', isHelpful: false, feedback: 'Losing on the last roll really stings — taking a short break helps without scattering pieces.' },
      { id: 'change_rules', label: 'Tell everyone the last roll did not count', detail: 'Rewrite the ending', isHelpful: false, feedback: 'Keeping rules fair means wins feel great next time too!' },
    ],
    hint: 'It is okay to feel bummed when you lose — what cools off a prickly chest?',
  },
  {
    id: 'sibling_repair',
    category: 'cps_repair',
    minTier: 5,
    maxTier: 10,
    avatarId: 'ember',
    jacketId: 'red',
    story: 'Earlier, Ember snapped angrily at his sister when he was overloaded. Now his body feels calm again and his tummy feels regretful.',
    bodyClue: 'Calm body · Heavy tummy',
    question: 'What is a caring repair move for Ember?',
    options: [
      { id: 'honest_repair', label: 'Say "I was overloaded and snapped — I am sorry. Want to build together?"', detail: 'Own it and reconnect', isHelpful: true, feedback: 'Brave repair! Explaining what happened and apologizing makes friendships even stronger.' },
      { id: 'pretend_nothing', label: 'Act like nothing happened and avoid his sister all day', detail: 'Stay in another room', isHelpful: false, feedback: 'Avoiding someone leaves both people feeling uneasy — a short honest repair helps everyone.' },
      { id: 'say_bad_kid', label: 'Tell himself he is a terrible brother forever', detail: 'Stay mad at himself', isHelpful: false, feedback: 'Everyone has overloaded moments — repairing afterward shows real maturity!' },
    ],
    hint: 'A good repair is short, honest, and helps both people feel connected again.',
  },
  {
    id: 'homework_wall',
    category: 'cps_repair',
    minTier: 6,
    maxTier: 10,
    avatarId: 'bubbles',
    jacketId: 'blue',
    story: 'Bubbles stares at a worksheet with 20 problems. Her brain feels foggy and frozen before she even writes problem #1.',
    bodyClue: 'Foggy brain · Frozen hands',
    question: 'What helps a frozen brain get started?',
    options: [
      { id: 'cover_sheet', label: 'Fold the paper so only 2 problems show, and start with an easy one', detail: 'Make the start tiny', isHelpful: true, feedback: 'Awesome executive-function trick! Hiding the giant wall of work lets a frozen brain roll forward.' },
      { id: 'stare_hour', label: 'Keep staring at all 20 problems until they magically finish', detail: 'Wait without moving', isHelpful: false, feedback: 'Staring at a huge pile keeps the freeze alarm ringing — shrinking it unlocks action!' },
      { id: 'do_hardest', label: 'Insist on solving the hardest mystery problem first with no break', detail: 'Jump straight to #20', isHelpful: false, feedback: 'Warming up on one small easy problem builds momentum much faster!' },
    ],
    hint: 'When a big page freezes your brain, make the very first step super small.',
  },
  {
    id: 'asking_for_help_reading',
    category: 'cps_repair',
    minTier: 4,
    maxTier: 10,
    avatarId: 'red_panda',
    jacketId: 'stripe',
    story: 'The game directions have a long paragraph of tiny words. Red Panda’s eyes feel tired and jumbled.',
    bodyClue: 'Tired eyes · Jumbled words',
    question: 'What is a smart tool Red Panda can use?',
    options: [
      { id: 'audio_or_ask', label: 'Tap the Read Aloud button or ask a partner to read the rules', detail: 'Use audio support', isHelpful: true, feedback: 'Brilliant! Listening to directions frees up all your brainpower for solving the puzzle.' },
      { id: 'skip_game', label: 'Decide he is not allowed to play cool strategy games', detail: 'Put the game away', isHelpful: false, feedback: 'Reading speed has nothing to do with how clever your thinking is — audio tools are made for this!' },
      { id: 'guess_rules', label: 'Skip reading completely and make up random rules', detail: 'Play without rules', isHelpful: false, feedback: 'Hearing the rules once makes the whole game way more fun!' },
    ],
    hint: 'Using your ears to hear instructions is a smart strategy, not cheating.',
  },
];

function shuffled<T>(arr: readonly T[], seed: number): T[] {
  const out = [...arr];
  let s = Math.abs(seed) + 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function FeelingsGame({
  difficulty,
  theme,
  voiceNarration,
  hintLevel,
  puzzleSeed,
  onFirstInteract,
  onRapidGuessWarning,
  onComplete,
}: GameComponentProps) {
  const scenario = useMemo(() => {
    const matching = SCENARIOS.filter((s) => difficulty >= s.minTier && difficulty <= s.maxTier);
    const pool = matching.length > 0 ? matching : SCENARIOS;
    return pool[Math.abs(puzzleSeed) % pool.length];
  }, [difficulty, puzzleSeed]);

  const options = useMemo(
    () => shuffled(scenario.options, puzzleSeed * 13 + difficulty),
    [scenario, puzzleSeed, difficulty]
  );

  const [pickedId, setPickedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'good' | 'neutral'; text: string } | null>(null);
  const [attempts, setAttempts] = useState(0);
  const startRef = useRef(Date.now());
  const firstMoveRef = useRef<number | null>(null);
  const solvedRef = useRef(false);
  const completeTimerRef = useRef<number | null>(null);

  const fullReadAloudText = useMemo(() => {
    const choicesSpeech = options
      .map((opt, idx) => `Choice ${idx + 1}: ${opt.label}.`)
      .join(' ');
    return `${scenario.story} ${scenario.question} ${choicesSpeech}`;
  }, [scenario, options]);

  useEffect(() => {
    if (completeTimerRef.current !== null) {
      window.clearTimeout(completeTimerRef.current);
      completeTimerRef.current = null;
    }
    startRef.current = Date.now();
    firstMoveRef.current = null;
    solvedRef.current = false;
    setPickedId(null);
    setFeedback(null);
    setAttempts(0);
    if (voiceNarration) {
      soundEngine.speak(`${scenario.story} ${scenario.question}`);
    }
    return () => {
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
        completeTimerRef.current = null;
      }
    };
  }, [scenario, voiceNarration]);

  const handlePick = (opt: FeelingsScenario['options'][number]) => {
    if (solvedRef.current) return;
    const now = Date.now();
    const elapsed = now - startRef.current;

    if (attempts === 0 && elapsed < 900) {
      onRapidGuessWarning?.();
    }

    if (firstMoveRef.current === null) {
      firstMoveRef.current = elapsed;
      onFirstInteract?.();
    }
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setPickedId(opt.id);

    if (opt.isHelpful) {
      solvedRef.current = true;
      soundEngine.playSuccess();
      setFeedback({ tone: 'good', text: opt.feedback });
      completeTimerRef.current = window.setTimeout(() => {
        completeTimerRef.current = null;
        onComplete({
          // Honest first-try psychometric accuracy while keeping gentle exploratory retry
          correct: nextAttempts === 1,
          rtMs: elapsed,
          firstMoveMs: firstMoveRef.current ?? elapsed,
          attempts: nextAttempts,
          hintsUsed: hintLevel,
          errorType: nextAttempts === 1 ? 'none' : 'distractor_perceptual',
          meta: {
            scenarioId: scenario.id,
            category: scenario.category,
            selKind: 'interoception_regulation',
          },
        });
      }, 900);
    } else {
      soundEngine.playNeutralTryAgain();
      setFeedback({ tone: 'neutral', text: opt.feedback });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-3)', width: '100%', maxWidth: 780 }}>
      {/* Illustrated Story Card (BDA dyslexia-friendly spacing & audio-first buttons) */}
      <div
        className="card-raised"
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-4)',
          padding: 'var(--space-3) var(--space-4)',
          flexWrap: 'wrap',
        }}
      >
        <div
          className="tray"
          style={{
            padding: 10,
            borderRadius: 20,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            flexShrink: 0,
          }}
        >
          <AvatarCharacter id={scenario.avatarId} jacketId={scenario.jacketId} theme={theme} size={78} />
          <span
            style={{
              fontSize: '0.76rem',
              fontWeight: 600,
              color: 'var(--accent)',
              background: 'var(--accent-tint)',
              padding: '3px 9px',
              borderRadius: 999,
            }}
          >
            {scenario.bodyClue}
          </span>
        </div>

        <div style={{ flex: 1, minWidth: 230, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <p style={{ fontSize: '1.05rem', lineHeight: 1.52, letterSpacing: '0.015em' }}>
            {scenario.story}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '1rem', color: 'var(--accent)' }}>{scenario.question}</strong>
            <button
              type="button"
              className="btn-soft"
              style={{ minHeight: 38, paddingInline: 12, fontSize: '0.86rem' }}
              onClick={() => soundEngine.speakNow(fullReadAloudText)}
            >
              <UiIcon name="sound_on" size={17} />
              <span>Read all aloud</span>
            </button>
          </div>
        </div>
      </div>

      {hintLevel > 0 && (
        <div className="feedback-banner neutral" role="note" style={{ width: '100%' }}>
          {scenario.hint}
        </div>
      )}

      {feedback && (
        <div className={`feedback-banner ${feedback.tone}`} role="status" aria-live="polite" style={{ width: '100%' }}>
          {feedback.text}
        </div>
      )}

      {/* Choice Cards with individual 1-tap speaker buttons for pre-readers */}
      <div className="sel-options-grid">
        {options.map((opt) => {
          const isPicked = pickedId === opt.id;
          return (
            <div
              key={opt.id}
              className={`sel-choice-wrap ${isPicked && opt.isHelpful ? 'good' : isPicked ? 'warn' : ''}`}
            >
              <button
                type="button"
                className="sel-choice-btn"
                onClick={() => handlePick(opt)}
                aria-pressed={isPicked}
              >
                <span style={{ fontWeight: 600, fontSize: '0.96rem', lineHeight: 1.32 }}>{opt.label}</span>
                <span style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>{opt.detail}</span>
              </button>
              <button
                type="button"
                className="sel-choice-speak"
                aria-label={`Read choice: ${opt.label}`}
                title="Hear this choice"
                onClick={(e) => {
                  e.stopPropagation();
                  soundEngine.speakNow(`${opt.label}. ${opt.detail}`);
                }}
              >
                <UiIcon name="sound_on" size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
