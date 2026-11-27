// ============================================================
// Chambre.jsx — la chambre derrière la porte bleue (2d)
// ------------------------------------------------------------
// Même fonctionnement que Page1.jsx : les zones simples ouvrent la
// Lightbox, celles qui ont des interactions (Aa → AaB → digicode →
// maison) passent par OverlayStack.
// ============================================================
import { useCallback, useRef, useState } from "react";
import Scene from "./Scene.jsx";
import Lightbox from "./Lightbox.jsx";
import OverlayStack from "./OverlayStack.jsx";
import {
  chambreImage,
  chambreHotspots,
  chambreSoundZones,
  chambreOverlays,
} from "../data/chambreData.js";
import sounds from "../sounds.js";
import discovered from "../discovered.js";

export default function Chambre({ debug, onGoToPage }) {
  const [active, setActive] = useState(null);
  const [closing, setClosing] = useState(false);
  const [stack, setStack] = useState([]);
  const closeTimer = useRef(null);

  const openHotspot = useCallback((spot) => {
    sounds.play(spot.clickSound);
    discovered.add("ch", spot.id); // compteur de masques
    if (chambreOverlays[spot.id]) {
      setStack([String(spot.id)]);
      return;
    }
    clearTimeout(closeTimer.current);
    setClosing(false);
    setActive(spot);
  }, []);

  const closeLightbox = useCallback(() => {
    sounds.stop();
    setClosing(true);
    closeTimer.current = setTimeout(() => {
      setActive(null);
      setClosing(false);
    }, 320);
  }, []);

  return (
    <>
      <Scene
        image={chambreImage}
        alt="La chambre"
        hotspots={chambreHotspots}
        soundZones={chambreSoundZones}
        showNeon={false}
        vhs // filtre cassette VHS avec glitchs (VhsFilter.jsx)
        onSelect={openHotspot}
        debug={debug}
        paused={!!active || stack.length > 0}
      />

      {active && (
        <Lightbox spot={active} closing={closing} onClose={closeLightbox} />
      )}

      {/* Retour à la pièce précédente — les masques trouvés sont conservés */}
      <button
        type="button"
        className="back-toggle"
        onClick={() => onGoToPage("page1")}
        aria-label="Retourner à la pièce précédente"
        title="Retourner à la pièce précédente"
      >
        ⟵
      </button>

      <OverlayStack
        stack={stack}
        setStack={setStack}
        onGoToPage={onGoToPage}
        overlays={chambreOverlays}
        scope="ch"
      />
    </>
  );
}
