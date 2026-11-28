/* Buchstabensalat — unscramble a noun (TROB → Brot), then pick its article.
   Works on the vocabulary of any category (gets `words` / `categories`
   as props). Self-contained module registered via window.MischMasch. */
(() => {
  const { useState, useEffect, useMemo, useCallback } = React;
  const {
    register, useModuleStats, ModuleHeader, ModuleStatsFooter, shuffle,
    wordCats, wordsInYear, categoryYears, loadYear, saveYear, YearTabs,
  } = window.MischMasch;

const DEFAULT_CAT = "fruehstueck";
const BS_CSS = `.bs-shake { animation: bsShake 0.4s; }
@keyframes bsShake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-8px); } 75% { transform: translateX(8px); } }`;
// Tile face: capitals like the worksheet, but keep ß (its capital is "SS").
const face = (ch) => (ch === "ß" ? "ß" : ch.toUpperCase());

// Scramble-able nouns: a gender article and a single plain word (first
// "/" variant), 3–12 letters.
function nounOf(w) {
  if (!w.article) return null;
  const de = w.de.split("/")[0].trim();
  return /^[A-Za-zÄÖÜäöüß]{3,12}$/.test(de) ? { word: w, de, article: w.article, fr: w.fr } : null;
}

function scramble(de) {
  const letters = de.split("");
  for (let i = 0; i < 12; i++) {
    const s = shuffle(letters.map((ch, idx) => ({ ch, idx })));
    if (s.map((x) => x.ch).join("").toLowerCase() !== de.toLowerCase()) return s;
  }
  return letters.map((ch, idx) => ({ ch, idx })).reverse();
}

function BuchstabensalatView({ words = [], categories = [] }) {
  const [stats, recordResult] = useModuleStats("buchstabensalat");
  const years = useMemo(() => categoryYears(categories), [categories]);
  const [yearPick, setYearPick] = useState(loadYear);
  const year = years.includes(yearPick) ? yearPick : null;

  const nouns = useMemo(
    () => wordsInYear(words, categories, year).map(nounOf).filter(Boolean),
    [words, categories, year],
  );
  // Categories (of this year) holding at least 3 such nouns.
  const cats = useMemo(() => categories.filter((c) => (!year || !c.year || c.year === year) &&
    nouns.filter((n) => wordCats(n.word).includes(c.id)).length >= 3), [categories, nouns, year]);
  const [catPick, setCatPick] = useState(DEFAULT_CAT);
  const cat = cats.some((c) => c.id === catPick) ? catPick : null;
  const pool = useMemo(() => (cat ? nouns.filter((n) => wordCats(n.word).includes(cat)) : nouns), [nouns, cat]);

  const [round, setRound] = useState(null);
  const [built, setBuilt] = useState([]);      // indexes into round.tiles
  const [phase, setPhase] = useState("spell");  // spell | article | done
  const [bad, setBad] = useState(false);        // full word, wrong order
  const [tip, setTip] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [picked, setPicked] = useState(null);
  const [streak, setStreak] = useState(0);

  const nextRound = useCallback(() => {
    if (pool.length === 0) { setRound(null); return; }
    const n = pool[Math.floor(Math.random() * pool.length)];
    setRound({ ...n, tiles: scramble(n.de) });
    setBuilt([]); setPhase("spell"); setBad(false); setTip(false); setRevealed(false); setPicked(null);
  }, [pool]);
  useEffect(() => { nextRound(); }, [nextRound]);

  const finish = (ok) => {
    const s = ok ? streak + 1 : 0;
    setStreak(s);
    recordResult(ok, s);
    setPhase("done");
  };

  const tapTile = (i) => {
    if (phase !== "spell" || built.includes(i)) return;
    const next = [...built, i];
    setBuilt(next);
    if (next.length === round.tiles.length) {
      const typed = next.map((j) => round.tiles[j].ch).join("");
      if (typed.toLowerCase() === round.de.toLowerCase()) {
        setPhase("article");
      } else {
        setBad(true);
        setTimeout(() => { setBuilt([]); setBad(false); }, 700);
      }
    }
  };
  const untap = (k) => { if (phase === "spell" && !bad) setBuilt((b) => b.slice(0, k)); };
  const reveal = () => { setRevealed(true); setBuilt(round.tiles.map((t, j) => j).sort((a, b) => round.tiles[a].idx - round.tiles[b].idx)); setPhase("article"); };
  const pickArticle = (a) => { if (phase !== "article") return; setPicked(a); finish(a === round.article && !revealed); };

  const changeYear = (y) => { setYearPick(y); saveYear(y); };

  if (!round) {
    return (
      <div className="fade-in" style={{ paddingTop: 32 }}>
        <ModuleHeader title="Buchstabensalat" stats={stats} streak={streak} />
        <YearTabs years={years} year={year} onChange={changeYear} />
        <div className="card" style={{ padding: 28, textAlign: "center" }}>
          <p style={{ color: "var(--ink2)", position: "relative" }}>Keine Wörter mit Artikel hier.</p>
        </div>
      </div>
    );
  }

  const doneOk = phase === "done" && picked === round.article && !revealed;
  const slotState = phase === "spell" ? (bad ? "time-slot-wrong" : "") : "time-slot-correct";

  return (
    <div className="fade-in" style={{ paddingTop: 32 }}>
      <style>{BS_CSS}</style>
      <ModuleHeader title="Buchstabensalat" stats={stats} streak={streak} />
      <YearTabs years={years} year={year} onChange={changeYear} />
      {cats.length > 1 && (
        <div className="cat-chips" style={{ marginBottom: 12 }}>
          <button className={`cat-chip ${!cat ? "active" : ""}`} onClick={() => setCatPick(null)}>Alle</button>
          {cats.map((c) => (
            <button key={c.id} className={`cat-chip ${cat === c.id ? "active" : ""}`} onClick={() => setCatPick(c.id)}>{c.name}</button>
          ))}
        </div>
      )}

      <div className="card" style={{ marginBottom: 14, padding: 20, textAlign: "center" }}>
        <div style={{ fontSize: 12, color: "var(--ink2)", textTransform: "uppercase", letterSpacing: 1, fontWeight: 700, position: "relative" }}>Buchstabensalat 🥗</div>
        <div style={{ fontFamily: "'Lora', serif", fontSize: 30, fontWeight: 700, letterSpacing: 4, color: "var(--ink2)", opacity: 0.6, margin: "6px 0", position: "relative" }}>
          {round.tiles.map((t) => face(t.ch)).join("")}
        </div>
        {(tip || phase !== "spell") && (
          <div className="fade-in" style={{ fontSize: 15, color: "var(--ink2)", fontWeight: 600, position: "relative" }}>🇫🇷 {round.fr}</div>
        )}
        {phase === "done" && (
          <div className="fade-in" style={{ marginTop: 8, fontSize: 22, fontWeight: 700, fontFamily: "'Lora', serif", color: doneOk ? "var(--green)" : "var(--red)", position: "relative" }}>
            {doneOk ? "🎉 " : ""}{round.article} {round.de}
          </div>
        )}
      </div>

      <div className={`time-slot ${slotState} ${bad ? "bs-shake" : ""}`} style={{ minHeight: 56, justifyContent: "center" }}>
        {phase === "article" || phase === "done" ? (
          <span className="time-token time-token-locked" style={{ fontSize: 20 }}>{picked || "___"}</span>
        ) : null}
        {built.length === 0 && phase === "spell" ? (
          <span className="time-slot-empty">Tippe die Buchstaben in der richtigen Reihenfolge</span>
        ) : (
          <span style={{ display: "inline-flex", gap: 4, flexWrap: "wrap" }}>
            {built.map((j, k) => (
              <button key={k} className="time-token time-token-selected" style={{ minWidth: 34, padding: "8px 6px" }} onClick={() => untap(k)}>
                {phase === "spell" ? face(round.tiles[j].ch) : round.de[k]}
              </button>
            ))}
          </span>
        )}
      </div>

      {phase === "spell" && (
        <>
          <div className="time-pool">
            {round.tiles.map((t, i) => (
              <button key={i} className="time-token" style={{ minWidth: 42, fontSize: 20, opacity: built.includes(i) ? 0.25 : 1 }} onClick={() => tapTile(i)} disabled={built.includes(i)}>
                {face(t.ch)}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setTip(true)} disabled={tip}>💡 Tipp</button>
            <button className="btn btn-outline" style={{ flex: 1 }} onClick={reveal}>Lösung</button>
          </div>
        </>
      )}

      {phase === "article" && (
        <>
          <div style={{ textAlign: "center", fontWeight: 700, margin: "4px 0 10px" }}>Super! Und der Artikel?</div>
          <div style={{ display: "flex", gap: 10 }}>
            {["der", "die", "das"].map((a) => (
              <button key={a} className="btn btn-outline" style={{ flex: 1, fontSize: 18 }} onClick={() => pickArticle(a)}>{a}</button>
            ))}
          </div>
        </>
      )}

      {phase === "done" && (
        <button className="btn btn-primary" style={{ width: "100%" }} onClick={nextRound}>Weiter {"→"}</button>
      )}

      <ModuleStatsFooter stats={stats} />
    </div>
  );
}

  register({
    id: "buchstabensalat", icon: "\u{1F521}", label: "Buchstabensalat", component: BuchstabensalatView,
  });
})();
