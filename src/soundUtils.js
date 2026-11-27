// ============================================================
// soundUtils.js — helpers audio pour la Page 1
// ------------------------------------------------------------
// - playSfx(src)       : joue un bruitage "one-shot" (clics, bips,
//                        validations, photo.mp3, Croquer.mp3, etc.)
// - playSfxCapped(...)  : idem mais coupe le son en fondu après N ms
//                        (utilisé pour raccourcir Mystère1.mp3)
// - hoverSound(src)    : gestionnaire de sons de survol, un seul à
//                        la fois, avec fade-out du précédent
// ============================================================

// Chemins alignés sur la structure du projet :
//   images → public/assets/page1/   sons → public/audio/page1/
// (les noms avec espaces/accents sont encodés ici)
// Un nom qui commence par "/" est un chemin complet (ex. "/assets/chambre/Aa.png")
export const IMG = (name) =>
  name.startsWith("/") ? name : "/assets/page1/" + encodeURIComponent(name);
export const SND = (name) =>
  name.startsWith("/") ? name : "/audio/page1/" + encodeURIComponent(name);

// ---------- Bruitages one-shot (clics) ----------
export function playSfx(name, volume = 0.9) {
  if (!name) return;
  const a = new Audio(SND(name));
  a.volume = volume;
  // Le catch évite les erreurs "play() interrupted" dans la console
  a.play().catch(() => {});
  return a;
}

// ---------- Arrêter un son (et annuler ce qui devait suivre) ----------
function stopSound(a) {
  if (!a) return;
  a.__stopped = true; // whenDone n'appellera plus la suite
  try {
    a.pause();
  } catch {}
}

// ---------- Fin d'un son, de façon fiable ----------
// cb est appelé quand le son se termine (ou ne peut pas être lu).
// Filet de sécurité : durée du son + 0,5 s, au cas où « ended »
// n'arriverait jamais. Un son arrêté par stopSound() n'appelle pas cb.
function whenDone(a, cb) {
  let fired = false;
  const go = () => {
    if (fired || (a && a.__stopped)) return;
    fired = true;
    cb();
  };
  if (!a) {
    setTimeout(go, 0);
    return;
  }
  a.addEventListener("ended", go);
  a.addEventListener("error", go);
  const arm = () =>
    setTimeout(go, Number.isFinite(a.duration) ? a.duration * 1000 + 500 : 10000);
  if (a.readyState >= 1 && Number.isFinite(a.duration)) arm();
  else a.addEventListener("loadedmetadata", arm, { once: true });
  // Fichier qui ne charge jamais : on n'attend pas plus de 10 s
  setTimeout(() => {
    if (a.readyState < 1) go();
  }, 10000);
}

// ---------- Joue un son PUIS enchaîne (ex. Fermé.mp3 → image 2d) ----------
// cb est appelé à la fin du son (jamais coupé avant la fin).
export function playSfxThen(name, cb, volume) {
  const a = playSfx(name, volume);
  whenDone(a, cb);
  return a;
}

// ---------- Canal « un seul son à la fois » ----------
// Pour les images marquées exclusiveAudio (2b, 2c, 2d, maison, D1–D3).
// Trois places ; une seule s'entend à la fois, par ordre de priorité :
//  1. BRUITAGE   : son d'un clic (porte verrouillée, Fermé…)
//  2. FOND       : son d'ouverture de l'image affichée (pleurs.mp3,
//                  ambiance.mp3, Deep.mp3) — coupé quand l'image change
//  3. AMBIANCE   : son en boucle d'une image restée dessous dans la pile
//                  (ambianceglauque.mp3 de la maison, sous D1/D2/D3)
// Ce qui est masqué se met en pause et reprend là où il en était dès
// que la place au-dessus se libère. Un nouveau son remplace toujours
// le précédent de la même place : jamais deux sons en même temps.
const solo = { sfx: null, bed: null, ambient: null, ambientName: null };

function makeSound(name, volume = 0.9, loop = false) {
  const a = new Audio(SND(name));
  a.volume = volume;
  a.loop = loop;
  return a;
}

