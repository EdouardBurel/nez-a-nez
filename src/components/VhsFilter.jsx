// ============================================================
// VhsFilter.jsx — filtre « cassette VHS » sur l'image d'une scène
// ------------------------------------------------------------
// En permanence : lignes de balayage, grain qui fourmille, vignettage
// qui papillote, et une bande de « tracking » qui descend lentement
// en décalant l'image.
// De temps en temps (toutes les 2,5 à 7 s, au hasard) : un glitch
// bref et mouvant — couleurs qui se dédoublent (rouge / cyan),
// tranches de l'image qui tremblent de gauche à droite, petit saut
// vertical, ligne de parasites. Parfois deux sursauts d'affilée.
//
// - Ne bloque jamais les clics (pointer-events: none).
// - En pause quand une image est ouverte par-dessus (paused).
// - Pas de glitch si le visiteur a demandé moins d'animations dans
//   les réglages de son système (prefers-reduced-motion).
// Réglages visuels : section « Filtre VHS » de styles.css.
// ============================================================
import { useEffect, useState } from "react";

const rand = (min, max) => min + Math.random() * (max - min);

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

export default function VhsFilter({ image, paused }) {
  const [glitch, setGlitch] = useState(null);

  // Glitchs au hasard
  useEffect(() => {
    if (paused) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let t;
    const later = (fn, ms) => {
      t = setTimeout(fn, ms);
    };
    const loop = () =>
      later(() => {
        setGlitch(makeGlitch());
        later(() => {
          setGlitch(null);
          if (Math.random() < 0.3) {
            // second sursaut, juste après le premier
            later(() => {
              setGlitch(makeGlitch());
              later(() => {
                setGlitch(null);
                loop();
              }, rand(100, 280));
            }, rand(60, 160));
          } else {
            loop();
          }
        }, rand(180, 600));
      }, rand(2500, 7000));
    loop();
    return () => {
      clearTimeout(t);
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

      {/* Bande de tracking qui descend lentement en décalant l'image */}
      <div className="vhs-track">
        <img src={image} alt="" draggable={false} />
      </div>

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
