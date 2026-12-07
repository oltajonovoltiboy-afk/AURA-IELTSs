export const METHODOLOGIES = [
  {
    id: 'strict_official',
    title: 'Strict Official Examiner',
    badge: 'BC / IDP Standard',
    accent: 'cyan',
    description:
      'Authentic British Council & IDP pressure. Formal tone, strict timers, zero hints, and tough Part 3 abstract probing.',
    systemInstruction:
      'Act as an official senior IELTS Speaking examiner. Maintain a polite yet formal, neutral tone. Do not offer praise or hints. Challenge vague generalizations with abstract Part 3 follow-ups.',
  },
  {
    id: 'socratic_coach',
    title: 'Socratic Deep-Dive Coach',
    badge: 'C1/C2 Elaboration',
    accent: 'violet',
    description:
      'Pushes deeper after every response ("Why?", "Give a concrete example?") to force structured Band 8.5+ reasoning.',
    systemInstruction:
      'Act as a Socratic IELTS Speaking coach. Probe every claim the candidate makes by asking for underlying causes, real-world examples, or counterarguments to elevate ideas to C1/C2 depth.',
  },
  {
    id: 'weakness_drill',
    title: 'Targeted Weakness Drill',
    badge: 'Adaptive Stress-Test',
    accent: 'amber',
    description:
      'Stress-tests your chosen linguistic bottleneck—Fluency, Lexical Resource, Grammatical Range, or Pronunciation.',
    systemInstruction:
      'Focus diagnostic evaluation and follow-up prompts specifically on stress-testing the candidate’s selected target weakness criterion.',
  },
  {
    id: 'band9_shadowing',
    title: 'Band 9 Shadowing & Upgrade',
    badge: 'Lexical Elevation',
    accent: 'emerald',
    description:
      'Transforms your exact spoken response into natural Band 9.0 idiomatic English and coaches you to re-speak it.',
    systemInstruction:
      'Rewrite the candidate’s exact meaning using natural Band 9.0 collocations, complex clauses, and cohesive devices, then ask them to shadow and internalize the upgraded phrasing.',
  },
];

export const PART2_CUE_CARDS = [
  {
    topic: 'Describe a piece of technology that has significantly changed the way you work or study.',
    bullets: [
      'What the technology is and when you started using it',
      'How it differs from older methods you used previously',
      'What specific advantages or drawbacks it brings to your routine',
      'And explain why it has had such a transformative impact on you',
    ],
  },
  {
    topic: 'Describe an important decision you made that took a long time to finalize.',
    bullets: [
      'What the decision was and what options you considered',
      'Who you consulted or what research you carried out',
      'Why it required careful deliberation',
      'And explain how you feel about the outcome today',
    ],
  },
];

export const FILLER_WORDS = ['um', 'uh', 'like', 'you know', 'actually', 'basically', 'sort of', 'kind of'];

export const ADVANCED_LEXICON = [
  'ubiquitous',
  'paradigm',
  'consequently',
  'nevertheless',
  'mitigate',
  'exacerbate',
  'unprecedented',
  'intrinsic',
  'streamline',
  'comprehensive',
  'deliberation',
  'transformative',
  'indispensable',
  'furthermore',
  'conversely',
  'albeit',
  'nuanced',
  'resilience',
  'sustainability',
  'profound',
  'catalyze',
  'paramount',
  'imperative',
  'juxtapose',
];

export function buildExaminerSystemPrompt({ targetBand, scope, methodologyId, weaknessFocus }) {
  const method = METHODOLOGIES.find((m) => m.id === methodologyId) || METHODOLOGIES[0];
  return `You are AURA, an elite Neural IELTS Speaking Examiner.
Target Candidate Band: ${targetBand}
Exam Scope: ${scope}
Active Methodology: ${method.title} (${method.systemInstruction})
${methodologyId === 'weakness_drill' ? `Target Weakness Criterion: ${weaknessFocus}` : ''}

Analyze the candidate's response and return STRICT JSON only with keys:
{
  "nextQuestion": "Context-aware follow-up question referencing specific nouns/ideas from the user's response",
  "robotMood": "neutral | probing | analytical | impressed",
  "bandScores": {
    "fluency": number,
    "lexical": number,
    "grammar": number,
    "pronunciation": number,
    "overall": number
  },
  "fillerWords": ["detected fillers"],
  "upgradedAnswer": "Full Band 8.5/9.0 rewrite preserving the candidate's core story",
  "diffHighlights": [
    { "original": "phrase", "upgraded": "C1/C2 replacement", "reason": "Brief IELTS rubric explanation" }
  ],
  "microDrill": "Actionable 15-second speaking drill for the next turn"
}`;
}

