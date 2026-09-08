'use client';
// ============================================================================
// <HeroSlidesManager /> — diaporama de la page d'accueil.
//   • ajouter / retirer / réordonner des diapositives
//   • image (upload Supabase ou URL), titre + sous-titre + bouton en 3 langues
//   • destination du bouton (catalogue, contact, marques, ou lien libre)
//   • activer/désactiver une diapositive sans la supprimer
//   • vitesse de défilement globale
// Tout est stocké dans la clé de réglage `hero_slides` (+ `hero_speed`).
// ============================================================================
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveSetting } from '@/app/admin/actions';
import ImageUpload from '@/components/admin/ImageUpload';

const LANGS = [['fr', 'Français'], ['en', 'English'], ['ar', 'العربية']];
const LINKS = [
  ['catalog', 'Catalogue'],
  ['contact', 'Demander un devis'],
  ['brands', 'Marques'],
  ['about', 'À propos'],
  ['custom', 'Lien personnalisé…'],
];
const ALIGNS = [['left', 'Gauche'], ['center', 'Centre'], ['right', 'Droite']];

const uid = () => `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const blank = () => ({
  id: uid(), image_url: '', on: true, align: 'left', tint: 55,
  title: { fr: '', en: '', ar: '' },
  sub: { fr: '', en: '', ar: '' },
  cta: { fr: '', en: '', ar: '' },
  link: 'catalog', href: '',
});

/** Normalise une diapo venue de la base (champs manquants, anciens formats). */
function hydrate(s) {
  const o = s && typeof s === 'object' ? s : {};
  const tri = (v) => (v && typeof v === 'object' ? { fr: v.fr || '', en: v.en || '', ar: v.ar || '' } : { fr: String(v || ''), en: '', ar: '' });
  return {
    ...blank(), ...o,
    id: o.id || uid(),
    on: o.on !== false,
    title: tri(o.title), sub: tri(o.sub), cta: tri(o.cta),
    tint: Number.isFinite(Number(o.tint)) ? Number(o.tint) : 55,
  };
}

export default function HeroSlidesManager({ slides: initial, speed: initialSpeed }) {
  const router = useRouter();
  const [slides, setSlides] = useState(() => (Array.isArray(initial) ? initial : []).map(hydrate));
  const [speed, setSpeed] = useState(Math.round((Number(initialSpeed) || 6000) / 100) / 10);
  const [lang, setLang] = useState('fr');
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const patch = (id, fields) => setSlides((list) => list.map((s) => (s.id === id ? { ...s, ...fields } : s)));
  const patchLang = (id, key, v) => setSlides((list) => list.map((s) => (s.id === id ? { ...s, [key]: { ...s[key], [lang]: v } } : s)));
  const move = (i, d) => setSlides((list) => {
    const j = i + d; if (j < 0 || j >= list.length) return list;
    const next = [...list]; [next[i], next[j]] = [next[j], next[i]]; return next;
  });
  const add = () => { const s = blank(); setSlides((l) => [...l, s]); setOpen(s.id); };
  const remove = (id) => { if (confirm('Supprimer cette diapositive ?')) setSlides((l) => l.filter((s) => s.id !== id)); };

  const save = async () => {
    setBusy(true); setMsg('');
    // On ne garde que les diapos qui ont une image — une diapo vide casserait le carrousel.
    const clean = slides.filter((s) => s.image_url).map((s) => ({
      id: s.id, image_url: s.image_url, on: s.on !== false, align: s.align || 'left',
      tint: Math.max(0, Math.min(90, Number(s.tint) || 0)),
      title: s.title, sub: s.sub, cta: s.cta,
      link: s.link || 'catalog', href: s.link === 'custom' ? (s.href || '').trim() : '',
    }));
    const a = await saveSetting('hero_slides', clean);
    const b = await saveSetting('hero_speed', Math.round(Math.max(2, Math.min(20, Number(speed) || 6)) * 1000));
    setBusy(false);
    setMsg(a?.ok && b?.ok ? 'Enregistré ✓' : (a?.error || b?.error || 'Erreur'));
    setTimeout(() => setMsg(''), 2600);
    router.refresh();
  };

  const live = slides.filter((s) => s.image_url && s.on !== false).length;

  return (
    <>
      <div className="adm-card-form" style={{ marginBottom: 18 }}>
        <div className="hs-bar">
          <div>
            <h2 style={{ margin: 0, fontSize: 16 }}>Diaporama d’accueil</h2>
            <p className="adm-muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
              {slides.length} diapositive{slides.length > 1 ? 's' : ''} · {live} affichée{live > 1 ? 's' : ''} sur le site.
              Sans diapositive, le site affiche le visuel de secours.
            </p>
          </div>
          <div className="hs-bar-tools">
            <label className="hs-speed">
              Défilement
              <input type="number" min="2" max="20" step="0.5" value={speed}
                onChange={(e) => setSpeed(e.target.value)} />
              s
            </label>
            <div className="hs-langs">
              {LANGS.map(([k, label]) => (
                <button key={k} type="button" className={`hs-lang ${lang === k ? 'on' : ''}`} onClick={() => setLang(k)}>{label}</button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="hs-list">
        {slides.map((s, i) => {
          const isOpen = open === s.id;
          return (
            <div className={`hs-slide ${s.on === false ? 'off' : ''} ${isOpen ? 'open' : ''}`} key={s.id}>
              <div className="hs-row">
                <span className="hs-num">{i + 1}</span>
                <span className="hs-thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {s.image_url ? <img src={s.image_url} alt="" /> : <em>Aucune image</em>}
                </span>
                <span className="hs-meta">
                  <b>{s.title[lang] || s.title.fr || <em className="adm-muted">Sans titre</em>}</b>
                  <small>{s.sub[lang] || s.sub.fr || '—'}</small>
                </span>
                <span className="hs-row-tools">
                  <button type="button" className="adm-btn sm" onClick={() => move(i, -1)} disabled={i === 0} title="Monter">↑</button>
                  <button type="button" className="adm-btn sm" onClick={() => move(i, 1)} disabled={i === slides.length - 1} title="Descendre">↓</button>
                  <button type="button" className={`adm-btn sm ${s.on === false ? '' : 'primary'}`} onClick={() => patch(s.id, { on: s.on === false })}>
                    {s.on === false ? 'Masquée' : 'Visible'}
                  </button>
                  <button type="button" className="adm-btn sm" onClick={() => setOpen(isOpen ? null : s.id)}>{isOpen ? 'Fermer' : 'Modifier'}</button>
                  <button type="button" className="adm-btn sm danger" onClick={() => remove(s.id)}>Supprimer</button>
                </span>
              </div>

              {isOpen && (
                <div className="hs-edit">
                  <div className="hs-edit-grid">
                    <ImageUpload
                      value={s.image_url} onChange={(v) => patch(s.id, { image_url: v })}
                      folder="hero" name={`slide-${i + 1}`} label="Image de la diapositive"
                      hint="Paysage, 2000×1000 px environ — JPG, PNG ou WebP, 12 Mo max"
                      aspect="2 / 1"
                    />
                    <div className="adm-form">
                      <label>Titre ({lang.toUpperCase()})
                        <input value={s.title[lang]} onChange={(e) => patchLang(s.id, 'title', e.target.value)}
                          dir={lang === 'ar' ? 'rtl' : 'ltr'} placeholder="Vidéosurveillance professionnelle" />
                      </label>
                      <label>Sous-titre ({lang.toUpperCase()})
                        <textarea rows={2} value={s.sub[lang]} onChange={(e) => patchLang(s.id, 'sub', e.target.value)}
                          dir={lang === 'ar' ? 'rtl' : 'ltr'} placeholder="Caméras IP, NVR et stockage — en stock à Alger." />
                      </label>
                      <div className="adm-grid2">
                        <label>Texte du bouton ({lang.toUpperCase()})
                          <input value={s.cta[lang]} onChange={(e) => patchLang(s.id, 'cta', e.target.value)}
                            dir={lang === 'ar' ? 'rtl' : 'ltr'} placeholder="Voir le catalogue" />
                        </label>
                        <label>Destination
                          <select value={s.link} onChange={(e) => patch(s.id, { link: e.target.value })}>
                            {LINKS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                          </select>
                        </label>
                      </div>
                      {s.link === 'custom' && (
                        <label>Lien
                          <input value={s.href} onChange={(e) => patch(s.id, { href: e.target.value })} placeholder="https://…" />
                        </label>
                      )}
                      <div className="adm-grid2">
                        <label>Position du texte
                          <select value={s.align} onChange={(e) => patch(s.id, { align: e.target.value })}>
                            {ALIGNS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                          </select>
                        </label>
                        <label>Assombrissement ({s.tint}%)
                          <input type="range" min="0" max="90" step="5" value={s.tint}
                            onChange={(e) => patch(s.id, { tint: Number(e.target.value) })} />
                        </label>
                      </div>
                      <p className="adm-muted" style={{ fontSize: 12.5, margin: 0 }}>
                        Laissez le titre vide pour reprendre le texte défini dans Paramètres → Hero.
                        Les langues non remplies reprennent le français.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        <button type="button" className="hs-add" onClick={add}>
          <span>+</span> Ajouter une diapositive
        </button>
      </div>

      <div className="adm-actions hs-save">
        <button className="adm-btn primary" disabled={busy} onClick={save}>{busy ? 'Enregistrement…' : 'Enregistrer le diaporama'}</button>
        {msg && <span className="adm-muted" style={{ alignSelf: 'center' }}>{msg}</span>}
      </div>
    </>
  );
}
