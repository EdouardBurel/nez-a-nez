// ============================================================
// chambreData.js — configuration de la page « Chambre »
// ------------------------------------------------------------
// On y arrive par la porte bleue 2d (après la porte en bois 2c
// ouverte à la hache). Même format que page1Data.js.
// Positions mesurées sur les maquettes ; ajustez avec ?debug.
//
// noMask: true → l'image n'est PAS comptée dans le compteur de
// masques (pas de masque visible, ou simple étape d'une énigme).
// ============================================================
import { touchesMesurees } from "./page1Data.js";
import { PHONES, PHONE_RING } from "./phones.js";

const I = (f) => "/assets/chambre/" + f; // images
const S = (f) => "/audio/chambre/" + f; // sons

export const chambreImage = I("Chambre.png");
export const chambreMusic = "audio/chambre/chambre1.mp3";

// ---------- Zones de la scène (Chambre.png, 1537 × 1023) ----------
// cx/cy = centre, w/h = taille, en % (comme hotspots.js)
export const chambreHotspots = [
  // La penderie (toute l'ouverture du placard) → Aa.png, suite de
  // l'énigme dans les overlays. Mesurée sur la maquette : x 555–702 px,
  // y 5–545 px de 1537 × 1023.
  // glowSize : lueur de survol RONDE de ce diamètre, centrée sur le
  // placard (sinon elle épouserait la zone : un grand ovale vertical)
  { id: "Aa", cx: 40.89, cy: 26.88, w: 9.56, h: 52.79, title: "La penderie", glowSize: "11vmin" },
  // Le petit cadre au mur
  { id: "Ab", cx: 32.53, cy: 17.6, w: 4.2, h: 8.6, image: I("Ab.png"), title: "Le cadre" },
  // Le cadre sur la coiffeuse (pas de masque : non compté)
  { id: "Ac", cx: 16.66, cy: 33.9, w: 3.6, h: 7.4, image: I("Ac.png"), title: "La coiffeuse", noMask: true },
  // Le lit
  { id: "Ad", cx: 83.0, cy: 50.0, w: 19.2, h: 19.1, image: I("Ad.png"), title: "Le lit" },
  // Le téléphone sur la table, à côté du verre : bulle de BD + message
  // (voir data/phones.js). Pas de lueur au survol, pas compté comme masque.
  // La sonnerie (Bb.mp3, PHONE_RING) est attachée ici pour que le survol
  // du téléphone la joue (la zone cliquable bloquerait la zone sonore dessous).
  {
    id: "phone",
    cx: PHONES.chambre.zone.left + PHONES.chambre.zone.width / 2,
    cy: PHONES.chambre.zone.top + PHONES.chambre.zone.height / 2,
    w: PHONES.chambre.zone.width,
    h: PHONES.chambre.zone.height,
    title: "Le téléphone",
    phone: PHONES.chambre,
    noGlow: true,
    noMask: true,
    sound: PHONE_RING,
  },
].map((spot) => ({ clickSound: "audio/clicks/photoClick.mp3", ...spot }));

// ---------- Zones de survol (sons, bulles bleues) ----------
export const chambreSoundZones = [
  // Centre du miroir brisé. Ba.mp3 est ~10 dB plus faible que Bb.mp3 :
  // volume 0.12 au lieu de 0.03 (le volume par défaut des survols)
  { id: "Ba", cx: 21.8, cy: 21.2, w: 3.2, h: 4.4, sound: S("Ba.mp3"), soundVolume: 0.12 },
  // Le téléphone
  { id: "Bb", cx: 14.5, cy: 81.0, w: 10, h: 13, sound: S("Bb.mp3") },
];

// ---------- Images à interactions (overlays) ----------
export const chambreOverlays = {
  // Aa : la penderie. Cliquer sur la tringle → AaB + tringle.mp3
  // (zone mesurée sur la maquette Aatringle.jpg, 1024 × 1536)
  Aa: {
    image: I("Aa.png"),
    vhs: true, // même filtre VHS que la chambre (pas sur la maison)
    zones: [
      {
        id: "tringle",
        title: "La tringle",
        left: 38.5, top: 8.6, width: 31.5, height: 3.4,
        // volume : 0.3 au lieu de 0.9 par défaut (son jugé trop fort)
        action: { replace: "AaB", sound: S("tringle.mp3"), volume: 0.3 },
      },
    ],
  },

  // AaB : les vêtements poussés révèlent un digicode
  // (zone mesurée sur la maquette AaBdigi.png)
  AaB: {
    image: I("AaB.png"),
    vhs: true,
    noMask: true, // même pièce que Aa, déjà comptée
    zones: [
      {
        id: "digicode",
        title: "Le digicode",
        left: 47.0, top: 28.1, width: 10.5, height: 11.5,
        action: { open: "digicodeChambre" },
      },
    ],
  },

  // Digicode 4261 2261 → house.png
  digicodeChambre: {
    type: "digicode",
    image: I("digicode-42612261.png"),
    vhs: true,
    code: "42612261",
    beep: "Bip digicode.mp3",
    validation: "Validation digicode vitrine.mp3",
    // Centres des touches mesurés sur l'image (1024 × 1536)
    keys: touchesMesurees(
      [
        [43.65, 49.8, 55.86],
        [43.65, 49.8, 55.86],
        [43.65, 49.8, 55.86],
        [43.65, 49.8, 55.86],
      ],
      [31.25, 35.42, 39.52, 43.88],
      5.2, // largeur de la zone cliquable
      3.6, // hauteur de la zone cliquable
    ),
    // 8 tirets de l'écran, qui s'allument à la saisie
    dots: { cy: 26.0, left: 41.4, right: 58.6, size: 1.4 },
    dotStyle: "light",
    onSuccess: { replace: "house" },
    onFail: { closeAll: true },
  },

  // house.png → D1 / D2 / D3 : UN SEUL SON À LA FOIS (exclusiveAudio).
  // La musique de la chambre se coupe (fondu) tant qu'on y est.
  // ambianceglauque.mp3 tourne en boucle sur la maison ; à l'ouverture
  // de D1, D2 ou D3 elle se met en pause pendant Deep.mp3, puis reprend
  // là où elle en était. Elle s'arrête quand on quitte la maison.
  // Zones mesurées sur housemaquette.png (1009 × 1144).
  house: {
    image: I("house.png"),
    noMask: true,
    exclusiveAudio: true,
    ambientSound: S("ambianceglauque.mp3"),
    zones: [
      { id: "D1", title: "La porte", left: 40.1, top: 35.6, width: 6.5, height: 13.6, action: { open: "D1" } },
      { id: "D2", title: "L'œil-de-bœuf", left: 56.8, top: 12.2, width: 4.2, height: 4.8, action: { open: "D2" } },
      { id: "D3", title: "La fenêtre", left: 58.9, top: 32.3, width: 8.0, height: 12.4, action: { open: "D3" } },
    ],
  },
  D1: { image: I("D1.png"), exclusiveAudio: true, openSound: S("Deep.mp3") },
  D2: { image: I("D2.png"), exclusiveAudio: true, openSound: S("Deep.mp3") },
  D3: { image: I("D3.png"), exclusiveAudio: true, openSound: S("Deep.mp3") },
};
