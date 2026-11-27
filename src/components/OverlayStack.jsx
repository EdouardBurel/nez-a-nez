// ============================================================
// OverlayStack.jsx — pile d'images en premier plan
// ------------------------------------------------------------
// Gère l'empilement des images (17 → 17c, 6 → AF1, 16 → 16b...).
// - Seule l'image du dessus est interactive.
// - Clic hors zone = ferme l'image du dessus (comme la Lightbox).
// - Chaque zone exécute une "action" déclarée dans page1Data.js.
// - type: "digicode" → rendu spécial avec saisie de code.
// Fondu d'apparition/disparition dans le même esprit que Lightbox.
// ============================================================
import { useEffect, useRef, useState } from "react";
import { overlays as page1Overlays } from "../data/page1Data.js";
import {
  IMG,
  SND,
  playSfx,
  playSfxCapped,
  playSfxThen,
  soloAmbient,
  soloBed,
  soloImageStop,
  soloSfx,
  soloStop,
} from "../soundUtils.js";
import inventory, { useInventory } from "../inventory.js";
import music from "../music.js";
import VhsFilter from "./VhsFilter.jsx";
import Digicode from "./Digicode.jsx";
import discovered from "../discovered.js";

const DEBUG =
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).has("debug");

function OverlayImage({ def, onAction, onClose }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Fondu d'entrée + bruitage d'ouverture
    const t = requestAnimationFrame(() => setVisible(true));

    // Images « un seul son à la fois » (exclusiveAudio) : le son
    // d'ouverture devient le fond de l'image (canal solo), coupé dès
    // que l'image change ou se ferme. L'ambiance d'une image restée
    // dessous (maison) reprend alors toute seule.
    if (def.exclusiveAudio) {
      soloBed(def.openSound);
      return () => {
        cancelAnimationFrame(t);
        soloImageStop();
      };
    }

    let stopOpenSound = null;
    if (def.openSound) {
      if (def.openSoundMaxMs) {
        playSfxCapped(def.openSound, def.openSoundMaxMs);
      } else {
        const audio = playSfx(def.openSound);
        // stopOnClose : couper ce son dès que l'image change ou
        // disparaît (option libre ; 2b/2c/2d utilisent exclusiveAudio).
        if (def.stopOnClose && audio) {
          stopOpenSound = () => {
            try {
              audio.pause();
              audio.currentTime = 0;
            } catch {}
          };
        }
      }
    }
    return () => {
      cancelAnimationFrame(t);
      if (stopOpenSound) stopOpenSound();
    };
  }, [def]);

  const handleZoneClick = (e, zone) => {
    e.stopPropagation();
    onAction(zone.action || { close: true });
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0,0,0,0.75)",
        opacity: visible ? 1 : 0,
        transition: "opacity 0.35s ease",
        cursor: "pointer",
      }}
    >
      <div
        style={{ position: "relative", maxWidth: "92vw", maxHeight: "92vh" }}
        // Les zones sont positionnées en % de l'image elle-même
      >
        <img
          src={IMG(def.image)}
          alt=""
          draggable={false}
          className={def.vhs ? "vhs-graded" : undefined}
          style={{
            display: "block",
            maxWidth: "92vw",
            maxHeight: "92vh",
            objectFit: "contain",
            userSelect: "none",
          }}
        />
        {/* vhs: true → même filtre VHS que la scène de la Chambre */}
        {def.vhs && <VhsFilter image={IMG(def.image)} />}
        {(def.zones || [])
          // hideIfHas : la zone disparaît une fois l'objet ramassé
          .filter((zone) => !(zone.hideIfHas && inventory.has(zone.hideIfHas)))
          .map((zone) => (
          <button
            key={zone.id}
            type="button"
            className={`hotspot${DEBUG ? " debug" : ""}`}
            onClick={(e) => handleZoneClick(e, zone)}
            aria-label={zone.title || zone.id}
            title={DEBUG ? zone.id : undefined}
            style={{
              position: "absolute",
              left: zone.left + "%",
              top: zone.top + "%",
              width: zone.width + "%",
              height: zone.height + "%",
            }}
          >
            {DEBUG && <span className="hotspot-id">{zone.id}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function OverlayStack({
  stack,
  setStack,
  onGoToPage,
  overlays = page1Overlays,
  scope = "p", // préfixe du compteur de masques ("p" page 1, "ch" chambre)
}) {
  useInventory(); // re-rendu quand l'inventaire change (hache ramassée…)

  // ---- Sons d'ambiance en boucle (def.ambientSound) ----
  // Jouent tant que l'image est dans la pile, même si une autre image
  // s'ouvre par-dessus. Ici : images SANS exclusiveAudio (ils se
  // mélangent aux autres sons) ; pour les images exclusiveAudio,
  // l'ambiance passe par le canal solo (voir plus bas).
  const ambient = useRef({}); // id → Audio
  useEffect(() => {
    const wanted = new Set(
      stack.filter(
        (id) => overlays[id]?.ambientSound && !overlays[id]?.exclusiveAudio,
      ),
    );
    Object.keys(ambient.current).forEach((id) => {
      if (!wanted.has(id)) {
        ambient.current[id].pause();
        delete ambient.current[id];
      }
    });
    wanted.forEach((id) => {
      if (ambient.current[id]) return;
      const a = new Audio(SND(overlays[id].ambientSound));
      a.loop = true;
      a.volume = overlays[id].ambientVolume ?? 0.8;
      a.play().catch(() => {});
      ambient.current[id] = a;
    });
  }, [stack, overlays]);
  useEffect(
    () => () => Object.values(ambient.current).forEach((a) => a.pause()),
    [],
  );

  // ---- Images « un seul son à la fois » (def.exclusiveAudio) ----
  // Tant qu'une de ces images est affichée, la musique de fond de la
  // page est suspendue (fondu), puis elle reprend quand on en sort.
  const topDef = stack.length > 0 ? overlays[stack[stack.length - 1]] : null;
  const exclusive = !!topDef?.exclusiveAudio;
  useEffect(() => {
    if (!exclusive) return;
    music.hold("solo");
    return () => {
      soloStop();
      music.release("solo");
    };
  }, [exclusive]);

  // Ambiance en boucle d'une image exclusiveAudio restée dans la pile
  // (ex. ambianceglauque.mp3 de la maison, sous D1/D2/D3) : elle se met
  // en pause pendant les autres sons et reprend ensuite.
  const soloAmbientId = exclusive
    ? [...stack]
        .reverse()
        .find((id) => overlays[id]?.exclusiveAudio && overlays[id]?.ambientSound)
    : undefined;
  useEffect(() => {
    const d = soloAmbientId ? overlays[soloAmbientId] : null;
    soloAmbient(d ? d.ambientSound : null, d?.ambientVolume);
  }, [soloAmbientId, overlays]);

  if (stack.length === 0) return null;
  const topId = stack[stack.length - 1];
  const def = overlays[topId];
  if (!def) return null;

  const closeTop = () => setStack((s) => s.slice(0, -1));

  // Certaines images (ex. 16b, révélée depuis la grille 16) doivent
  // se fermer DIRECTEMENT vers la pièce plutôt que de revenir à
  // l'image précédente de la pile.
  const closeOutside = def.closeToRoom ? () => setStack([]) : closeTop;

  // Sur une image exclusiveAudio, chaque son passe par le canal solo :
  // il coupe le précédent et met le fond en pause le temps de jouer.
  // action.volume (facultatif) règle le volume d'un son (0 à 1).
  const play = (name, volume) =>
    def.exclusiveAudio ? soloSfx(name, { volume }) : playSfx(name, volume);

  const runAction = (action) => {
    if (!action) return closeTop();

    // { pickUp: "hache" } → l'objet rejoint l'inventaire, l'image reste
    if (action.pickUp) {
      if (action.sound) play(action.sound, action.volume);
      inventory.add(action.pickUp);
      return;
    }

    // { requires: "hache", unlockFlag, locked: {...}, unlocked: {...} }
    // Il faut cliquer avec l'objet EN MAIN (pris dans l'inventaire).
    // Une fois ouvert (unlockFlag), plus besoin de l'objet.
    if (action.requires) {
      const ok =
        (action.unlockFlag && inventory.flag(action.unlockFlag)) ||
        inventory.isSelected(action.requires);
      if (!ok) return runAction(action.locked);
      inventory.deselect();
      if (action.unlockFlag) inventory.setFlag(action.unlockFlag);
      return runAction(action.unlocked);
    }

    // { soundFirst: "x.mp3", ... } → joue le son EN ENTIER, puis la suite
    if (action.soundFirst) {
      const { soundFirst, ...rest } = action;
      const next = () => runAction(rest);
      if (def.exclusiveAudio) {
        // On quitte l'image juste après : le fond ne doit pas reprendre
        soloSfx(soundFirst, { volume: action.volume, resumeBed: false, onEnd: next });
      } else {
        playSfxThen(soundFirst, next, action.volume);
      }
      return;
    }

    if (action.sound) play(action.sound, action.volume);
    if (action.goToPage) {
      // Petit délai pour laisser partir le son de validation
      setTimeout(() => {
        setStack([]);
        onGoToPage(action.goToPage);
      }, 400);
      return;
    }
    if (action.replace) {
      discovered.add(scope, String(action.replace)); // compteur de masques
      setStack((s) => [...s.slice(0, -1), String(action.replace)]);
      return;
    }
    if (action.open) {
      discovered.add(scope, String(action.open)); // compteur de masques
      setStack((s) => [...s, String(action.open)]);
      return;
    }
    if (action.close) return closeTop();
    if (action.closeAll) return setStack([]); // retour à la scène principale
    if (action.keepOpen) return; // son joué, image maintenue
  };

  if (def.type === "digicode") {
    return (
      <Digicode
        def={def}
        onSuccess={() => runAction(def.onSuccess)}
        onFail={() => runAction(def.onFail || { closeAll: true })}
        onClose={closeTop}
        debug={DEBUG}
      />
    );
  }

  return <OverlayImage def={def} onAction={runAction} onClose={closeOutside} />;
}
