/**
 * Musique de fond de la page en cours (l'<audio> d'AudioPlayer).
 * ---------------------------------------------------------------
 * D'autres parties du site peuvent la SUSPENDRE le temps d'une
 * séquence (fondu de sortie puis pause), puis la reprendre là où elle
 * s'était arrêtée (fondu d'entrée). Ex. : images 2b, 2c, 2d, où un
 * seul son doit s'entendre à la fois.
 *
 * Le bouton muet d'AudioPlayer reste indépendant (il agit sur
 * el.muted, la suspension sur pause / play).
 */
const FADE_MS = 400; // durée des fondus
const STEP_MS = 30;

const music = {
  el: null, // élément <audio> de la page affichée
  holds: new Set(), // raisons de suspension en cours
  timer: null,

  attach(el) {
    this.el = el;
  },

  detach(el) {
    if (this.el !== el) return;
    clearInterval(this.timer);
    this.el = null;
  },

  /** Vrai tant qu'au moins une suspension est en cours */
  get held() {
    return this.holds.size > 0;
  },

  /** Suspend la musique (fondu de sortie puis pause) */
  hold(key) {
    this.holds.add(key);
    this.fade(0, (el) => el.pause());
  },

  /** Lève une suspension ; la musique reprend s'il n'en reste aucune */
  release(key) {
    if (!this.holds.delete(key) || this.held) return;
    const el = this.el;
    // isConnected : ne jamais relancer la musique d'une page qu'on quitte
    if (!el || !el.isConnected) return;
    el.play().catch(() => {});
    this.fade(1);
  },

  fade(target, done) {
    clearInterval(this.timer);
    const el = this.el;
    if (!el) return;
    const dir = target > el.volume ? 1 : -1;
    const step = (STEP_MS / FADE_MS) * dir;
    this.timer = setInterval(() => {
      const v = el.volume + step;
      if (dir > 0 ? v >= target : v <= target) {
        el.volume = target;
        clearInterval(this.timer);
        if (done) done(el);
      } else {
        el.volume = v;
      }
    }, STEP_MS);
  },
};

export default music;
