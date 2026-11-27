// ============================================================
// Inventory.jsx — objets ramassés, en bas à gauche de l'écran
// ------------------------------------------------------------
// - Rien n'est affiché tant que l'inventaire est vide.
// - Cliquer sur un objet le « prend en main » : il suit alors la
//   souris jusqu'à ce qu'on le repose (re-clic, Échap ou clic droit).
// - Reste au-dessus des images ouvertes (z-index > overlays) pour
//   pouvoir saisir la hache pendant que la porte 2c est affichée.
// ============================================================
import { useEffect, useState } from "react";
import inventory, { ITEMS, useInventory } from "../inventory.js";

function ItemIcon({ item, className = "" }) {
  return (
    <span
      className={`inventory-icon ${className}`}
      style={{
        backgroundImage: `url("${item.image}")`,
        backgroundSize: item.bgSize,
        backgroundPosition: item.bgPos,
      }}
    />
  );
}

export default function Inventory() {
  const { items, selected } = useInventory();
  const [pos, setPos] = useState(null);

  // L'objet en main suit la souris
  useEffect(() => {
    if (!selected) return;
    const move = (e) => setPos({ x: e.clientX, y: e.clientY });
    const key = (e) => e.key === "Escape" && inventory.deselect();
    const ctx = (e) => {
      e.preventDefault();
      inventory.deselect();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("keydown", key);
    window.addEventListener("contextmenu", ctx);
    document.body.classList.add("is-holding-item");
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("keydown", key);
      window.removeEventListener("contextmenu", ctx);
      document.body.classList.remove("is-holding-item");
    };
  }, [selected]);

  if (items.length === 0) return null;

  return (
    <>
      <div className="inventory" aria-label="Inventaire">
        {items.map((id) => {
          const item = ITEMS[id];
          const isSel = selected === id;
          return (
            <button
              key={id}
              type="button"
              className={`inventory-slot${isSel ? " is-selected" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                setPos({ x: e.clientX, y: e.clientY });
                inventory.toggleSelect(id);
              }}
              aria-pressed={isSel}
              aria-label={isSel ? `Reposer ${item.label}` : `Prendre ${item.label}`}
              title={isSel ? `Reposer ${item.label}` : `Prendre ${item.label}`}
            >
              {!isSel && <ItemIcon item={item} />}
            </button>
          );
        })}
      </div>

      {selected && pos && (
        <div
          className="inventory-held"
          style={{ left: pos.x, top: pos.y }}
          aria-hidden="true"
        >
          <ItemIcon item={ITEMS[selected]} />
        </div>
      )}
    </>
  );
}
