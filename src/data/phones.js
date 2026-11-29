// ============================================================
// phones.js — les 4 téléphones « messages » du site
// ------------------------------------------------------------
// Survoler un téléphone joue la sonnerie PHONE_RING (Bb.mp3, celle de
// la Chambre). Cliquer dessus ouvre une bulle de BD : un bout d'adresse
// "/<code>" s'écrit lettre après lettre pendant que le message
// audio/phones/<code>.mp3 joue. Le texte n'est complet qu'à la toute
// fin du son (son de 10 s → écriture de 10 s).
//
// Le visiteur copie ce bout d'adresse : https://<le site>/<code>
// ouvre une page vidéo, rangée dans public/<code>/index.html, qui joue
// public/videos/videoN.mp4.
//
// Pour changer un message ou une vidéo : remplacer le fichier du même
// nom. Pour changer un numéro : le changer ici ET renommer le .mp3 et
// le dossier public/<code>/.
//
// zone : le téléphone, en % de l'image (comme les autres zones).
// side : côté où s'ouvre la bulle ("right" ou "left" du téléphone).
// ============================================================

// Sonnerie au survol des 4 téléphones (volume des survols : 0.03)
export const PHONE_RING = "/audio/chambre/Bb.mp3";

export const PHONES = {
  // Photo 45 du cabinet : le téléphone sur les genoux de l'homme
  c45: {
    code: "1788637894621",
    video: "video1.mp4",
    zone: { left: 50, top: 47, width: 11, height: 10 },
    side: "right",
  },
  // Photo 17 du cabinet : le téléphone sous la lampe du bureau (7 s)
  c17: {
    code: "1788624422824",
    video: "video2.mp4",
    zone: { left: 0, top: 66, width: 22, height: 21 },
    side: "right",
  },
  // Photo 18 du cabinet (la voyante) : le téléphone sur ses genoux
  c18: {
    code: "1788637854326",
    video: "video3.mp4",
    zone: { left: 50, top: 52.5, width: 23, height: 11 },
    side: "right",
  },
  // La Chambre : le téléphone sur la table, à côté du verre
  chambre: {
    code: "1788637872458",
    video: "video4.mp4",
    zone: { left: 8.5, top: 73.5, width: 13, height: 15 },
    side: "right",
  },
};
