/* Gute Ratschläge — giving advice with the imperative and with sollen
   (data + view). Self-contained module registered via window.MischMasch. */
(() => {
  const { useState, useCallback } = React;
  const {
    register, useModuleStats, ModuleHeader, ModuleStatsFooter, shuffle,
    recordSRItem, TokensRound,
  } = window.MischMasch;

// "Donner un conseil en allemand" (5e board):
//   1) L'impératif — 1st position, no pronoun, the du-form without its
//      ending: du stehst früher auf → Steh früher auf! · du isst → Iss!
//      (a separable prefix still goes to the end)
//   2) sollen + infinitive — ich soll Ø · du sollst · er/sie soll Ø ·
//      wir sollen · ihr sollt · sie sollen; the infinitive goes last:
//      Du sollst Milchprodukte essen.
//   3) with dass, sollst goes to the very end:
//      Ich denke, dass du Milchprodukte essen sollst.
//
// Each tip: imp / du / inf forms, `mid` = words between the verb and the
// infinitive (or the separable prefix `sep`), and the French for the
// imperative and the infinitive phrase ({se} = reflexive pronoun). `neg`
// tips are negative ("ne … pas" in French).
const TIPS = [
  { id: "aufstehen", problem: ["Ich komme immer zu spät.", "J'arrive toujours en retard.", "⏰"],
    imp: "Steh", du: "Stehst", inf: "aufstehen", sep: "auf", mid: ["früher"],
    frImp: "Lève-toi plus tôt !", frInf: "{se} lever plus tôt" },
  { id: "bett", problem: ["Ich bin immer müde.", "Je suis toujours fatigué.", "😴"],
    imp: "Geh", du: "Gehst", inf: "gehen", mid: ["früher", "ins", "Bett"],
    frImp: "Va au lit plus tôt !", frInf: "aller au lit plus tôt" },
  { id: "fruehstuecken", problem: ["Um zehn Uhr habe ich schon Hunger.", "À dix heures, j'ai déjà faim.", "🍽️"],
    imp: "Frühstücke", du: "Frühstückst", inf: "frühstücken", mid: ["jeden", "Tag"],
    frImp: "Prends le petit-déjeuner tous les jours !", frInf: "prendre le petit-déjeuner tous les jours" },
  { id: "regelmaessig", problem: ["Ich esse nie zu Mittag.", "Je ne déjeune jamais.", "🥪"],
    imp: "Iss", du: "Isst", wrongE: "Esse", inf: "essen", mid: ["regelmäßig"],
    frImp: "Mange régulièrement !", frInf: "manger régulièrement" },
  { id: "milch", problem: ["Ich esse nie Käse oder Jogurt.", "Je ne mange jamais de fromage ni de yaourt.", "🧀"],
    imp: "Iss", du: "Isst", wrongE: "Esse", inf: "essen", mid: ["Milchprodukte"],
    frImp: "Mange des produits laitiers !", frInf: "manger des produits laitiers" },
  { id: "sport", problem: ["Ich bin total gestresst.", "Je suis complètement stressé.", "😬"],
    imp: "Mach", du: "Machst", inf: "machen", mid: ["Sport"],
    frImp: "Fais du sport !", frInf: "faire du sport" },
  { id: "trinken", problem: ["Ich habe immer Durst.", "J'ai toujours soif.", "🥤"],
    imp: "Trink", du: "Trinkst", inf: "trinken", mid: ["viel", "Wasser"],
    frImp: "Bois beaucoup d'eau !", frInf: "boire beaucoup d'eau" },
  { id: "nutella", problem: ["Ich esse jeden Tag ein ganzes Glas Nutella.", "Je mange un pot entier de Nutella chaque jour.", "🍫"],
    imp: "Nimm", du: "Nimmst", wrongE: "Nehme", inf: "nehmen", mid: ["nicht", "so", "viel", "Nutella"], neg: true,
    frImp: "Ne prends pas autant de Nutella !", frInf: "prendre autant de Nutella" },
  { id: "uebertreiben", problem: ["Ich habe schon wieder Muskelkater.", "J'ai encore des courbatures.", "💪"],
    imp: "Übertreib", du: "Übertreibst", inf: "übertreiben", mid: ["nicht"], neg: true,
    frImp: "N'exagère pas !", frInf: "exagérer" },
  { id: "warten", problem: ["Ich mache meine Hausaufgaben immer am Sonntagabend.", "Je fais toujours mes devoirs le dimanche soir.", "📚"],
    imp: "Warte", du: "Wartest", inf: "warten", mid: ["nicht", "so", "lange"], neg: true,
    frImp: "N'attends pas si longtemps !", frInf: "attendre si longtemps" },
];

// sollen, and the French "devoir" in the conditional (= a piece of advice).
const PERSONS = [
  { de: "Ich", soll: "soll",    fr: "je",    dev: "devrais",   se: "me" },
  { de: "Du",  soll: "sollst",  fr: "tu",    dev: "devrais",   se: "te" },
  { de: "Er",  soll: "soll",    fr: "il",    dev: "devrait",   se: "se" },
  { de: "Sie", soll: "soll",    fr: "elle",  dev: "devrait",   se: "se" },
  { de: "Wir", soll: "sollen",  fr: "nous",  dev: "devrions",  se: "nous" },
  { de: "Ihr", soll: "sollt",   fr: "vous",  dev: "devriez",   se: "vous" },
  { de: "Sie", soll: "sollen",  fr: "ils",   dev: "devraient", se: "se", pl: true },
];
const SOLL_FORMS = ["soll", "sollst", "sollt", "sollen"];
const DASS = ["Ich denke, dass", "Ich finde, dass", "Ich meine, dass"];

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const capFr = (s) => s[0].toUpperCase() + s.slice(1);
// "tu devrais te lever plus tôt" / "tu ne devrais pas exagérer"
function frSollen(tip, p) {
  const inf = tip.frInf.replace("{se}", p.se);
  return tip.neg ? `${p.fr} ne ${p.dev} pas ${inf}` : `${p.fr} ${p.dev} ${inf}`;
}

function Problem({ tip, task }) {
  const [de, fr, emoji] = tip.problem;
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: 40 }}>{emoji}</div>
      <div style={{ display: "inline-block", marginTop: 6, padding: "6px 14px", borderRadius: 14, border: "2px solid var(--ink)", background: "#fff", fontFamily: "'Lora', serif", fontWeight: 700, fontSize: 18 }}>{de}</div>
      <div style={{ fontSize: 12, color: "var(--ink2)", marginTop: 4 }}>{fr}</div>
      {task && <div style={{ fontSize: 12, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 10 }}>{task}</div>}
    </div>
  );
}

