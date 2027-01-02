import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import { AvatarCharacter } from '../../components/AvatarArt';
import { UiIcon } from '../../components/Icons';
import { soundEngine } from '../../engine/audio';

interface PerspectiveScenario {
  id: string;
  stage: 'diverse_desires' | 'knowledge_access' | 'false_belief' | 'double_empathy' | 'plan_b';
  minTier: number;
  maxTier: number;
  charA: { name: string; avatarId: string; jacketId?: 'red' | 'blue' | 'yellow' | 'green' | 'purple' | 'pink' | 'stripe'; bubble: string };
  charB: { name: string; avatarId: string; jacketId?: 'red' | 'blue' | 'yellow' | 'green' | 'purple' | 'pink' | 'stripe'; bubble: string };
  story: string;
  question: string;
  options: Array<{
    id: string;
    label: string;
    isCorrect: boolean;
    feedback: string;
  }>;
  hint: string;
}

/**
 * Evidence-based Perspective-Taking & Double Empathy scenarios:
 * Combines Wellman's developmental Theory of Mind progression (diverse desires -> knowledge access
 * -> false belief) with Damian Milton's Double Empathy framework and Ross Greene's Plan B collaboration.
 */
const PERSPECTIVE_SCENARIOS: PerspectiveScenario[] = [
  {
    id: 'snack_prefs',
    stage: 'diverse_desires',
    minTier: 1,
    maxTier: 3,
    charA: { name: 'Fox', avatarId: 'fox', jacketId: 'red', bubble: 'Crunchy carrots!' },
    charB: { name: 'Rabbit', avatarId: 'rabbit', jacketId: 'pink', bubble: 'Soft bananas!' },
    story: 'Fox loves crunchy carrots, and Rabbit loves soft bananas. It is Rabbit’s turn to get a snack.',
    question: 'Which snack will make Rabbit happiest?',
    options: [
      { id: 'banana', label: 'Soft banana', isCorrect: true, feedback: 'Yes! Even though Fox loves carrots, Rabbit prefers soft bananas.' },
      { id: 'carrot', label: 'Crunchy carrot', isCorrect: false, feedback: 'Fox loves crunchy carrots — look at what Rabbit said she likes!' },
      { id: 'none', label: 'No snack at all', isCorrect: false, feedback: 'Rabbit is hungry for her favorite snack!' },
    ],
    hint: 'Check Rabbit’s speech bubble — what does Rabbit want?',
  },
  {
    id: 'music_volume',
    stage: 'double_empathy',
    minTier: 1,
    maxTier: 5,
    charA: { name: 'Penguin', avatarId: 'penguin', jacketId: 'blue', bubble: 'I love big drums!' },
    charB: { name: 'Owl', avatarId: 'owl', jacketId: 'purple', bubble: 'Loud sounds hurt my ears.' },
    story: 'Penguin loves drumming loudly, and Owl’s ears feel hurt by loud sounds. Both friends want to play music.',
    question: 'What lets BOTH friends have fun together?',
    options: [
      { id: 'soft_or_hp', label: 'Tap softly or Owl wears cozy headphones', isCorrect: true, feedback: 'Great teamwork! Both friends’ sensory needs matter.' },
      { id: 'owl_leave', label: 'Tell Owl she cannot play music', isCorrect: false, feedback: 'Both friends want to play — there is a way that works for both!' },
      { id: 'louder', label: 'Drum even louder so Owl gets used to it', isCorrect: false, feedback: 'Hurting someone’s ears does not help them enjoy music.' },
    ],
    hint: 'Look for an idea where BOTH Penguin and Owl feel comfortable.',
  },
  {
    id: 'hidden_ball',
    stage: 'false_belief',
    minTier: 3,
    maxTier: 7,
    charA: { name: 'Raccoon', avatarId: 'raccoon', jacketId: 'green', bubble: 'I left my ball in the red box.' },
    charB: { name: 'Bear', avatarId: 'bear', jacketId: 'yellow', bubble: 'I moved it to the blue basket while Raccoon was outside.' },
    story: 'Raccoon put his ball in the red box and went outside. While Raccoon was gone, Bear tidied up and put the ball in the blue basket.',
    question: 'Where will Raccoon look FIRST when he comes back?',
    options: [
      { id: 'red_box', label: 'In the red box', isCorrect: true, feedback: 'Spot on! Raccoon did not see Bear move it, so he still thinks it is in the red box.' },
      { id: 'blue_basket', label: 'In the blue basket', isCorrect: false, feedback: 'We know it is in the blue basket, but Raccoon was outside and did not see Bear move it!' },
      { id: 'outside', label: 'Outside in the yard', isCorrect: false, feedback: 'Remember where Raccoon himself placed the ball before going out.' },
    ],
    hint: 'Think about what Raccoon saw — did he see Bear move the ball?',
  },
  {
    id: 'looking_away_listening',
    stage: 'double_empathy',
    minTier: 4,
    maxTier: 9,
    charA: { name: 'Dragon', avatarId: 'dragon', jacketId: 'green', bubble: 'Looking at the floor helps me hear every word!' },
    charB: { name: 'Sparky', avatarId: 'sparky', jacketId: 'yellow', bubble: 'Oh! I thought looking away meant not listening.' },
    story: 'While Sparky tells an exciting story, Dragon looks down at his hands and repeats back every cool detail.',
    question: 'What is really happening for Dragon?',
    options: [
      { id: 'listening_way', label: 'Dragon is listening closely in the way his brain works best', isCorrect: true, feedback: 'Yes! Different brains listen differently — looking away can actually help someone focus!' },
      { id: 'bored', label: 'Dragon is bored and ignoring Sparky', isCorrect: false, feedback: 'Notice Dragon remembered every detail — looking away helped him listen!' },
      { id: 'mad', label: 'Dragon is angry at Sparky', isCorrect: false, feedback: 'Dragon likes Sparky’s story — eye contact just feels distracting for some brains.' },
    ],
    hint: 'Read Dragon’s thought bubble — why is he looking down?',
  },
  {
    id: 'closed_jar_knowledge',
    stage: 'knowledge_access',
    minTier: 3,
    maxTier: 7,
    charA: { name: 'Bubbles', avatarId: 'bubbles', jacketId: 'blue', bubble: 'This crayon box actually holds seashells!' },
    charB: { name: 'Ember', avatarId: 'ember', jacketId: 'red', bubble: 'Ooh, a closed crayon box!' },
    story: 'Bubbles put seashells inside a crayon box and closed the lid. Ember walks in for the first time and has never opened it.',
    question: 'What does Ember think is inside the closed box?',
    options: [
      { id: 'crayons', label: 'Crayons', isCorrect: true, feedback: 'Exactly! Ember only sees the crayon picture on the outside, so she expects crayons.' },
      { id: 'shells', label: 'Seashells', isCorrect: false, feedback: 'We know shells are inside, but Ember has not peeked inside yet!' },
      { id: 'sandwiches', label: 'Sandwiches', isCorrect: false, feedback: 'Look at what the outside of the box shows Ember.' },
    ],
    hint: 'Ember has not opened the lid yet — what clue can Ember see?',
  },
  {
    id: 'direct_honesty',
    stage: 'double_empathy',
    minTier: 5,
    maxTier: 10,
    charA: { name: 'Red Panda', avatarId: 'red_panda', jacketId: 'stripe', bubble: 'Your tower tilts left — add a block there!' },
    charB: { name: 'Fox', avatarId: 'fox', jacketId: 'red', bubble: 'Whoa, that sounded blunt at first.' },
    story: 'Red Panda speaks very directly because he wants Fox’s tower to stand tall. He hands Fox a sturdy block to help.',
    question: 'What was Red Panda trying to do?',
    options: [
      { id: 'help_directly', label: 'Help Fox fix the tower using direct, clear words', isCorrect: true, feedback: 'Yes! Direct communication is often meant to be super helpful, not mean — checking intent builds trust.' },
      { id: 'make_sad', label: 'Try to hurt Fox’s feelings', isCorrect: false, feedback: 'Notice Red Panda handed Fox a block to help — his words were direct, and his goal was helpful!' },
      { id: 'knock_over', label: 'Knock the tower over', isCorrect: false, feedback: 'Red Panda wants the tower to stand strong!' },
    ],
    hint: 'Look at Red Panda’s actions too — he handed Fox a sturdy block!',
  },
  {
    id: 'two_dragons_fort',
    stage: 'plan_b',
    minTier: 6,
    maxTier: 10,
    charA: { name: 'Dragon 1', avatarId: 'dragon', jacketId: 'red', bubble: 'I want a dark quiet reading cave.' },
    charB: { name: 'Dragon 2', avatarId: 'dragon', jacketId: 'yellow', bubble: 'I want a bright spaceship bridge!' },
    story: 'Two siblings both want to build a blanket fort in the living room, with two completely different ideas.',
    question: 'Which Plan B idea works for BOTH siblings?',
    options: [
      { id: 'two_rooms', label: 'Build a two-room fort: quiet dark cave + bright bridge', isCorrect: true, feedback: 'Brilliant Plan B! Combining both ideas means neither kid has to lose.' },
      { id: 'no_fort', label: 'Nobody gets to build a fort', isCorrect: false, feedback: 'Then both siblings feel bummed — try combining both ideas!' },
      { id: 'argue', label: 'Pull the blanket back and forth until it rips', isCorrect: false, feedback: 'Pulling back and forth breaks the fort — how can both ideas fit?' },
    ],
    hint: 'In Plan B problem solving, look for a solution where BOTH wishes fit.',
  },
  {
    id: 'same_block_different_view',
    stage: 'knowledge_access',
    minTier: 5,
    maxTier: 10,
    charA: { name: 'Mossy', avatarId: 'mossy', jacketId: 'green', bubble: 'From my side I see a red circle!' },
    charB: { name: 'Owl', avatarId: 'owl', jacketId: 'purple', bubble: 'From my side I see a blue star!' },
    story: 'A wooden card stands between Mossy and Owl. It has a red circle on one side and a blue star on the back.',
    question: 'Who is right about what is on the card?',
    options: [
      { id: 'both_right', label: 'Both are right — they are seeing different sides', isCorrect: true, feedback: 'Yes! Two people can look at the exact same thing from different sides and both be telling the truth.' },
      { id: 'only_mossy', label: 'Only Mossy is right', isCorrect: false, feedback: 'Owl really does see a blue star from her side!' },
      { id: 'owl_lying', label: 'Owl is making it up', isCorrect: false, feedback: 'Look at both sides of the card — neither friend is making it up!' },
    ],
    hint: 'Think about a card with two different pictures — one on the front, one on the back.',
  },
];

