// ============================================================
// VhsFilter.jsx — filtre « cassette VHS » sur une image
// ------------------------------------------------------------
// En permanence, discret : lignes de balayage, grain, vignettage.
// Une fois toutes les 12 s (EFFECT_EVERY_MS) : un « effet » — une
// bande de tracking descend l'image en la décalant, et pendant son
// passage un glitch bref et mouvant (franges rouge / cyan, tranches
// qui tremblent, petit saut vertical, ligne de parasites).
//
// Utilisé sur la scène de la Chambre et sur les images marquées
// vhs: true dans chambreData.js (Aa, AaB, digicode 4261 2261).
// Une horloge commune à tous les filtres affichés garde le rythme
// des 12 s même quand on ouvre ou ferme une de ces images.
//
// - Ne bloque jamais les clics (pointer-events: none).
// - En pause quand une image est ouverte par-dessus (paused).
// - Aucun effet si le visiteur a demandé moins d'animations dans les
//   réglages de son système (prefers-reduced-motion).
// Réglages visuels : section « Filtre VHS » de styles.css.
// ============================================================
import { useEffect, useState } from "react";

export const EFFECT_EVERY_MS = 12000; // un effet toutes les 12 s
const BAND_MS = 2600; // passage de la bande (= durée dans styles.css)

const rand = (min, max) => min + Math.random() * (max - min);

// ---- Horloge commune à tous les filtres affichés ----
const clock = { subs: new Set(), timer: null };
function onEffect(fn) {
  clock.subs.add(fn);
  if (!clock.timer) {
    clock.timer = setInterval(
      () => clock.subs.forEach((f) => f()),
      EFFECT_EVERY_MS,
    );
  }
  return () => {
    clock.subs.delete(fn);
    // Un instant de grâce : si un autre filtre prend le relais tout de
    // suite (image ouverte ou fermée), l'horloge continue sans décalage.
    setTimeout(() => {
      if (clock.subs.size === 0 && clock.timer) {
        clearInterval(clock.timer);
        clock.timer = null;
      }
    }, 0);
  };
}

// Tire au hasard l'allure d'un glitch
function makeGlitch() {
  const count = 1 + Math.floor(Math.random() * 4); // 1 à 4 tranches
  const slices = Array.from({ length: count }, () => {
    const h = rand(1.5, 11); // hauteur de la tranche, en % de l'image
    return {
      top: rand(0, 100 - h),
      h,
      dx: (Math.random() < 0.5 ? -1 : 1) * rand(8, 45), // glissement (px)
      ms: Math.round(rand(60, 140)), // vitesse du tremblement
    };
  });
  return {
    id: Math.random(),
    slices,
    split: Math.random() < 0.75 ? Math.round(rand(3, 9)) : 0, // rouge / cyan (px)
    jump: Math.random() < 0.35, // petit saut vertical
    line: Math.random() < 0.6 ? rand(5, 95) : null, // ligne de parasites (%)
  };
}

export default function VhsFilter({ image, paused = false }) {
  const [band, setBand] = useState(null); // passage de la bande en cours
  const [glitch, setGlitch] = useState(null);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timers = new Set();
    const later = (fn, ms) => {
      const t = setTimeout(() => {
        timers.delete(t);
        fn();
      }, ms);
      timers.add(t);
    };
    const off = onEffect(() => {
      setBand(Math.random()); // la bande commence à descendre…
      later(() => {
        setGlitch(makeGlitch()); // …et le glitch tombe pendant son passage
        later(() => setGlitch(null), rand(250, 600));
      }, rand(400, 1400));
      later(() => setBand(null), BAND_MS);
    });
    return () => {
      off();
      timers.forEach(clearTimeout);
      setBand(null);
      setGlitch(null);
    };
  }, [paused]);

  return (
    <div className={`vhs${paused ? " is-paused" : ""}`} aria-hidden="true">
      {/* Filtres SVG : ne garder que le rouge, ou que le vert + bleu */}
      <svg className="vhs-defs" width="0" height="0" focusable="false">
        <filter id="vhs-red" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
          />
        </filter>
        <filter id="vhs-cyan" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"
          />
        </filter>
      </svg>

      {/* Bande de tracking : un passage par effet */}
      {band !== null && (
        <div key={band} className="vhs-track">
          <img src={image} alt="" draggable={false} />
        </div>
      )}

      {glitch && (
        <div
          key={glitch.id}
          className={`vhs-glitch${glitch.jump ? " is-jumping" : ""}`}
        >
          {glitch.split > 0 && (
            <div className="vhs-split" style={{ "--split": glitch.split + "px" }}>
              <img className="vhs-split-r" src={image} alt="" draggable={false} />
              <img className="vhs-split-c" src={image} alt="" draggable={false} />
            </div>
          )}
          {glitch.slices.map((s, i) => (
            <img
              key={i}
              className="vhs-slice"
              src={image}
              alt=""
              draggable={false}
              style={{
                clipPath: `inset(${s.top}% 0 ${100 - s.top - s.h}% 0)`,
                "--dx": s.dx + "px",
                animationDuration: s.ms + "ms",
              }}
            />
          ))}
          {glitch.line !== null && (
            <div className="vhs-line" style={{ top: glitch.line + "%" }} />
          )}
        </div>
      )}

      <div className="vhs-noise" />
      <div className="vhs-scanlines" />
      <div className="vhs-vignette" />
    </div>
  );
}
