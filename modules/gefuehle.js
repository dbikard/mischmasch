/* Wie fühlst du dich? — the reflexive verb "sich fühlen" with the mood
   adjectives (data + view). Self-contained module registered via
   window.MischMasch. */
(() => {
  const { useState, useEffect, useCallback } = React;
  const {
    register, useModuleStats, ModuleHeader, ModuleStatsFooter,
    shuffle, capFirst, recordSRItem,
  } = window.MischMasch;

// Teaching points (5e board, "sich fühlen → se sentir"):
//   ich fühle mich · du fühlst dich · er/sie fühlt sich
//   wir fühlen uns · ihr fühlt euch · sie fühlen sich
// Both the verb ending and the reflexive pronoun change with the subject.
const PERSONS = [
  { id: "ich",   de: "ich", verb: "fühle",  refl: "mich", fr: "je me sens",         icon: "🙋" },
  { id: "du",    de: "du",  verb: "fühlst", refl: "dich", fr: "tu te sens",         icon: "👉" },
  { id: "er",    de: "er",  verb: "fühlt",  refl: "sich", fr: "il se sent",         icon: "👦" },
  { id: "sie",   de: "sie", verb: "fühlt",  refl: "sich", fr: "elle se sent",       icon: "👧", f: true },
  { id: "wir",   de: "wir", verb: "fühlen", refl: "uns",  fr: "nous nous sentons",  icon: "🙋🙋", pl: true },
  { id: "ihr",   de: "ihr", verb: "fühlt",  refl: "euch", fr: "vous vous sentez",   icon: "👉👉", pl: true },
  { id: "sie-pl", de: "sie", verb: "fühlen", refl: "sich", fr: "ils se sentent",     icon: "👦👧", pl: true },
];
const VERBS = ["fühle", "fühlst", "fühlt", "fühlen"];
const REFLS = ["mich", "dich", "sich", "uns", "euch"];

// fr: [masc, fem] — plural adds -s unless it ends in s/x; inv = invariable.
const MOODS = [
  { de: "glücklich", emoji: "😄", fr: ["heureux", "heureuse"] },
  { de: "gut",       emoji: "🙂", fr: ["bien"], inv: true },
  { de: "stark",     emoji: "💪", fr: ["fort", "forte"] },
  { de: "schlapp",   emoji: "😩", fr: ["à plat"], inv: true },
  { de: "schlecht",  emoji: "🤢", fr: ["mal"], inv: true },
  { de: "traurig",   emoji: "😢", fr: ["triste", "triste"] },
  { de: "fit",       emoji: "🤸", fr: ["en forme"], inv: true },
  { de: "nervös",    emoji: "😬", fr: ["nerveux", "nerveuse"] },
  { de: "müde",      emoji: "😴", fr: ["fatigué", "fatiguée"] },
  { de: "wütend",    emoji: "😡", fr: ["en colère"], inv: true },
];
function frAdj(mood, person) {
  if (mood.inv) return mood.fr[0];
  const a = mood.fr[person.f ? 1 : 0];
  return person.pl && !/[sx]$/.test(a) ? a + "s" : a;
}

// Questions from the "Kettenübung": the answer switches person
// (Wie fühlst du dich? → Ich fühle mich …).
const QUESTIONS = [
  { q: "Wie fühlst du dich?", answer: "ich" },
  { q: "Wie fühlt ihr euch?", answer: "wir" },
];

const pick = (a) => a[Math.floor(Math.random() * a.length)];

function gefuehleRound(personId) {
  // Half of the ich/wir rounds are asked as the question from the book.
  const q = QUESTIONS.find((x) => x.answer === personId);
  const asQuestion = q && Math.random() < 0.5;
  const person = PERSONS.find((p) => p.id === personId);
  const mood = pick(MOODS);
  const tail = [person.verb, person.refl, mood.de];
  const verbTraps = shuffle(VERBS.filter((v) => v !== person.verb)).slice(0, 2);
  const reflTraps = shuffle(REFLS.filter((r) => r !== person.refl)).slice(0, 2);
  return {
    person, mood,
    question: asQuestion ? q.q : null,
    starter: capFirst(person.de),
    target: [capFirst(person.de), ...tail].join(" "),
    pool: shuffle([...tail, ...verbTraps, ...reflTraps]),
    fr: `${person.fr} ${frAdj(mood, person)}`,
  };
}
const randomPersonId = () => pick(PERSONS).id;

// On a miss: the line of the conjugation table for this subject.
function gefuehleHint(round) {
  const p = round.person;
  return `${p.de} ${p.verb} ${p.refl} — ich mich · du dich · er/sie sich · wir uns · ihr euch · sie sich`;
}

function Prompt({ round }) {
  return (
    <div style={{ position: "relative", textAlign: "center" }}>
      <div style={{ fontSize: 54, lineHeight: 1.1 }}>
        <span style={{ fontSize: 34, verticalAlign: "middle", marginRight: 6 }}>{round.person.icon}</span>
        {round.mood.emoji}
      </div>
      {round.question ? (
        <div style={{ display: "inline-block", marginTop: 10, padding: "6px 14px", borderRadius: 14, border: "2px solid var(--ink)", background: "#fff", fontFamily: "'Lora', serif", fontWeight: 700, fontSize: 20 }}>
          {round.question}
        </div>
      ) : (
        <div style={{ fontFamily: "'Lora', serif", fontSize: 22, fontWeight: 700, marginTop: 8 }}>{round.fr}</div>
      )}
    </div>
  );
}

function GefuehleView() {
  const [round, setRound] = useState(null);
  const [tokens, setTokens] = useState([]);
  const [result, setResult] = useState(null);
  const [streak, setStreak] = useState(0);
  const [stats, recordResult] = useModuleStats("gefuehle");

  const nextRound = useCallback(() => {
    setRound(gefuehleRound(randomPersonId()));
    setTokens([]);
    setResult(null);
  }, []);
  useEffect(() => { nextRound(); }, [nextRound]);

  const addToken = (i) => { if (!result) setTokens((t) => [...t, i]); };
  const removeToken = (idx) => { if (!result) setTokens((t) => t.filter((_, j) => j !== idx)); };
  const clearTokens = () => { if (!result) setTokens([]); };

  const checkAnswer = () => {
    if (!round || result || tokens.length === 0) return;
    const phrase = [round.starter, ...tokens.map((i) => round.pool[i])].join(" ");
    const isCorrect = phrase === round.target;
    const newStreak = isCorrect ? streak + 1 : 0;
    setResult(isCorrect ? "correct" : "wrong");
    setStreak(newStreak);
    recordResult(isCorrect, newStreak);
    recordSRItem("gefuehle:" + round.person.id, isCorrect);
  };

  if (!round) return null;
  const slotClass = result === "correct" ? "time-slot-correct" : result === "wrong" ? "time-slot-wrong" : "";

  return (
    <div className="fade-in" style={{ paddingTop: 32 }}>
      <ModuleHeader title="Wie fühlst du dich?" stats={stats} streak={streak} />

      <div className="card" style={{ marginBottom: 16, padding: 22 }}>
        <Prompt round={round} />
        {result && (
          <div className="fade-in" style={{ marginTop: 10, textAlign: "center", fontSize: 17, fontWeight: 700, color: result === "correct" ? "var(--green)" : "var(--red)", position: "relative" }}>
            {round.target}.
            {round.question && <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink2)" }}>{round.fr}</div>}
          </div>
        )}
        {result === "wrong" && (
          <div className="fade-in" style={{ marginTop: 10, padding: "8px 12px", borderRadius: 10, background: "#fef5e7", fontSize: 12, fontWeight: 600, color: "var(--accent)", textAlign: "center", position: "relative" }}>
            {"\u{1F4A1}"} {gefuehleHint(round)}
          </div>
        )}
      </div>

      <div className={`time-slot ${slotClass}`}>
        <span className="time-token time-token-locked">{round.starter}</span>
        {tokens.map((i, idx) => (
          <button key={idx} className="time-token time-token-selected" onClick={() => removeToken(idx)} disabled={result !== null}>
            {round.pool[i]}
          </button>
        ))}
      </div>

      <div className="time-pool">
        {round.pool.map((w, i) => (
          <button key={i} className="time-token" onClick={() => addToken(i)} disabled={result !== null || tokens.includes(i)} style={tokens.includes(i) ? { opacity: 0.35 } : undefined}>
            {w}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", gap: 10 }}>
        {result ? (
          <button className="btn btn-primary" onClick={nextRound} style={{ flex: 1 }}>Next {"→"}</button>
        ) : (
          <>
            <button className="btn btn-outline" onClick={clearTokens} disabled={tokens.length === 0} style={{ flex: 1 }}>Clear</button>
            <button className="btn btn-primary" onClick={checkAnswer} disabled={tokens.length !== 3} style={{ flex: 2 }}>Check</button>
          </>
        )}
      </div>

      <ModuleStatsFooter stats={stats} />
    </div>
  );
}

  // Auto-Mode: one item per subject — each has its own verb ending and
  // reflexive pronoun.
  register({
    id: "gefuehle", icon: "\u{1F60A}", label: "Wie fühlst du dich?", year: "5e", component: GefuehleView,
    sr: {
      items: () => PERSONS.map((p) => "gefuehle:" + p.id),
      generateRound: (id) => {
        const round = gefuehleRound(id.split(":")[1]);
        return {
          kind: "tokens",
          visual: <Prompt round={round} />,
          starter: round.starter,
          pool: round.pool,
          target: round.target,
          wrongHint: () => gefuehleHint(round),
        };
      },
    },
  });
})();