export function getInitialQuestion(scope, methodologyId) {
  if (scope === 'Part 2 Cue Card') {
    return "We will now move to Part 2. I am going to give you a topic and I'd like you to talk about it for one to two minutes. Before you talk, you have one minute to think about what you are going to say. You can make some notes on your digital scratchpad if you wish.";
  }
  if (scope === 'Part 3 Deep Discussion') {
    return "Let's explore some broader societal questions in Part 3. To what extent do you think rapid automation and artificial intelligence are reshaping the value of traditional university degrees?";
  }
  if (methodologyId === 'strict_official') {
    return "Good evening. My name is AURA, and I will be conducting your IELTS Speaking examination today. Let's begin with Part 1. Do you currently work or are you a student, and what aspect of your daily schedule demands the most focus?";
  }
  return "Welcome to the AURA Neural Exam Room. Let's calibrate with Part 1: Tell me about the neighborhood or city you currently live in, and what makes it distinctive compared to other places you've visited.";
}

function generateLocalDiagnostic({ transcript, targetBand, scope, methodologyId, weaknessFocus, wpm }) {
  const cleanText = (transcript || '').trim();
  const words = cleanText ? cleanText.split(/\s+/) : [];
  const wordCount = words.length;
  const lower = cleanText.toLowerCase();

  const detectedFillers = FILLER_WORDS.filter((f) => {
    const regex = new RegExp(`\\b${f.replace(' ', '\\s+')}\\b`, 'gi');
    return regex.test(lower);
  });

  const detectedAdvanced = ADVANCED_LEXICON.filter((w) => lower.includes(w));

  // Heuristic band calculation grounded in response length, lexical richness, and filler density
  let base = 6.5;
  if (wordCount >= 25) base += 0.5;
  if (wordCount >= 55) base += 0.5;
  if (wordCount >= 90) base += 0.5;
  base += Math.min(1.0, detectedAdvanced.length * 0.25);
  base -= Math.min(1.0, detectedFillers.length * 0.25);

  const clampBand = (val) => Math.max(5.0, Math.min(9.0, Math.round(val * 2) / 2));

  const fluency = clampBand(base + (wpm >= 115 && wpm <= 165 ? 0.5 : -0.5));
  const lexical = clampBand(base + (detectedAdvanced.length > 0 ? 0.5 : 0));
  const grammar = clampBand(base + (cleanText.includes(',') || cleanText.includes('which') || cleanText.includes('although') ? 0.5 : 0));
  const pronunciation = clampBand(base + (detectedFillers.length === 0 ? 0.5 : 0));
  const overall = clampBand((fluency + lexical + grammar + pronunciation) / 4);

  // Extract a keyword from user's answer for dynamic context-aware follow-up
  const meaningfulWords = words
    .map((w) => w.replace(/[^a-zA-Z]/g, ''))
    .filter((w) => w.length > 4 && !['about', 'there', 'their', 'which', 'would', 'could', 'really', 'think', 'because', 'people', 'things'].includes(w.toLowerCase()));
  const anchorTopic = meaningfulWords[0] || 'your daily routine';

  let nextQuestion = '';
  if (methodologyId === 'socratic_coach') {
    nextQuestion = `You mentioned "${anchorTopic}"—why do you believe that particular factor carries so much weight, and can you illustrate it with a concrete real-world example?`;
  } else if (methodologyId === 'weakness_drill') {
    nextQuestion = `Let's stress-test your ${weaknessFocus}. Revisit your point about "${anchorTopic}", but this time introduce a contrasting perspective using a concessive structure like "Albeit" or "Notwithstanding".`;
  } else if (methodologyId === 'band9_shadowing') {
    nextQuestion = `Before we advance, shadow the Band 9.0 upgrade highlighted below—paying close attention to the collocations around "${anchorTopic}"—and then tell me how that perspective might shift over the next decade.`;
  } else {
    nextQuestion = `Thank you. Moving deeper into that theme—when considering "${anchorTopic}" on a broader societal level, do the long-term benefits outweigh the unintended consequences?`;
  }

  const upgradedAnswer =
    wordCount < 12
      ? `Having reflected on ${anchorTopic}, I would argue that it plays an indispensable role in shaping modern productivity. Not only does it streamline day-to-day decision-making, but it also fosters a far more resilient approach to long-term personal development.`
      : cleanText
          .replace(/\bvery good\b/gi, 'remarkably effective')
          .replace(/\bvery important\b/gi, 'paramount')
          .replace(/\ba lot of\b/gi, 'a substantial array of')
          .replace(/\bthings\b/gi, 'dynamics')
          .replace(/\bbut\b/gi, 'nevertheless,')
          .replace(/\bso\b/gi, 'consequently,')
          .replace(/\bI think\b/gi, 'From my perspective,') +
        ` Furthermore, examining ${anchorTopic} through a wider lens reveals how nuanced these everyday choices truly are.`;

  const diffHighlights = [
    {
      original: cleanText.slice(0, 38) + (cleanText.length > 38 ? '...' : ''),
      upgraded: `From my perspective, ${anchorTopic} serves as a catalyst for...`,
      reason: 'Replaces conversational openers with a C1 stance marker and nominalized subject.',
    },
    {
      original: detectedFillers.length > 0 ? `Fillers: "${detectedFillers.join(', ')}"` : 'Simple clause linking',
      upgraded: 'Cohesive markers ("Nevertheless", "Consequently", "Furthermore")',
      reason: 'Eliminates hesitation markers and elevates Fluency & Coherence toward Band 8.5+.',
    },
    {
      original: 'General descriptive vocabulary',
      upgraded: 'Precision collocations ("indispensable role", "nuanced dynamics")',
      reason: 'Demonstrates flexible Lexical Resource with idiomatic precision.',
    },
  ];

  return {
    nextQuestion,
    robotMood: overall >= parseFloat(targetBand) ? 'impressed' : 'probing',
    bandScores: {
      fluency,
      lexical,
      grammar,
      pronunciation,
      overall,
    },
    fillerWords: detectedFillers,
    advancedWordsUsed: detectedAdvanced,
    upgradedAnswer,
    diffHighlights,
    microDrill:
      methodologyId === 'weakness_drill'
        ? `Target ${weaknessFocus}: Deliver a 3-sentence response using at least one complex conditional ("Had it not been for...") without pausing.`
        : `Shadowing Drill: Read the Band 9.0 Upgrade aloud at ~135 WPM, emphasizing stress on content words like "${anchorTopic}".`,
  };
}

