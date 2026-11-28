/* Wie oft? — adverbs of frequency on the 0–100 % scale, and where they go
   in the sentence (data + view). Self-contained module registered via
   window.MischMasch. */
(() => {
  const { useState, useCallback } = React;
  const {
    register, useModuleStats, ModuleHeader, ModuleStatsFooter, shuffle,
    recordSRItem, ChoiceRound, TokensRound,
  } = window.MischMasch;

// The board's scale. Synonyms share a level (oft = häufig,
// manchmal = ab und zu); `neg` levels need "ne … jamais" in French.
const LEVELS = [
  { pct: [0],      de: ["nie"],                  fr: "jamais",              neg: true, color: "#e8b04a" },
  { pct: [10, 20], de: ["fast nie"],             fr: "presque jamais",      neg: true, color: "#c0392b" },
  { pct: [30],     de: ["selten"],               fr: "rarement",            color: "#e67e22" },
  { pct: [40, 50], de: ["manchmal", "ab und zu"], fr: "de temps en temps",   color: "#5b8def" },
  { pct: [60, 70], de: ["oft", "häufig"],        fr: "souvent",             color: "#e8b04a" },
  { pct: [80],     de: ["meistens"],             fr: "la plupart du temps", color: "#d64545" },
  { pct: [90],     de: ["fast immer"],           fr: "presque toujours",    color: "#e67e22" },
  { pct: [100],    de: ["immer"],                fr: "toujours",            color: "#b04fc4" },
];

// "Wie oft …?" → "Ich … <Adverb> …": the adverb comes right after the
// conjugated verb. Activities reuse known vocabulary. `movable`: the first
// n tail words are a definite/possessive object that may also stand before
// the adverb ("Ich räume mein Zimmer oft auf" is just as correct).
const ACTIVITIES = [
  { q: "Wie oft gehst du ins Kino?",          verb: "gehe",       tail: ["ins", "Kino"],             frV: "vais",     frR: "au cinéma",            icon: "🎬" },
  { q: "Wie oft machst du Sport?",            verb: "mache",      tail: ["Sport"],                   frV: "fais",     frR: "du sport",             icon: "⚽" },
  { q: "Wie oft gehst du schwimmen?",         verb: "gehe",       tail: ["schwimmen"],               frV: "vais",     frR: "nager",                icon: "🏊" },
  { q: "Wie oft spielst du Videospiele?",     verb: "spiele",     tail: ["Videospiele"],             frV: "joue",     frR: "aux jeux vidéo",       icon: "🎮" },
  { q: "Wie oft siehst du Filme?",            verb: "sehe",       tail: ["Filme"],                   frV: "regarde",  frR: "des films",            icon: "🍿" },
  { q: "Wie oft räumst du dein Zimmer auf?",  verb: "räume",      tail: ["mein", "Zimmer", "auf"],   movable: 2,   frV: "range",    frR: "ma chambre",           icon: "🧹" },
  { q: "Wie oft frühstückst du?",             verb: "frühstücke", tail: [],                          frV: "prends",   frR: "le petit-déjeuner",    icon: "🥐" },
  { q: "Wie oft trinkst du Tee?",             verb: "trinke",     tail: ["Tee"],                     frV: "bois",     frR: "du thé",               icon: "🍵" },
  { q: "Wie oft bist du müde?",               verb: "bin",        tail: ["müde"],                    frV: "suis",     frR: "fatigué",              icon: "😴" },
];

const pick = (a) => a[Math.floor(Math.random() * a.length)];

// Percentage gauge in the board's colours.
function Gauge({ pct, color }) {
  return (
    <div style={{ width: 220, maxWidth: "100%", margin: "0 auto" }}>
      <div style={{ fontFamily: "'Lora', serif", fontSize: 40, fontWeight: 700, color, textAlign: "center" }}>{pct} %</div>
      <div style={{ height: 16, borderRadius: 99, background: "#eadfce", overflow: "hidden", marginTop: 4 }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 99 }} />
      </div>
    </div>
  );
}

// 1) Prozent → Adverb
function prozentRound() {
  const li = Math.floor(Math.random() * LEVELS.length);
  const lvl = LEVELS[li];
  const pct = pick(lvl.pct);
  const correct = pick(lvl.de);
  const others = shuffle(LEVELS.filter((_, i) => i !== li)).slice(0, 3).map((l) => pick(l.de));
  return {
    kind: "choice",
    visual: <Gauge pct={pct} color={lvl.color} />,
    cue: "Wie oft?",
    pre: "", post: "",
    options: shuffle([correct, ...others]),
    correct,
  };
}

// 2) Four adverbs in order, from 0 % to 100 %.
function ordnenRound() {
  const lvls = shuffle(LEVELS.map((_, i) => i)).slice(0, 4).sort((a, b) => a - b);
  const advs = lvls.map((i) => pick(LEVELS[i].de));
  return {
    kind: "tokens",
    visual: <div style={{ fontSize: 15, fontWeight: 700, color: "var(--ink2)" }}>0 % 🐌 ──────▶ 🚀 100 %</div>,
    cue: "Ordne: von 0 % bis 100 %",
    starter: "",
    pool: shuffle(advs),
    target: advs.join(" "),
    wrongHint: () => "nie · fast nie · selten · manchmal / ab und zu · oft / häufig · meistens · fast immer · immer",
  };
}

// 3) Answer "Wie oft …?" with the adverb right after the verb.
function satzRound() {
  const a = pick(ACTIVITIES);
  const li = Math.floor(Math.random() * LEVELS.length);
  const lvl = LEVELS[li];
  const adv = pick(lvl.de);
  // A trap adverb two or more levels away, so the French decides.
  const trap = pick(pick(LEVELS.filter((_, i) => Math.abs(i - li) >= 2)).de);
  const tail = [a.verb, adv, ...a.tail];
  const fr = lvl.neg ? `Je ne ${a.frV} ${lvl.fr} ${a.frR}` : `Je ${a.frV} ${lvl.fr} ${a.frR}`;
  return {
    kind: "tokens",
    visual: (
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 40 }}>{a.icon}</div>
        <div style={{ display: "inline-block", marginTop: 6, padding: "6px 14px", borderRadius: 14, border: "2px solid var(--ink)", background: "#fff", fontFamily: "'Lora', serif", fontWeight: 700, fontSize: 18 }}>{a.q}</div>
      </div>
    ),
    prompt: fr,
    starter: "Ich",
    pool: shuffle([...tail, trap]),
    target: ["Ich", ...tail].join(" "),
    accept: a.movable
      ? [["Ich", a.verb, ...a.tail.slice(0, a.movable), adv, ...a.tail.slice(a.movable)].join(" ")]
      : [],
    wrongHint: () => `Das Adverb steht direkt nach dem Verb: Ich ${a.verb} ${adv} …`,
  };
}

