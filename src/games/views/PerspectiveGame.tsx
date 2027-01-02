import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import { AvatarCharacter } from '../../components/AvatarArt';
import { UiIcon } from '../../components/Icons';
import { soundEngine } from '../../engine/audio';

type ToMStage =
  | 'diverse_desires'
  | 'diverse_beliefs'
  | 'knowledge_access'
  | 'false_belief'
  | 'hidden_emotion'
  | 'double_empathy';

interface PerspectiveScenario {
  id: string;
  stage: ToMStage;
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
 * 16 evidence-based Perspective-Taking & Double Empathy scenarios covering all 5 Wellman
 * Theory of Mind stages (Diverse Desires -> Diverse Beliefs -> Knowledge Access -> False Belief
 * -> Hidden Emotion) plus Damian Milton's neurodiversity-affirming Double Empathy & Plan B.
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
      { id: 'carrot', label: 'Crunchy carrot', isCorrect: false, feedback: 'Fox loves crunchy carrots — check what Rabbit said she likes!' },
      { id: 'none', label: 'An empty plate', isCorrect: false, feedback: 'Rabbit is ready for her favorite snack!' },
    ],
    hint: 'Check Rabbit’s speech bubble — what does Rabbit want?',
  },
  {
    id: 'recess_choice',
    stage: 'diverse_desires',
    minTier: 1,
    maxTier: 4,
    charA: { name: 'Bear', avatarId: 'bear', jacketId: 'green', bubble: 'I love swinging high!' },
    charB: { name: 'Owl', avatarId: 'owl', jacketId: 'purple', bubble: 'I love digging in the sand.' },
    story: 'Bear thinks swings are the best, while Owl loves the sandbox. It is Owl’s birthday pick at the park.',
    question: 'Where does Owl want to go first?',
    options: [
      { id: 'sandbox', label: 'The sandbox', isCorrect: true, feedback: 'Spot on! Different friends enjoy different play spots.' },
      { id: 'swings', label: 'The high swings', isCorrect: false, feedback: 'Bear loves swings, and Owl picked something else in her bubble!' },
      { id: 'parking', label: 'Back to the car', isCorrect: false, feedback: 'Owl is excited to play at the park — check her bubble!' },
    ],
    hint: 'Look at Owl’s speech bubble to see her favorite spot.',
  },
  {
    id: 'music_volume',
    stage: 'double_empathy',
    minTier: 1,
    maxTier: 5,
    charA: { name: 'Penguin', avatarId: 'penguin', jacketId: 'blue', bubble: 'I love big drums!' },
    charB: { name: 'Owl', avatarId: 'owl', jacketId: 'purple', bubble: 'Loud sounds hurt my ears.' },
    story: 'Penguin loves drumming loudly, and Owl’s ears hurt from loud sounds. Both friends want to play music.',
    question: 'What lets BOTH friends have fun together?',
    options: [
      { id: 'soft_or_hp', label: 'Tap softly or Owl wears cozy headphones', isCorrect: true, feedback: 'Great teamwork! Both friends’ sensory needs matter.' },
      { id: 'owl_leave', label: 'Ask Owl to go to another room', isCorrect: false, feedback: 'Both friends want to play together — there is a way that fits both!' },
      { id: 'louder', label: 'Drum louder until Owl gets used to it', isCorrect: false, feedback: 'Hurting someone’s ears does not help them enjoy music.' },
    ],
    hint: 'Look for an idea where BOTH Penguin and Owl feel comfortable.',
  },
  {
    id: 'lost_cat_belief',
    stage: 'diverse_beliefs',
    minTier: 2,
    maxTier: 5,
    charA: { name: 'Raccoon', avatarId: 'raccoon', jacketId: 'stripe', bubble: 'I think the kitten is under the porch.' },
    charB: { name: 'Fox', avatarId: 'fox', jacketId: 'yellow', bubble: 'I think the kitten is behind the bushes.' },
    story: 'Nobody knows yet where the playful kitten is hiding. Raccoon thinks she is under the porch, and Fox thinks she is behind the bushes.',
    question: 'Where will Raccoon look FIRST?',
    options: [
      { id: 'porch', label: 'Under the porch', isCorrect: true, feedback: 'Yes! People look where THEY think something is, even when a friend guesses differently.' },
      { id: 'bushes', label: 'Behind the bushes', isCorrect: false, feedback: 'That is Fox’s guess — check where Raccoon thinks the kitten is!' },
      { id: 'roof', label: 'Up on the roof', isCorrect: false, feedback: 'Check Raccoon’s speech bubble for his own guess.' },
    ],
    hint: 'Where does Raccoon believe the kitten is hiding?',
  },
  {
    id: 'rain_coat_belief',
    stage: 'diverse_beliefs',
    minTier: 2,
    maxTier: 6,
    charA: { name: 'Penguin', avatarId: 'penguin', jacketId: 'blue', bubble: 'Those gray clouds look rainy!' },
    charB: { name: 'Dragon', avatarId: 'dragon', jacketId: 'red', bubble: 'I think it will stay sunny.' },
    story: 'Penguin believes it is going to rain this afternoon, while Dragon believes it will stay dry.',
    question: 'Who is more likely to pack an umbrella in their backpack?',
    options: [
      { id: 'penguin', label: 'Penguin', isCorrect: true, feedback: 'Exactly! Our actions follow what we think is about to happen.' },
      { id: 'dragon', label: 'Dragon', isCorrect: false, feedback: 'Dragon thinks it will stay sunny, so he probably will not pack an umbrella.' },
      { id: 'neither', label: 'Neither of them', isCorrect: false, feedback: 'One of the friends thinks rain is coming — check their bubbles!' },
    ],
    hint: 'Who thinks rain is on the way?',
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
      { id: 'shells', label: 'Seashells', isCorrect: false, feedback: 'We know shells are inside, yet Ember has not peeked inside!' },
      { id: 'marbles', label: 'Glass marbles', isCorrect: false, feedback: 'Look at what the outside of the box shows Ember.' },
    ],
    hint: 'Ember has not opened the lid yet — what clue can Ember see?',
  },
  {
    id: 'secret_drawing_access',
    stage: 'knowledge_access',
    minTier: 3,
    maxTier: 7,
    charA: { name: 'Sparky', avatarId: 'sparky', jacketId: 'yellow', bubble: 'I drew a surprise dinosaur inside this folded card!' },
    charB: { name: 'Bear', avatarId: 'bear', jacketId: 'green', bubble: 'I just walked in and have not opened the card.' },
    story: 'Sparky drew a green dinosaur inside a folded card and taped it shut before Bear came into the room.',
    question: 'Does Bear know what picture is inside the folded card?',
    options: [
      { id: 'no_not_seen', label: 'No, because Bear has not seen inside it', isCorrect: true, feedback: 'Right! Seeing gives us knowledge — until Bear opens it, it is a surprise.' },
      { id: 'yes_dino', label: 'Yes, Bear already knows it is a dinosaur', isCorrect: false, feedback: 'We saw Sparky draw it, but Bear was not in the room yet!' },
      { id: 'yes_tree', label: 'Yes, Bear knows it is a tall tree', isCorrect: false, feedback: 'Remember: Bear has never looked inside the taped card.' },
    ],
    hint: 'Did Bear get to look inside the card yet?',
  },
  {
    id: 'hidden_ball',
    stage: 'false_belief',
    minTier: 4,
    maxTier: 8,
    charA: { name: 'Raccoon', avatarId: 'raccoon', jacketId: 'green', bubble: 'I left my ball in the red box.' },
    charB: { name: 'Bear', avatarId: 'bear', jacketId: 'yellow', bubble: 'I moved it to the blue basket while Raccoon was outside.' },
    story: 'Raccoon put his ball in the red box and went outside. While Raccoon was gone, Bear tidied up and put the ball in the blue basket.',
    question: 'Where will Raccoon look FIRST when he comes back?',
    options: [
      { id: 'red_box', label: 'In the red box', isCorrect: true, feedback: 'Spot on! Raccoon did not see Bear move it, so he still thinks it is in the red box.' },
      { id: 'blue_basket', label: 'In the blue basket', isCorrect: false, feedback: 'We know it is in the blue basket, but Raccoon was outside and did not see Bear move it!' },
      { id: 'outside', label: 'Outside on the grass', isCorrect: false, feedback: 'Remember where Raccoon himself placed the ball before going out.' },
    ],
    hint: 'Think about what Raccoon saw — did he see Bear move the ball?',
  },
  {
    id: 'moved_lunchbox',
    stage: 'false_belief',
    minTier: 4,
    maxTier: 9,
    charA: { name: 'Rabbit', avatarId: 'rabbit', jacketId: 'pink', bubble: 'I set my lunchbox on the round table.' },
    charB: { name: 'Penguin', avatarId: 'penguin', jacketId: 'blue', bubble: 'I put it in the fridge while Rabbit washed her hands.' },
    story: 'Rabbit left her lunchbox on the table and went to wash her hands. While she was gone, Penguin put it in the fridge to stay cool.',
    question: 'Where will Rabbit walk first to grab her lunch?',
    options: [
      { id: 'table', label: 'The round table', isCorrect: true, feedback: 'Yes! Because Rabbit did not see Penguin move it, she still expects it on the table.' },
      { id: 'fridge', label: 'The refrigerator', isCorrect: false, feedback: 'Penguin knows it is in the fridge, yet Rabbit was washing her hands in another room!' },
      { id: 'backpack', label: 'Her backpack hook', isCorrect: false, feedback: 'Check where Rabbit remembers putting her lunchbox.' },
    ],
    hint: 'Rabbit did not see Penguin move the lunchbox — where does she think it is?',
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
      { id: 'listening_way', label: 'Dragon is listening closely in the way his brain works best', isCorrect: true, feedback: 'Yes! Different brains focus differently — looking away can actually help someone listen!' },
      { id: 'bored', label: 'Dragon is bored and ignoring Sparky', isCorrect: false, feedback: 'Notice Dragon remembered every detail — looking away helped him listen!' },
      { id: 'mad', label: 'Dragon is angry at Sparky', isCorrect: false, feedback: 'Dragon enjoys Sparky’s story — eye contact just feels distracting for some brains.' },
    ],
    hint: 'Check Dragon’s speech bubble — why is he looking down?',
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
      { id: 'both_right', label: 'Both are right — they are seeing different sides', isCorrect: true, feedback: 'Yes! Two people can look at the exact same thing from different sides and both tell the truth.' },
      { id: 'only_mossy', label: 'Only Mossy is right', isCorrect: false, feedback: 'Owl really does see a blue star from her side!' },
      { id: 'only_owl', label: 'Only Owl is right', isCorrect: false, feedback: 'Mossy really sees a red circle from his side too!' },
    ],
    hint: 'Think about a card with two different pictures — one on the front, one on the back.',
  },
  {
    id: 'polite_smile_gift',
    stage: 'hidden_emotion',
    minTier: 6,
    maxTier: 10,
    charA: { name: 'Fox', avatarId: 'fox', jacketId: 'red', bubble: 'Thank you so much for the socks, Grandma!' },
    charB: { name: 'Grandma Owl', avatarId: 'owl', jacketId: 'purple', bubble: 'I knitted them just for you!' },
    story: 'Fox was hoping for a race car, and Grandma Owl lovingly knitted him striped socks. Inside Fox feels a little disappointed, yet he smiles warmly and says thank you.',
    question: 'Why did Fox smile even though he felt a bit disappointed inside?',
    options: [
      { id: 'care_grandma', label: 'He appreciated Grandma’s kindness and did not want to hurt her feelings', isCorrect: true, feedback: 'Insightful! Sometimes people feel two feelings at once — a bit bummed AND grateful for someone’s love.' },
      { id: 'forgot_car', label: 'He forgot what a race car is', isCorrect: false, feedback: 'Fox still remembers wanting a race car — he just cares about Grandma too!' },
      { id: 'socks_toy', label: 'He thinks the socks are a race car', isCorrect: false, feedback: 'Fox knows they are socks — notice how he cared about Grandma’s hard work.' },
    ],
    hint: 'Can someone feel a tiny bit disappointed inside while still being thankful on the outside?',
  },
  {
    id: 'brave_face_stage',
    stage: 'hidden_emotion',
    minTier: 6,
    maxTier: 10,
    charA: { name: 'Bubbles', avatarId: 'bubbles', jacketId: 'blue', bubble: 'Ready for the song!' },
    charB: { name: 'Mossy', avatarId: 'mossy', jacketId: 'green', bubble: 'You look super calm up there!' },
    story: 'Before the class play, Bubbles smiles and waves calmly, even though her knees feel shaky and nervous behind the curtain.',
    question: 'What does this show about feelings?',
    options: [
      { id: 'inside_diff', label: 'Someone can feel nervous inside even when their face looks calm', isCorrect: true, feedback: 'Spot on! We cannot always tell everything someone feels just from one quick look at their face.' },
      { id: 'never_nervous', label: 'Smiling people never feel nervous', isCorrect: false, feedback: 'Lots of brave people smile while feeling shaky inside!' },
      { id: 'tricking', label: 'Bubbles does not like the play', isCorrect: false, feedback: 'Bubbles is excited AND nervous at the same time!' },
    ],
    hint: 'Does a calm face always mean zero butterflies inside?',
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
      { id: 'help_directly', label: 'Help Fox fix the tower using clear, direct words', isCorrect: true, feedback: 'Yes! Direct communication is often meant to be super helpful, not mean — checking intent builds trust.' },
      { id: 'make_sad', label: 'Try to hurt Fox’s feelings', isCorrect: false, feedback: 'Notice Red Panda handed Fox a block to help — his words were direct, and his goal was kind!' },
      { id: 'knock_over', label: 'Knock the tower over', isCorrect: false, feedback: 'Red Panda wants the tower to stand strong!' },
    ],
    hint: 'Look at Red Panda’s actions too — he handed Fox a sturdy block!',
  },
  {
    id: 'two_dragons_fort',
    stage: 'double_empathy',
    minTier: 6,
    maxTier: 10,
    charA: { name: 'Dragon 1', avatarId: 'dragon', jacketId: 'red', bubble: 'I want a dark quiet reading cave.' },
    charB: { name: 'Dragon 2', avatarId: 'dragon', jacketId: 'yellow', bubble: 'I want a bright spaceship bridge!' },
    story: 'Two siblings both want to build a blanket fort in the living room, with two completely different ideas.',
    question: 'Which Plan B idea works for BOTH siblings?',
    options: [
      { id: 'two_rooms', label: 'Build a two-room fort: quiet dark cave + bright bridge', isCorrect: true, feedback: 'Brilliant Plan B! Combining both ideas means neither kid has to lose.' },
      { id: 'no_fort', label: 'Put all the blankets away and build nothing', isCorrect: false, feedback: 'Then both siblings feel bummed — try combining both ideas!' },
      { id: 'tug', label: 'Tug the blanket back and forth until it slips', isCorrect: false, feedback: 'Tugging breaks the fort — how can both ideas fit?' },
    ],
    hint: 'In Plan B problem solving, look for a solution where BOTH wishes fit.',
  },
  {
    id: 'info_dump_excitement',
    stage: 'double_empathy',
    minTier: 6,
    maxTier: 10,
    charA: { name: 'Ember', avatarId: 'ember', jacketId: 'red', bubble: 'And Jupiter has 95 moons and a giant storm!' },
    charB: { name: 'Rabbit', avatarId: 'rabbit', jacketId: 'pink', bubble: 'Whoa, I love space too — can I tell you my favorite moon?' },
    story: 'Ember gets super excited sharing planet facts nonstop because space is his favorite topic. Rabbit wants to share a fact too.',
    question: 'How can both friends enjoy their space chat together?',
    options: [
      { id: 'take_turns_facts', label: 'Ember pauses after a fact so Rabbit gets a turn to share too', isCorrect: true, feedback: 'Awesome! Sharing passions is joyful, and passing the talking ball back and forth lets both friends shine.' },
      { id: 'never_share_space', label: 'Ember stops talking about space forever', isCorrect: false, feedback: 'Loving space facts is wonderful — taking turns lets both friends enjoy it!' },
      { id: 'walk_away', label: 'Rabbit leaves without saying she wanted a turn', isCorrect: false, feedback: 'Asking kindly for a turn helps Ember notice and happily pass the mic!' },
    ],
    hint: 'Look for a way BOTH friends get to share their excitement about space.',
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
  onRapidGuessWarning,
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
  const completeTimerRef = useRef<number | null>(null);

  const fullReadAloudText = useMemo(() => {
    const bubbles = `${scenario.charA.name} says: ${scenario.charA.bubble}. ${scenario.charB.name} says: ${scenario.charB.bubble}.`;
    const choicesSpeech = options
      .map((opt, idx) => `Choice ${idx + 1}: ${opt.label}.`)
      .join(' ');
    return `${bubbles} ${scenario.story} ${scenario.question} ${choicesSpeech}`;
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

  const handlePick = (opt: PerspectiveScenario['options'][number]) => {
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

    if (opt.isCorrect) {
      solvedRef.current = true;
      soundEngine.playSuccess();
      setFeedback({ tone: 'good', text: opt.feedback });
      completeTimerRef.current = window.setTimeout(() => {
        completeTimerRef.current = null;
        onComplete({
          correct: nextAttempts === 1,
          rtMs: elapsed,
          firstMoveMs: firstMoveRef.current ?? elapsed,
          attempts: nextAttempts,
          hintsUsed: hintLevel,
          errorType: nextAttempts === 1 ? 'none' : 'distractor_perceptual',
          meta: { scenarioId: scenario.id, tomStage: scenario.stage },
        });
      }, 900);
    } else {
      soundEngine.playNeutralTryAgain();
      setFeedback({ tone: 'neutral', text: opt.feedback });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-3)', width: '100%', maxWidth: 800 }}>
      {/* Two-Character Comic Panel (tap any bubble to hear that character) */}
      <div className="card-raised" style={{ width: '100%', padding: 'var(--space-3) var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <div className="sel-characters-grid">
          {[scenario.charA, scenario.charB].map((ch) => (
            <button
              key={ch.name}
              type="button"
              className="tray sel-character-bubble"
              onClick={() => soundEngine.speakNow(`${ch.name} says: ${ch.bubble}`)}
              title={`Tap to hear ${ch.name}`}
            >
              <AvatarCharacter id={ch.avatarId} jacketId={ch.jacketId} theme={theme} size={60} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, textAlign: 'left' }}>
                <span style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--accent)' }}>{ch.name}</span>
                <span style={{ fontSize: '0.9rem', lineHeight: 1.32, color: 'var(--ink)' }}>“{ch.bubble}”</span>
              </div>
            </button>
          ))}
        </div>

        <p style={{ fontSize: '1.02rem', lineHeight: 1.52, letterSpacing: '0.015em' }}>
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

      <div className="sel-options-grid">
        {options.map((opt) => {
          const isPicked = pickedId === opt.id;
          return (
            <div
              key={opt.id}
              className={`sel-choice-wrap ${isPicked && opt.isCorrect ? 'good' : isPicked ? 'warn' : ''}`}
            >
              <button
                type="button"
                className="sel-choice-btn"
                onClick={() => handlePick(opt)}
                aria-pressed={isPicked}
              >
                <span style={{ fontWeight: 600, fontSize: '0.95rem', lineHeight: 1.35 }}>{opt.label}</span>
              </button>
              <button
                type="button"
                className="sel-choice-speak"
                aria-label={`Read choice: ${opt.label}`}
                title="Hear this choice"
                onClick={(e) => {
                  e.stopPropagation();
                  soundEngine.speakNow(opt.label);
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