const alive = (a) => !!a && !a.__stopped && !a.ended;

// Fait jouer le son prioritaire et met les autres en pause
function refresh() {
  if (solo.sfx && !alive(solo.sfx)) solo.sfx = null;
  const top = [solo.sfx, solo.bed, solo.ambient].find(alive) || null;
  [solo.bed, solo.ambient].forEach((a) => {
    if (a && a !== top && !a.paused) a.pause();
  });
  if (top && top.paused) top.play().catch(() => {});
}

/** Coupe tout le canal (on sort des images exclusiveAudio) */
export function soloStop() {
  [solo.sfx, solo.bed, solo.ambient].forEach(stopSound);
  solo.sfx = solo.bed = solo.ambient = solo.ambientName = null;
}

/** L'image change : coupe son fond et son bruitage (pas l'ambiance) */
export function soloImageStop() {
  stopSound(solo.sfx);
  stopSound(solo.bed);
  solo.sfx = solo.bed = null;
  refresh();
}

/** Fond de l'image affichée (name vide : pas de fond) */
export function soloBed(name, volume) {
  stopSound(solo.bed);
  solo.bed = null;
  if (name) {
    const a = makeSound(name, volume);
    a.addEventListener("ended", refresh); // fond terminé → l'ambiance reprend
    solo.bed = a;
  }
  refresh();
}

/** Ambiance en boucle (null : l'arrêter) */
export function soloAmbient(name, volume = 0.8) {
  if (name && name === solo.ambientName && alive(solo.ambient)) return refresh();
  stopSound(solo.ambient);
  solo.ambient = name ? makeSound(name, volume, true) : null;
  solo.ambientName = name || null;
  refresh();
}

/**
 * Joue un bruitage seul (fond et ambiance en pause pendant ce temps).
 * resumeBed : false quand on quitte l'image juste après (Fermé → 2d),
 *             pour que le fond ne reprenne pas une fraction de seconde.
 * onEnd     : appelé à la fin du bruitage (pas s'il a été coupé).
 */
export function soloSfx(name, { volume, resumeBed = true, onEnd } = {}) {
  stopSound(solo.sfx);
  const a = name ? makeSound(name, volume) : null;
  solo.sfx = a;
  refresh();
  whenDone(a, () => {
    if (solo.sfx !== a) return; // remplacé entre-temps
    solo.sfx = null;
    if (resumeBed) refresh();
    if (onEnd) onEnd();
  });
  return a;
}

// ---------- Bruitage coupé en fondu après maxMs millisecondes ----------
// Laisse le fichier intact : on arrête juste la lecture plus tôt.
export function playSfxCapped(name, maxMs = 3000, volume = 0.9) {
  const a = playSfx(name, volume);
  if (!a) return;
  const fadeMs = 400; // durée du fondu de sortie
  setTimeout(() => {
    const fade = setInterval(() => {
      if (a.volume > 0.08) {
        a.volume = Math.max(0, a.volume - 0.08);
      } else {
        a.pause();
        clearInterval(fade);
      }
    }, 40);
  }, Math.max(0, maxMs - fadeMs));
  return a;
}

// ---------- Sons de survol (un seul à la fois, fade-out) ----------
let currentHover = null;
let fadeTimer = null;

function fadeOutAndStop(audio) {
  if (!audio) return;
  clearInterval(fadeTimer);
  fadeTimer = setInterval(() => {
    if (audio.volume > 0.05) {
      audio.volume = Math.max(0, audio.volume - 0.05);
    } else {
      audio.pause();
      clearInterval(fadeTimer);
    }
  }, 40);
}

export function hoverSound(name, volume = 0.35) {
  if (!name) return;
  // Si un autre son de survol joue, on le fond en sortie
  if (currentHover && !currentHover.paused) {
    fadeOutAndStop(currentHover);
  }
  const a = new Audio(SND(name));
  a.volume = volume;
  a.play().catch(() => {});
  currentHover = a;
  // Note : comme sur le cabinet, le son joue jusqu'au bout même si
  // la souris quitte la zone (on ne coupe rien au mouseleave)
}
