/* Was passt nicht? — odd one out on the breakfast table (data + view).
   Self-contained module registered via window.MischMasch. */
(() => {
  const { useState, useEffect, useCallback } = React;
  const {
    register, useModuleStats, ModuleHeader, ModuleStatsFooter, shuffle, recordSRItem,
  } = window.MischMasch;

// Breakfast words (5e "Das Frühstück" + a few 6e drinks).
const FOOD = {
  brot:       ["das", "Brot", "le pain"],
  broetchen:  ["das", "Brötchen", "le petit pain"],
  butter:     ["die", "Butter", "le beurre"],
  marmelade:  ["die", "Marmelade", "la confiture"],
  nutella:    ["das", "Nutella", "le Nutella"],
  honig:      ["der", "Honig", "le miel"],
  kakao:      ["der", "Kakao", "le chocolat chaud"],
  tee:        ["der", "Tee", "le thé"],
  kaffee:     ["der", "Kaffee", "le café"],
  milch:      ["die", "Milch", "le lait"],
  apfelsaft:  ["der", "Apfelsaft", "le jus de pomme"],
  kaese:      ["der", "Käse", "le fromage"],
  jogurt:     ["der", "Jogurt", "le yaourt"],
  banane:     ["die", "Banane", "la banane"],
  apfel:      ["der", "Apfel", "la pomme"],
  zitrone:    ["die", "Zitrone", "le citron"],
  wurst:      ["die", "Wurst", "la saucisse"],
  schinken:   ["der", "Schinken", "le jambon"],
  salami:     ["die", "Salami", "le salami"],
  ei:         ["das", "Ei", "l'œuf"],
  tomate:     ["die", "Tomate", "la tomate"],
};
const name = (id) => `${FOOD[id][0]} ${FOOD[id][1]}`;

// Three words come from one group, the intruder from outside it. `avoid`
// keeps out intruders that could arguably belong (a tomato is a fruit…).
const GROUPS = [
  { id: "aufstrich", icon: "🍯", members: ["butter", "marmelade", "nutella", "honig"], why: "Die anderen streicht man aufs Brot.", fr: "Les autres se tartinent sur le pain.", avoid: ["kaese", "wurst"] },
  { id: "getraenk",  icon: "🥤", members: ["kakao", "tee", "kaffee", "milch", "apfelsaft"], why: "Die anderen sind Getränke.", fr: "Les autres sont des boissons.", avoid: ["jogurt"] },
  { id: "milch",     icon: "🥛", members: ["kaese", "milch", "jogurt", "butter"], why: "Die anderen sind Milchprodukte.", fr: "Les autres sont des produits laitiers.", avoid: ["kakao"] },
  { id: "obst",      icon: "🍎", members: ["banane", "apfel", "zitrone"], why: "Die anderen sind Obst.", fr: "Les autres sont des fruits.", avoid: ["tomate"] },
  { id: "wurst",     icon: "🥓", members: ["wurst", "schinken", "salami"], why: "Die anderen sind Wurst.", fr: "Les autres sont de la charcuterie.", avoid: [] },
];

// The answer must be unambiguous: no group may hold three of the four
// words other than the intended three.
function unambiguous(items, intruder) {
  return items.every((x) => {
    if (x === intruder) return true;
    const rest = items.filter((y) => y !== x);
    return !GROUPS.some((g) => rest.every((r) => g.members.includes(r)));
  });
}

function passtRound(groupId) {
  const g = GROUPS.find((x) => x.id === groupId);
  const outsiders = Object.keys(FOOD).filter((id) => !g.members.includes(id) && !g.avoid.includes(id));
  for (let i = 0; i < 50; i++) {
    const three = shuffle(g.members).slice(0, 3);
    const intruder = outsiders[Math.floor(Math.random() * outsiders.length)];
    const items = shuffle([...three, intruder]);
    if (unambiguous(items, intruder)) return { group: g, items, intruder };
  }
  return null;
}
const randomGroupId = () => GROUPS[Math.floor(Math.random() * GROUPS.length)].id;

function PasstNichtView() {
  const [round, setRound] = useState(null);
  const [picked, setPicked] = useState(null);
  const [streak, setStreak] = useState(0);
  const [stats, recordResult] = useModuleStats("passtnicht");

  const nextRound = useCallback(() => { setRound(passtRound(randomGroupId())); setPicked(null); }, []);
  useEffect(() => { nextRound(); }, [nextRound]);

  const choose = (id) => {
    if (picked) return;
    setPicked(id);
    const ok = id === round.intruder;
    const s = ok ? streak + 1 : 0;
    setStreak(s);
    recordResult(ok, s);
    recordSRItem("passtnicht:" + round.group.id, ok);
  };

  if (!round) return null;
  const ok = picked === round.intruder;

  return (
    <div className="fade-in" style={{ paddingTop: 32 }}>
      <ModuleHeader title="Was passt nicht?" stats={stats} streak={streak} />
      <div className="card" style={{ marginBottom: 16, padding: 20, textAlign: "center" }}>
        <div style={{ fontSize: 40, position: "relative" }}>🥐 🍳 🧃</div>
        <div style={{ fontFamily: "'Lora', serif", fontSize: 22, fontWeight: 700, marginTop: 4, position: "relative" }}>Was passt nicht?</div>
        {picked && (
          <div className="fade-in" style={{ marginTop: 10, position: "relative" }}>
            <div style={{ fontWeight: 700, fontSize: 17, color: ok ? "var(--green)" : "var(--red)" }}>
              {ok ? "Richtig! " : ""}{name(round.intruder)} passt nicht. {round.group.icon}
            </div>
            <div style={{ fontSize: 14, color: "var(--ink)", marginTop: 4 }}>{round.group.why}</div>
            <div style={{ fontSize: 12, color: "var(--ink2)", marginTop: 2 }}>{round.group.fr}</div>
          </div>
        )}
      </div>

      <div style={{ display: "grid", gap: 10, marginBottom: 16 }}>
        {round.items.map((id) => {
          let cls = "choice-btn";
          if (picked) { if (id === round.intruder) cls += " choice-correct"; else if (id === picked) cls += " choice-wrong"; }
          return (
            <button key={id} className={cls} onClick={() => choose(id)} disabled={!!picked}>
              {name(id)}
              {picked && <span style={{ display: "block", fontSize: 12, fontWeight: 500, opacity: 0.75 }}>{FOOD[id][2]}</span>}
            </button>
          );
        })}
      </div>

      {picked && <button className="btn btn-primary" style={{ width: "100%" }} onClick={nextRound}>Weiter {"→"}</button>}
      <ModuleStatsFooter stats={stats} />
    </div>
  );
}

  // Auto-Mode: one item per group.
  register({
    id: "passtnicht", icon: "\u{1F950}", label: "Was passt nicht?", year: "5e", component: PasstNichtView,
    sr: {
      items: () => GROUPS.map((g) => "passtnicht:" + g.id),
      generateRound: (id) => {
        const r = passtRound(id.split(":")[1]);
        return {
          kind: "choice",
          cue: "Was passt nicht?",
          pre: "",
          post: "passt nicht.",
          options: r.items.map(name),
          correct: name(r.intruder),
        };
      },
    },
  });
})();