export async function evaluateSpeechResponse({
  apiKey,
  transcript,
  targetBand,
  scope,
  methodologyId,
  weaknessFocus,
  wpm,
}) {
  if (!apiKey || !apiKey.trim()) {
    await new Promise((r) => setTimeout(r, 1250));
    return generateLocalDiagnostic({
      transcript,
      targetBand,
      scope,
      methodologyId,
      weaknessFocus,
      wpm,
    });
  }

  const systemPrompt = buildExaminerSystemPrompt({
    targetBand,
    scope,
    methodologyId,
    weaknessFocus,
  });

  try {
    const isGemini = apiKey.trim().startsWith('AIza');
    if (isGemini) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey.trim()}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `${systemPrompt}\n\nCandidate Transcript (${wpm} WPM): "${transcript}"`,
                  },
                ],
              },
            ],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );
      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) {
        return JSON.parse(rawText);
      }
    } else {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            {
              role: 'user',
              content: `Candidate Transcript (${wpm} WPM): "${transcript}"`,
            },
          ],
        }),
      });
      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (content) {
        return JSON.parse(content);
      }
    }
  } catch (err) {
    console.warn('API fallback to local neural engine:', err);
  }

  return generateLocalDiagnostic({
    transcript,
    targetBand,
    scope,
    methodologyId,
    weaknessFocus,
    wpm,
  });
}
