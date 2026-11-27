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
import { IMG, SND, playSfx, playSfxCapped, playSfxThen } from "../soundUtils.js";
import inventory, { useInventory } from "../inventory.js";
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
    let stopOpenSound = null;
    if (def.openSound) {
      if (def.openSoundMaxMs) {
        playSfxCapped(def.openSound, def.openSoundMaxMs);
      } else {
        const audio = playSfx(def.openSound);
        // stopOnClose : couper ce son dès que l'image change (ex. on
        // passe à 2c) ou disparaît (on quitte 2b). Ex. pleurs.mp3.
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
          style={{
            display: "block",
            maxWidth: "92vw",
            maxHeight: "92vh",
            objectFit: "contain",
            userSelect: "none",
          }}
        />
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
  // s'ouvre par-dessus (ex. house.png → D1/D2/D3).
  const ambient = useRef({}); // id → Audio
  useEffect(() => {
    const wanted = new Set(stack.filter((id) => overlays[id]?.ambientSound));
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

  if (stack.length === 0) return null;
  const topId = stack[stack.length - 1];
  const def = overlays[topId];
  if (!def) return null;

  const closeTop = () => setStack((s) => s.slice(0, -1));

  // Certaines images (ex. 16b, révélée depuis la grille 16) doivent
  // se fermer DIRECTEMENT vers la pièce plutôt que de revenir à
  // l'image précédente de la pile.
  const closeOutside = def.closeToRoom ? () => setStack([]) : closeTop;

  const runAction = (action) => {
    if (!action) return closeTop();

    // { pickUp: "hache" } → l'objet rejoint l'inventaire, l'image reste
    if (action.pickUp) {
      if (action.sound) playSfx(action.sound);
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
      playSfxThen(soundFirst, () => runAction(rest), action.maxWaitMs);
      return;
    }

    if (action.sound) playSfx(action.sound);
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
