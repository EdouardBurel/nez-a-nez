// ============================================================
// PhoneBubble.jsx — bulle de BD d'un téléphone (voir data/phones.js)
// ------------------------------------------------------------
// - Joue audio/phones/<code>.mp3 et écrit ".../<code>" au même
//   rythme : la dernière lettre apparaît quand le son se termine
//   (calé sur la position de lecture réelle du son).
// - La musique de fond se met en pause (fondu) pendant le message.
// - Texte sélectionnable pour le copier-coller ; une fois complet,
//   un clic dessus sélectionne toute l'adresse.
// - Se ferme d'un clic en dehors de la bulle, ou avec Échap.
// Doit être placée dans un conteneur en position relative : la
// pointe de la bulle se pose sur le haut de la zone du téléphone.
// ============================================================
import { useEffect, useRef, useState } from "react";
import { SND } from "../soundUtils.js";
import music from "../music.js";

const PHONE_VOLUME = 0.6; // volume des messages
const FALLBACK_MS = 10000; // si le son ne peut pas être lu : 10 s d'écriture

export default function PhoneBubble({ phone, onClose }) {
  const text = ".../" + phone.code;
  const [shown, setShown] = useState(0); // nombre de lettres écrites
  const [done, setDone] = useState(false);
  const bubbleRef = useRef(null);

  // Son + écriture synchronisée
  useEffect(() => {
    const audio = new Audio(SND("/audio/phones/" + phone.code + ".mp3"));
    audio.volume = PHONE_VOLUME;
    music.hold("phone");
    let raf = 0;
    let fallbackStart = null; // son impossible à lire → écriture au temps
    let finished = false;

    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      setShown(text.length);
      setDone(true);
      music.release("phone"); // la musique revient, la bulle reste
    };
    const tick = () => {
      let p = 0;
      if (fallbackStart !== null) {
        p = (performance.now() - fallbackStart) / FALLBACK_MS;
      } else if (audio.duration > 0 && Number.isFinite(audio.duration)) {
        p = audio.currentTime / audio.duration;
      }
      if (p >= 1) return finish();
      setShown(Math.floor(p * text.length));
      raf = requestAnimationFrame(tick);
    };
    const fail = () => {
      if (fallbackStart === null) fallbackStart = performance.now();
    };

    audio.addEventListener("ended", finish);
    audio.addEventListener("error", fail);
    audio.play().catch(fail);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      audio.removeEventListener("ended", finish);
      audio.removeEventListener("error", fail);
      audio.pause();
      music.release("phone");
    };
  }, [phone.code, text.length]);

  // Fermeture : clic en dehors de la bulle, ou Échap
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onDown = (e) => {
      if (bubbleRef.current && !bubbleRef.current.contains(e.target)) closeRef.current();
    };
    const onKey = (e) => e.key === "Escape" && closeRef.current();
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  // Pointe de la bulle : au milieu du haut de la zone du téléphone
  const { zone, side = "right" } = phone;
  return (
    <div
      ref={bubbleRef}
      className={`phone-bubble is-${side}`}
      style={{ left: zone.left + zone.width / 2 + "%", top: zone.top + "%" }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="phone-bubble-body">
        <p className={`phone-bubble-text${done ? " is-done" : ""}`}>
          <span>{text.slice(0, shown)}</span>
          {!done && <span className="phone-bubble-caret" aria-hidden="true" />}
          <span className="phone-bubble-rest" aria-hidden="true">
            {text.slice(shown)}
          </span>
        </p>
        {/* Lecteurs d'écran : l'adresse complète une fois révélée */}
        <span className="visually-hidden" aria-live="polite">
          {done ? text : ""}
        </span>
      </div>
    </div>
  );
}
