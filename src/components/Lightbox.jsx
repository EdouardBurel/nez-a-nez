import { useEffect, useRef, useState } from 'react'
import PhoneBubble from './PhoneBubble.jsx'
import sounds from '../sounds.js'
import { PHONE_RING } from '../data/phones.js'

const DEBUG =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has('debug')

/**
 * Pop-up d'image : fondu à l'ouverture et à la fermeture.
 * Se ferme avec le bouton ×, un clic hors de l'image, ou la touche Échap.
 *
 * Image avec un téléphone (spot.phone, voir data/phones.js) : le survol
 * joue la sonnerie (pas de lueur), le clic ouvre la bulle de BD et son
 * message. Pas de sonnerie pendant le message : un seul son à la fois.
 */
export default function Lightbox({ spot, closing, onClose }) {
  const closeBtn = useRef(null)
  const [talking, setTalking] = useState(false)

  useEffect(() => {
    closeBtn.current?.focus()
  }, [])

  const phone = spot.phone
  return (
    <div
      className={`lightbox${closing ? ' is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={spot.title || `Curiosité ${spot.id}`}
      onClick={onClose}
    >
      <figure className="lightbox-frame" onClick={(e) => e.stopPropagation()}>
        <button
          ref={closeBtn}
          type="button"
          className="lightbox-close"
          onClick={onClose}
          aria-label="Fermer"
        >
          ×
        </button>
        <div className="lightbox-media">
          <img src={spot.image} alt={spot.title || `Curiosité ${spot.id}`} />
          {phone && (
            <button
              type="button"
              className={`phone-zone${DEBUG ? ' debug' : ''}`}
              style={{
                left: phone.zone.left + '%',
                top: phone.zone.top + '%',
                width: phone.zone.width + '%',
                height: phone.zone.height + '%',
              }}
              aria-label="Le téléphone"
              onMouseEnter={() => !talking && sounds.play(PHONE_RING)}
              onFocus={() => !talking && sounds.play(PHONE_RING)}
              onClick={() => {
                sounds.stop(true) // la sonnerie s'arrête, le message commence
                setTalking(true)
              }}
            />
          )}
          {phone && talking && !closing && (
            <PhoneBubble phone={phone} onClose={() => setTalking(false)} />
          )}
        </div>
      </figure>
    </div>
  )
}
