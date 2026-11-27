/**
 * Inventaire du visiteur (ex. la hache de la pochette 29).
 * ---------------------------------------------------------------
 * Singleton en mémoire, comme discovered.js : recharger la page
 * vide l'inventaire.
 *
 * - items    : objets ramassés (affichés en bas à gauche)
 * - selected : objet « en main » (suit la souris), ou null
 * - flags    : petits états de l'histoire (ex. porte 2c ouverte)
 */
import { useEffect, useState } from "react";

// Catalogue des objets ramassables
export const ITEMS = {
  hache: {
    label: "La hache",
    // Recadrage CSS du logo « Woodcutter Records » sur 29.png
    // (1254 × 1254) : carré de 105 px autour de la hache.
    image: "/assets/page1/29.png",
    bgSize: "1194%",
    bgPos: "96.6% 7%",
  },
};

let state = { items: [], selected: null, flags: {} };
const abonnes = new Set();

function set(patch) {
  state = { ...state, ...patch };
  abonnes.forEach((fn) => fn(state));
}

const inventory = {
  get state() {
    return state;
  },
  has(id) {
    return state.items.includes(id);
  },
  add(id) {
    if (this.has(id)) return;
    set({ items: [...state.items, id] });
  },
  /** Prendre / reposer un objet de l'inventaire */
  toggleSelect(id) {
    set({ selected: state.selected === id ? null : id });
  },
  deselect() {
    if (state.selected) set({ selected: null });
  },
  isSelected(id) {
    return state.selected === id;
  },
  flag(name) {
    return !!state.flags[name];
  },
  setFlag(name) {
    set({ flags: { ...state.flags, [name]: true } });
  },
  subscribe(fn) {
    abonnes.add(fn);
    return () => abonnes.delete(fn);
  },
};

/** Hook React : se re-rend à chaque changement d'inventaire */
export function useInventory() {
  const [s, setS] = useState(state);
  useEffect(() => inventory.subscribe(setS), []);
  return s;
}

export default inventory;