// 1) Imperative: Steh früher auf! — traps: the du-form, the pronoun, and
//    for e→i verbs the made-up "Esse"/"Nehme".
function impRound() {
  const tip = pick(TIPS);
  const tail = [tip.imp, ...tip.mid, ...(tip.sep ? [tip.sep] : [])];
  const traps = [tip.du, "du", ...(tip.wrongE ? [tip.wrongE] : [])];
  return {
    kind: "tokens",
    visual: <Problem tip={tip} task="Donne un conseil — impératif" />,
    prompt: tip.frImp,
    starter: "",
    pool: shuffle([...tail, ...traps]),
    target: tail.join(" "),
    wrongHint: () => `Impératif : 1re position, pas de pronom, forme du « du » sans terminaison : du ${tip.du.toLowerCase()} → ${tip.imp}!` +
      (tip.sep ? ` · le préfixe « ${tip.sep} » va à la fin.` : ""),
  };
}

// 2) sollen + infinitive, any person (du with the friend's problem).
function sollenRound() {
  const tip = pick(TIPS);
  const p = Math.random() < 0.5 ? PERSONS[1] : pick(PERSONS);
  const tail = [p.soll, ...tip.mid, tip.inf];
  const traps = shuffle(SOLL_FORMS.filter((f) => f !== p.soll)).slice(0, 2);
  return {
    kind: "tokens",
    visual: p.de === "Du" ? <Problem tip={tip} task="Donne un conseil avec sollen" /> : null,
    cue: p.de === "Du" ? null : "Un conseil avec sollen",
    prompt: capFr(frSollen(tip, p)) + ".",
    starter: p.de,
    pool: shuffle([...tail, ...traps]),
    target: [p.de, ...tail].join(" "),
    wrongHint: () => "ich soll Ø · du sollst · er/sie soll Ø · wir sollen · ihr sollt · sie sollen — l'infinitif va à la fin.",
  };
}

// 3) Ich denke, dass du … essen sollst — sollst goes to the very end.
function dassRound() {
  const tip = pick(TIPS);
  const opener = pick(DASS);
  const tail = ["du", ...tip.mid, tip.inf, "sollst"];
  const trap = pick(["soll", "sollt", "sollen"]);
  const frOpen = opener.includes("finde") ? "Je trouve que" : "Je pense que";
  return {
    kind: "tokens",
    visual: <Problem tip={tip} task="Donne ton avis avec dass" />,
    prompt: `${frOpen} ${frSollen(tip, PERSONS[1])}.`,
    starter: opener,
    pool: shuffle([...tail, trap]),
    target: [opener, ...tail].join(" "),
    wrongHint: () => `Avec « dass », le verbe conjugué va tout à la fin : … dass du ${[...tip.mid, tip.inf].join(" ")} sollst.`,
  };
}

const ROUNDS = { imp: impRound, sollen: sollenRound, dass: dassRound };
const randomKind = () => pick(["imp", "imp", "sollen", "sollen", "dass"]);

function RatschlaegeView() {
  const [stats, recordResult] = useModuleStats("ratschlaege");
  const [streak, setStreak] = useState(0);
  const [n, setN] = useState(0);
  const [round, setRound] = useState(() => { const k = randomKind(); return { k, spec: ROUNDS[k]() }; });

  const onResult = useCallback((ok) => {
    const s = ok ? streak + 1 : 0;
    setStreak(s);
    recordResult(ok, s);
    recordSRItem("ratschlaege:" + round.k, ok);
    const k = randomKind();
    setRound({ k, spec: ROUNDS[k]() });
    setN((x) => x + 1);
  }, [streak, round, recordResult]);

  return (
    <div className="fade-in" style={{ paddingTop: 32 }}>
      <ModuleHeader title="Gute Ratschläge" stats={stats} streak={streak} />
      <TokensRound key={n} spec={round.spec} onResult={onResult} />
      <ModuleStatsFooter stats={stats} />
    </div>
  );
}

  // Auto-Mode: the three ways to give advice from the board.
  register({
    id: "ratschlaege", icon: "\u{1F4A1}", label: "Gute Ratschläge", year: "5e", component: RatschlaegeView,
    sr: {
      items: () => Object.keys(ROUNDS).map((k) => "ratschlaege:" + k),
      generateRound: (id) => ROUNDS[id.split(":")[1]](),
    },
  });
})();