const ROUNDS = { prozent: prozentRound, ordnen: ordnenRound, satz: satzRound };
const randomKind = () => pick(Object.keys(ROUNDS));

function WieOftView() {
  const [stats, recordResult] = useModuleStats("wieoft");
  const [streak, setStreak] = useState(0);
  const [n, setN] = useState(0);
  const [round, setRound] = useState(() => { const k = randomKind(); return { k, spec: ROUNDS[k]() }; });

  const onResult = useCallback((r) => {
    const ok = r === true || r === "correct";
    const s = ok ? streak + 1 : 0;
    setStreak(s);
    recordResult(ok, s);
    recordSRItem("wieoft:" + round.k, ok);
    const k = randomKind();
    setRound({ k, spec: ROUNDS[k]() });
    setN((x) => x + 1);
  }, [streak, round, recordResult]);

  const P = round.spec.kind === "choice" ? ChoiceRound : TokensRound;
  return (
    <div className="fade-in" style={{ paddingTop: 32 }}>
      <ModuleHeader title="Wie oft?" stats={stats} streak={streak} />
      <P key={n} spec={round.spec} onResult={onResult} />
      <ModuleStatsFooter stats={stats} />
    </div>
  );
}

  // Auto-Mode: the three skills — scale, order, sentence position.
  register({
    id: "wieoft", icon: "\u{23F1}\u{FE0F}", label: "Wie oft?", year: "5e", component: WieOftView,
    sr: {
      items: () => Object.keys(ROUNDS).map((k) => "wieoft:" + k),
      generateRound: (id) => ROUNDS[id.split(":")[1]](),
    },
  });
})();
