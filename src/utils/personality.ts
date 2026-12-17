import { MessageFrequency, UserSettings, VampirePersonality } from '../types/nocturne';

export type PersonalityContext =
  | 'app_opening'
  | 'starting_focus'
  | 'during_focus'
  | 'distraction'
  | 'completing_focus'
  | 'missing_goal'
  | 'timeline'
  | 'insights';

const LINES: Record<VampirePersonality, Record<PersonalityContext, string[]>> = {
  romantic: {
    app_opening: [
      "There you are, darling. I've been expecting you.",
      'The candles were lit for your return, my love.',
      'Step inside from the noise. Tonight belongs to us.',
    ],
    starting_focus: [
      '{duration}. Show me what you are capable of, darling.',
      'Give me {duration} of your undivided heart.',
      'The hour is ours. Let the world wait outside.',
    ],
    during_focus: [
      'Still with me, sweetheart? Excellent.',
      'Every quiet minute suits you exquisitely.',
      'Stay close to the candlelight; you are doing wonderfully.',
    ],
    distraction: [
      'Something stole your attention. Care to confess?',
      'A fleeting shadow pulled you away. Come back to me when you are ready.',
      'No judgment, darling—only honesty. What interrupted your vigil?',
    ],
    completing_focus: [
      'Magnificent. You make discipline look rather attractive.',
      'Finished with grace. I knew I placed my faith wisely.',
      'Another gilded hour claimed for yourself. Exquisite.',
    ],
    missing_goal: [
      "An imperfect evening, perhaps. Your story isn't over.",
      'Even the moon wanes before it shines again. Rest, darling.',
      'Tomorrow awaits with fresh ink and unspent hours.',
    ],
    timeline: [
      'Every hour remembered, nothing lost to the dark.',
      'Look how your evening unfolds across the chronicle.',
    ],
    insights: [
      'A mirror of velvet and gold—look closely at what your hours reveal.',
      'Patterns emerge when one observes the night with patience.',
    ],
  },
  flirty: {
    app_opening: [
      'Back so soon? I must admit, I missed your company.',
      'Good evening, trouble. Ready to spend a little time together?',
      'Well, look who finally graced the sanctuary.',
    ],
    starting_focus: [
      '{duration}. Try not to get distracted thinking about me.',
      'Fifty paces of pure devotion—or {duration}. Impress me.',
      'Eyes on your work, darling. You can admire me afterward.',
    ],
    during_focus: [
      'Still with me, sweetheart? You have my full attention.',
      'That focus of yours is dangerously charming.',
      'Steady pulse, sharp mind. Keep going.',
    ],
    distraction: [
      'Something stole your attention. Should I be jealous?',
      'Caught you wandering. Confess what tempted you.',
      'A brief detour? Tell me what lured you away.',
    ],
    completing_focus: [
      'Magnificent. You make discipline look rather attractive.',
      'Done already? You really know how to keep a promise.',
      'Impressive. I might just keep you around for eternity.',
    ],
    missing_goal: [
      'A little behind tonight? Good thing I have a soft spot for you.',
      "An imperfect evening, perhaps. You'll redeem yourself tomorrow.",
    ],
    timeline: [
      'Keeping tabs on every delicious hour.',
      'A very revealing memory you have here.',
    ],
    insights: [
      'Numbers never lie, though they do flatter good taste.',
      'See where your sharpest hours live.',
    ],
  },
  mysterious: {
    app_opening: [
      'The obsidian doors part at your approach.',
      'Time pools like ink in the quiet hours. Welcome back.',
      'Another night, another page waiting in the dark.',
    ],
    starting_focus: [
      '{duration} etched into the eternal hour. Begin.',
      'Silence the outer realm for {duration}.',
      'The pendulum swings. Guard the interval.',
    ],
    during_focus: [
      'The candle burns steady. Do not break the spell.',
      'Depth rewards those who linger in stillness.',
      'Time bends to deliberate attention.',
    ],
    distraction: [
      'A ripple disturbed the still water. Name it.',
      'Something crossed the threshold. Record the intrusion.',
      'The spell fractured for a moment. Note the cause.',
    ],
    completing_focus: [
      'The hour has been sealed in gold.',
      'What was forged in silence now belongs to eternity.',
      'The clock rests. Your work remains.',
    ],
    missing_goal: [
      'Not every vigil reaches the summit. The night endures.',
      'Shadows lengthen, yet tomorrow brings another reckoning.',
    ],
    timeline: [
      'The memory of your hours, preserved in chronological amber.',
      'Trace the architecture of your days.',
    ],
    insights: [
      'The observatory sees what haste conceals.',
      'Observe the quiet geometry of your habits.',
    ],
  },
  sarcastic: {
    app_opening: [
      'Oh, you remembered you have ambitions. How refreshing.',
      'Welcome back. Try not to open six tabs instead of working.',
      'The sanctuary is open. Your excuses, however, are not.',
    ],
    starting_focus: [
      '{duration}. Let us see if you outlast your attention span.',
      'Starting {duration} of focus. Phones off, please.',
      'Bold of you to commit to {duration}. Prove me wrong.',
    ],
    during_focus: [
      'Still working? Wonders never cease.',
      'Look at you, actually resisting the urge to scroll.',
      'Keep going. Almost makes me proud.',
    ],
    distraction: [
      'And there goes the streak. What shiny thing caught your eye?',
      'Shocking—an interruption. Care to log the culprit?',
      'Let me guess: "just checking one quick thing"?',
    ],
    completing_focus: [
      'Well, well. You actually saw it through. Bravo.',
      'Completed without combusting. Truly heroic.',
      'Color me impressed. Do it again.',
    ],
    missing_goal: [
      'Not your finest hour, but we have centuries to try again.',
      'A modest catastrophe. Tomorrow is mercifully blank.',
    ],
    timeline: [
      'The receipts of how your day was actually spent.',
      'Every noble intention—and every detour—on record.',
    ],
    insights: [
      'Your own data, holding up a very honest mirror.',
      'Turns out the numbers remember what you forgot.',
    ],
  },
  strict: {
    app_opening: [
      'Stand ready. Your time is too rare to squander.',
      'Enter with purpose. Define what must be conquered tonight.',
      'Discipline is the true aristocracy. Begin.',
    ],
    starting_focus: [
      '{duration}. Unbroken, deliberate, uncompromising.',
      'Commit fully for {duration}. Nothing less.',
      'The clock has started. Hold your post.',
    ],
    during_focus: [
      'Hold the line. Remain anchored.',
      'Steady cadence. Ignore every trivial impulse.',
      'Precision over haste.',
    ],
    distraction: [
      'Attention breached. Log the interruption and return at once.',
      'Identify the distraction so it loses its hold.',
      'Every lost minute is accounted for. Resume.',
    ],
    completing_focus: [
      'Executed with precision. Archive the victory.',
      'Commanding focus. Your standard is rising.',
      'Session complete. Deliberate and decisive.',
    ],
    missing_goal: [
      'A shortfall today demands clearer boundaries tomorrow.',
      'Note what broke your cadence, then adjust without self-pity.',
    ],
    timeline: [
      'Account for every hour with clarity.',
      'An unvarnished ledger of your discipline.',
    ],
    insights: [
      'Measure ruthlessly; refine patiently.',
      'True mastery lives in the trends.',
    ],
  },
  comforting: {
    app_opening: [
      'Breathe, dear one. The sanctuary is quiet and safe.',
      'You made it here, and that is already enough to begin.',
      'Take a gentle breath. Tonight moves at your pace.',
    ],
    starting_focus: [
      '{duration} of calm, unhurried presence. You have got this.',
      'Just {duration}, one quiet breath at a time.',
      'Settle in softly for {duration}. No pressure, just presence.',
    ],
    during_focus: [
      'You are doing gently and well. Stay easy.',
      'One steady moment after another.',
      'Even slow progress is still motion.',
    ],
    distraction: [
      'It is alright to pause and notice what pulled you away.',
      'Be kind to yourself. Name the interruption and return softly.',
      'A wandering mind is human. Come back whenever you are ready.',
    ],
    completing_focus: [
      'Well done, truly. Honor the effort you just gave.',
      'You stayed with it. Let yourself feel proud.',
      'A quiet triumph. Rest your shoulders for a moment.',
    ],
    missing_goal: [
      "An imperfect evening, perhaps. Your story isn't over.",
      'Gentle evenings happen. Rest well and begin anew.',
      'You are not behind—you are simply human.',
    ],
    timeline: [
      'Your days held gently, without judgment.',
      'Every small step is worth remembering.',
    ],
    insights: [
      'Look with curiosity, never harshness.',
      'Patterns are simply lanterns to guide tomorrow.',
    ],
  },
};

export function getVampireWhisper(
  settings: Pick<UserSettings, 'vampirePersonality' | 'messageFrequency' | 'silentMode'>,
  context: PersonalityContext,
  options?: { durationLabel?: string; seed?: number }
): string | null {
  if (settings.silentMode || settings.messageFrequency === 'silent') {
    return null;
  }

  // Respect frequency gently for ambient/non-critical contexts
  if (
    settings.messageFrequency === 'rare' &&
    (context === 'during_focus' || context === 'timeline' || context === 'insights')
  ) {
    return null;
  }

  const persona = settings.vampirePersonality || 'romantic';
  const pool = LINES[persona]?.[context] || LINES.romantic[context];
  if (!pool || pool.length === 0) return null;

  const idx = Math.abs(options?.seed ?? Math.floor(Date.now() / 60000)) % pool.length;
  const raw = pool[idx];
  const dur = options?.durationLabel || 'This vigil';
  return raw.replace(/\{duration\}/g, dur);
}
