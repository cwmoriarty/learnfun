import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import { AvatarCharacter } from '../../components/AvatarArt';
import { UiIcon } from '../../components/Icons';
import { soundEngine } from '../../engine/audio';

interface FeelingsScenario {
  id: string;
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
 * Evidence-based interoception & emotional regulation scenarios grounded in
 * Kelly Mahler's Interoception Curriculum, Zones of Regulation, and Ross Greene's CPS.
 * Strictly neurodiversity-affirming: never shames sensory needs or stimming.
 */
const SCENARIOS: FeelingsScenario[] = [
  {
    id: 'loud_blender',
    minTier: 1,
    maxTier: 4,
    avatarId: 'owl',
    jacketId: 'purple',
    story: 'A loud blender starts buzzing in the kitchen. Owl squeezes her shoulders up and covers her ears.',
    bodyClue: 'Ears hurting · Shoulders tight',
    question: 'What helps Owl’s body feel safe right now?',
    options: [
      { id: 'headphones', label: 'Cozy headphones or step back', detail: 'Turn down the sound', isHelpful: true, feedback: 'Yes! Protecting sensitive ears helps Owl’s nervous system stay calm.' },
      { id: 'yell', label: 'Yell louder than the blender', detail: 'Add more noise', isHelpful: false, feedback: 'More loud noise usually makes tight ears feel even more overwhelmed.' },
      { id: 'pretend', label: 'Pretend it does not hurt', detail: 'Ignore the body clue', isHelpful: false, feedback: 'Body clues are helpful messages — listening to them keeps us safe.' },
    ],
    hint: 'Notice Owl’s ears — which choice lowers the loud sound?',
  },
  {
    id: 'fallen_tower',
    minTier: 1,
    maxTier: 5,
    avatarId: 'dragon',
    jacketId: 'red',
    story: 'Dragon worked hard on a tall block tower, and it tumbled down. His cheeks feel hot and his hands feel tight.',
    bodyClue: 'Hot cheeks · Tight fists',
    question: 'What is a helpful first step for Dragon?',
    options: [
      { id: 'breath', label: 'Blow out 3 slow dragon breaths', detail: 'Cool down hot cheeks', isHelpful: true, feedback: 'Nice! Slow breaths help cool down hot cheeks before deciding what to do next.' },
      { id: 'kick', label: 'Kick the rest of the blocks', detail: 'Throw them away', isHelpful: false, feedback: 'It makes total sense to feel mad, and kicking blocks can hurt someone or break toys.' },
      { id: 'quit_forever', label: 'Say "I can never build"', detail: 'Give up forever', isHelpful: false, feedback: 'Towers fall for every builder — a quick reset helps us try again.' },
    ],
    hint: 'Hot cheeks and tight hands mean Dragon’s body needs a quick cool-down first.',
  },
  {
    id: 'wiggly_wait',
    minTier: 1,
    maxTier: 5,
    avatarId: 'fox',
    jacketId: 'yellow',
    story: 'Fox is waiting in a long line for ice cream. His legs feel bouncy and buzzy like springs.',
    bodyClue: 'Bouncy legs · Buzzy energy',
    question: 'How can Fox help his wiggly body while waiting?',
    options: [
      { id: 'press', label: 'Press palms together or wiggle toes', detail: 'Quiet movement', isHelpful: true, feedback: 'Great tool! Quiet squeezing or toe-wiggles give a busy body the movement it needs.' },
      { id: 'freeze_statue', label: 'Force zero wiggles at all', detail: 'Hold completely stiff', isHelpful: false, feedback: 'Trying to hold totally stiff when your body feels buzzy takes tons of extra energy.' },
      { id: 'push', label: 'Push past the friends ahead', detail: 'Cut the line', isHelpful: false, feedback: 'Everyone is waiting too — quiet movement helps Fox stay comfortable in line.' },
    ],
    hint: 'Buzzy bodies love safe, quiet movement while waiting.',
  },
  {
    id: 'tired_tummy',
    minTier: 1,
    maxTier: 4,
    avatarId: 'bear',
    jacketId: 'green',
    story: 'After a busy afternoon, Bear feels cranky and his eyes feel heavy. His tummy feels hollow.',
    bodyClue: 'Heavy eyes · Hollow tummy',
    question: 'What is Bear’s body trying to tell him?',
    options: [
      { id: 'snack_rest', label: 'He needs water, a snack, and quiet rest', detail: 'Refuel the body', isHelpful: true, feedback: 'Spot on! Hungry and tired body clues often feel like crankiness until we refuel.' },
      { id: 'harder_game', label: 'Start the hardest race right now', detail: 'Go even faster', isHelpful: false, feedback: 'When eyes are heavy and tummies are empty, racing faster makes frustration spike.' },
      { id: 'ignore', label: 'Skip dinner and keep going', detail: 'Push through', isHelpful: false, feedback: 'Listening to tummy clues helps Bear feel steady again.' },
    ],
    hint: 'Listen to Bear’s hollow tummy and heavy eyes — what does his body need?',
  },
  {
    id: 'plan_change',
    minTier: 3,
    maxTier: 8,
    avatarId: 'penguin',
    jacketId: 'blue',
    story: 'It started raining, so the park trip changed to indoor fort-building. Penguin’s chest feels tight and surprised.',
    bodyClue: 'Tight chest · Big surprise',
    question: 'What helps Penguin handle a sudden plan change?',
    options: [
      { id: 'preview', label: 'Take a breath and ask what the new plan looks like', detail: 'Get a clear picture', isHelpful: true, feedback: 'Yes! Getting a clear picture of the new plan helps a surprised brain feel safe again.' },
      { id: 'hide_feelings', label: 'Say "I do not care" when he really does', detail: 'Hide the feeling', isHelpful: false, feedback: 'It is completely okay to feel disappointed when plans change!' },
      { id: 'shout', label: 'Shout at the rain clouds', detail: 'Stay stuck on rain', isHelpful: false, feedback: 'Rain is frustrating, and learning the new plan helps Penguin feel ready.' },
    ],
    hint: 'Sudden changes feel much easier when we know what comes next.',
  },
  {
    id: 'stuck_puzzle',
    minTier: 3,
    maxTier: 8,
    avatarId: 'raccoon',
    jacketId: 'stripe',
    story: 'Raccoon tried a hard math puzzle three times and still got stuck. His forehead feels scrunched and his heart beats fast.',
    bodyClue: 'Scrunched brow · Fast heartbeat',
    question: 'Which strategy helps Raccoon’s brain get unstuck?',
    options: [
      { id: 'small_step', label: 'Pause for 3 breaths, then try just ONE small part', detail: 'Shrink the step', isHelpful: true, feedback: 'Smart! Breaking a big hard problem into one tiny piece turns frustration into curiosity.' },
      { id: 'tap_fast', label: 'Tap random buttons as fast as possible', detail: 'Guess wildly', isHelpful: false, feedback: 'Fast guessing makes a racing heartbeat feel even more stressed.' },
      { id: 'call_self_bad', label: 'Say "My brain is bad at this"', detail: 'Harsh self-talk', isHelpful: false, feedback: 'Struggling means your brain is learning something new — not that you are bad at it!' },
    ],
    hint: 'When a whole puzzle feels too big, shrink it down to one small step.',
  },
  {
    id: 'itchy_tag',
    minTier: 3,
    maxTier: 7,
    avatarId: 'rabbit',
    jacketId: 'pink',
    story: 'A scratchy shirt tag is poking Rabbit’s neck during story time, making it impossible to focus.',
    bodyClue: 'Pokey neck · Distracted brain',
    question: 'What is the best self-advocacy move for Rabbit?',
    options: [
      { id: 'ask_fix', label: 'Ask a grown-up to tuck or swap the scratchy shirt', detail: 'Fix the sensory snag', isHelpful: true, feedback: 'Awesome self-advocacy! Fixing a tiny sensory snag frees up your whole brain to focus.' },
      { id: 'suffer', label: 'Sit silently while it hurts all morning', detail: 'Endure discomfort', isHelpful: false, feedback: 'You do not have to suffer through scratchy tags — speaking up helps you learn!' },
      { id: 'rip', label: 'Rip the shirt in the middle of the room', detail: 'Tear it up', isHelpful: false, feedback: 'Asking a grown-up for help solves the scratchy tag without ruining the shirt.' },
    ],
    hint: 'Sensory discomfort is real — how can Rabbit ask for a simple fix?',
  },
  {
    id: 'hyperfocus_transition',
    minTier: 5,
    maxTier: 10,
    avatarId: 'dragon',
    jacketId: 'green',
    story: 'Dragon is deep in drawing a comic book when dinner is called. Stopping suddenly feels like slamming the brakes.',
    bodyClue: 'Pulled-away feeling · Grumpy rush',
    question: 'What helps Dragon’s focused brain switch gears smoothly?',
    options: [
      { id: 'timer_save', label: 'Ask for a 2-minute timer to finish one line & save his spot', detail: 'Gentle landing runway', isHelpful: true, feedback: 'Brilliant! Deep focus needs a short landing runway and a bookmark so you can return later.' },
      { id: 'crumple', label: 'Crumple the whole comic because he had to stop', detail: 'Throw away work', isHelpful: false, feedback: 'Your comic is awesome — bookmarking your spot keeps it safe for after dinner!' },
      { id: 'pretend_deaf', label: 'Ignore dinner completely until everyone is upset', detail: 'Say nothing', isHelpful: false, feedback: 'Asking kindly for a 2-minute finish line lets everyone know you heard them.' },
    ],
    hint: 'Deeply focused brains switch best with a short warning and a saved spot.',
  },
  {
    id: 'mistake_perfectionism',
    minTier: 6,
    maxTier: 10,
    avatarId: 'sparky',
    jacketId: 'yellow',
    story: 'Sparky misspelled one word on a cool poster and feels a sudden wave of wanting to throw the whole poster away.',
    bodyClue: 'Sinking tummy · Perfection alarm',
    question: 'What is a flexible thinker’s move here?',
    options: [
      { id: 'turn_into_art', label: 'Patch it with a sticker or neatly fix just that one word', detail: 'Mistakes are fixable', isHelpful: true, feedback: 'Yes! One tiny mistake never erases all your great ideas — patching it builds flexible thinking.' },
      { id: 'trash_all', label: 'Tear up the entire poster and quit', detail: 'All-or-nothing', isHelpful: false, feedback: 'All-or-nothing alarms feel super strong, yet 99% of Sparky’s poster is already great!' },
      { id: 'blame_pencil', label: 'Say "Everything I make is ruined"', detail: 'Global blame', isHelpful: false, feedback: 'One small slip is just one small fix, not a ruined poster.' },
    ],
    hint: 'Look for the choice that fixes one small spot instead of throwing away everything.',
  },
  {
    id: 'crowded_party',
    minTier: 6,
    maxTier: 10,
    avatarId: 'mossy',
    jacketId: 'blue',
    story: 'At a birthday party, music, balloons, and talking happen all at once. Mossy feels floaty, quiet, and shut down.',
    bodyClue: 'Floaty head · Quiet shutdown',
    question: 'What helps Mossy recharge before rejoining friends?',
    options: [
      { id: 'quiet_recharge', label: 'Take a 5-minute break in a quiet hallway with a grown-up', detail: 'Sensory recharge', isHelpful: true, feedback: 'Wise choice! Taking a quiet recharge break lets Mossy enjoy the rest of the party comfortably.' },
      { id: 'stay_loud', label: 'Stand right next to the loudest speaker', detail: 'More overload', isHelpful: false, feedback: 'When a brain is already overloaded, more noise drains the battery even faster.' },
      { id: 'feel_ashamed', label: 'Think something is wrong with him for needing quiet', detail: 'Self-blame', isHelpful: false, feedback: 'Different nervous systems have different sound limits — recharging is smart, never weak.' },
    ],
    hint: 'A floaty, quiet feeling means Mossy’s sensory battery needs a short quiet recharge.',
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

  useEffect(() => {
    startRef.current = Date.now();
    firstMoveRef.current = null;
    solvedRef.current = false;
    setPickedId(null);
    setFeedback(null);
    setAttempts(0);
    if (voiceNarration) {
      soundEngine.speak(`${scenario.story} ${scenario.question}`);
    }
  }, [scenario, voiceNarration]);

  const handlePick = (opt: FeelingsScenario['options'][number]) => {
    if (solvedRef.current) return;
    const now = Date.now();
    if (firstMoveRef.current === null) {
      firstMoveRef.current = now - startRef.current;
      onFirstInteract?.();
    }
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setPickedId(opt.id);

    if (opt.isHelpful) {
      solvedRef.current = true;
      soundEngine.playSuccess();
      setFeedback({ tone: 'good', text: opt.feedback });
      window.setTimeout(() => {
        onComplete({
          correct: true,
          rtMs: now - startRef.current,
          firstMoveMs: firstMoveRef.current ?? now - startRef.current,
          attempts: nextAttempts,
          hintsUsed: hintLevel,
          errorType: 'none',
          meta: { scenarioId: scenario.id, selKind: 'interoception_regulation' },
        });
      }, 950);
    } else {
      soundEngine.playNeutralTryAgain();
      setFeedback({ tone: 'neutral', text: opt.feedback });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-3)', width: '100%', maxWidth: 760 }}>
      {/* Illustrated Story Card (BDA dyslexia-friendly spacing & audio-first button) */}
      <div
        className="card-raised"
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-4)',
          padding: 'var(--space-4)',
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
          <AvatarCharacter id={scenario.avatarId} jacketId={scenario.jacketId} theme={theme} size={84} />
          <span
            style={{
              fontSize: '0.78rem',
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

        <div style={{ flex: 1, minWidth: 240, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <p style={{ fontSize: '1.08rem', lineHeight: 1.55, letterSpacing: '0.015em' }}>
            {scenario.story}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '1.02rem', color: 'var(--accent)' }}>{scenario.question}</strong>
            <button
              type="button"
              className="btn-soft"
              style={{ minHeight: 38, paddingInline: 12, fontSize: '0.88rem' }}
              onClick={() => soundEngine.speakNow(`${scenario.story} ${scenario.question}`)}
            >
              <UiIcon name="sound_on" size={17} />
              <span>Read aloud</span>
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

      {/* Choice Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 'var(--space-3)', width: '100%' }}>
        {options.map((opt) => {
          const isPicked = pickedId === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handlePick(opt)}
              aria-pressed={isPicked}
              style={{
                flexDirection: 'column',
                alignItems: 'flex-start',
                textAlign: 'left',
                padding: 'var(--space-3) var(--space-4)',
                minBlockSize: 104,
                borderRadius: 'var(--radius-card)',
                borderWidth: 2,
                borderColor:
                  isPicked && opt.isHelpful
                    ? 'var(--good)'
                    : isPicked
                      ? 'var(--warn)'
                      : 'var(--border-strong)',
                background:
                  isPicked && opt.isHelpful
                    ? 'var(--good-tint)'
                    : 'var(--surface-raised)',
                gap: 6,
              }}
            >
              <span style={{ fontWeight: 600, fontSize: '0.98rem', lineHeight: 1.3 }}>{opt.label}</span>
              <span style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>{opt.detail}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
