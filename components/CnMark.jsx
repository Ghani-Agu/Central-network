// ============================================================================
// <CnMark /> — l'emblème de Central Network : un « C » ouvert sur la droite,
// terminé par un nœud, posé sur une pastille bleue à coins arrondis.
// ----------------------------------------------------------------------------
// SVG en ligne plutôt qu'un PNG : net à toutes les tailles et sur tous les
// écrans, et il suit la couleur d'accent du thème sans deuxième fichier.
// Les e-mails, eux, ne savent pas afficher un SVG : ils continuent d'utiliser
// /logos/cn.png, qui reprend exactement ce dessin (voir lib/logos.js).
// ============================================================================
import React from 'react';

export default function CnMark({ size = 40, className = '', title = 'Central Network' }) {
  return (
    <svg
      className={`cn-mark ${className}`}
      width={size} height={size} viewBox="0 0 100 100"
      role="img" aria-label={title}
      style={{ display: 'block', flexShrink: 0 }}
    >
      <rect width="100" height="100" rx="28" fill="var(--accent, #0E63E6)" />
      {/* Arc ouvert : 48° → 312° en passant par la gauche. */}
      <path
        d="M69.74 71.92 A29.5 29.5 0 1 1 69.74 28.08"
        fill="none" stroke="#fff" strokeWidth="12.5" strokeLinecap="round"
      />
      {/* Nœud terminal, en bas de l'ouverture. */}
      <circle cx="69.74" cy="71.92" r="6.5" fill="#fff" />
    </svg>
  );
}