function shuffled<T>(arr: readonly T[], seed: number): T[] {
  const out = [...arr];
  let s = Math.abs(seed) + 7;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function PerspectiveGame({
  difficulty,
  theme,
  voiceNarration,
  hintLevel,
  puzzleSeed,
  onFirstInteract,
  onComplete,
}: GameComponentProps) {
  const scenario = useMemo(() => {
    const matching = PERSPECTIVE_SCENARIOS.filter(
      (s) => difficulty >= s.minTier && difficulty <= s.maxTier
    );
    const pool = matching.length > 0 ? matching : PERSPECTIVE_SCENARIOS;
    return pool[Math.abs(puzzleSeed) % pool.length];
  }, [difficulty, puzzleSeed]);

  const options = useMemo(
    () => shuffled(scenario.options, puzzleSeed * 19 + difficulty),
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

  const handlePick = (opt: PerspectiveScenario['options'][number]) => {
    if (solvedRef.current) return;
    const now = Date.now();
    if (firstMoveRef.current === null) {
      firstMoveRef.current = now - startRef.current;
      onFirstInteract?.();
    }
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setPickedId(opt.id);

    if (opt.isCorrect) {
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
          meta: { scenarioId: scenario.id, tomStage: scenario.stage },
        });
      }, 950);
    } else {
      soundEngine.playNeutralTryAgain();
      setFeedback({ tone: 'neutral', text: opt.feedback });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-3)', width: '100%', maxWidth: 800 }}>
      {/* Two-Character Comic Panel */}
      <div className="card-raised" style={{ width: '100%', padding: 'var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'var(--space-3)' }}>
          {[scenario.charA, scenario.charB].map((ch) => (
            <div
              key={ch.name}
              className="tray"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 14px',
                borderRadius: 18,
              }}
            >
              <AvatarCharacter id={ch.avatarId} jacketId={ch.jacketId} theme={theme} size={64} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--accent)' }}>{ch.name}</span>
                <span style={{ fontSize: '0.92rem', lineHeight: 1.35, color: 'var(--ink)' }}>“{ch.bubble}”</span>
              </div>
            </div>
          ))}
        </div>

        <p style={{ fontSize: '1.04rem', lineHeight: 1.55, letterSpacing: '0.015em' }}>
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
                textAlign: 'left',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 'var(--space-3) var(--space-4)',
                minBlockSize: 88,
                borderRadius: 'var(--radius-card)',
                borderWidth: 2,
                borderColor:
                  isPicked && opt.isCorrect
                    ? 'var(--good)'
                    : isPicked
                      ? 'var(--warn)'
                      : 'var(--border-strong)',
                background:
                  isPicked && opt.isCorrect
                    ? 'var(--good-tint)'
                    : 'var(--surface-raised)',
                fontWeight: 600,
                fontSize: '0.96rem',
                lineHeight: 1.35,
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
