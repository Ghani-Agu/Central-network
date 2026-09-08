'use client';
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useApp } from '@/components/ctx';
import { Reveal, Kicker, Btn, Icon, SectionHead, useCountUp } from '@/components/primitives';
import ProductCard from '@/components/ProductCard';
import { brandLogo, CLIENTS } from '@/lib/logos';
import NewsletterCTA from '@/components/NewsletterCTA';

function HeroStat({ n, suf, label }) {
  const [ref, v] = useCountUp(n, 1500);
  return (<div className="hstat" ref={ref}><span className="hstat-n">{Math.round(v)}{suf}</span><span className="hstat-l">{label}</span></div>);
}

/* ---------------------------------------------------------------------------
   Hero — diaporama piloté depuis /admin/hero.
   Les diapositives viennent de settings.hero_slides ; sans aucune image, on
   retombe sur le visuel animé de secours et le texte des Paramètres.
   --------------------------------------------------------------------------- */

/** Le texte de la diapo dans la langue courante, avec repli sur le français. */
const pick = (o, lang) => (o && typeof o === 'object' ? (o[lang] || o.fr || '') : (o || ''));

function Hero() {
  const { t, nav, wbp, lang, settings } = useApp();
  const heroOv = (settings?.hero && settings.hero[lang]) || {};
  const slides = React.useMemo(
    () => (Array.isArray(settings?.hero_slides) ? settings.hero_slides : []).filter((s) => s && s.image_url && s.on !== false),
    [settings]
  );
  const speed = Math.max(2500, Number(settings?.hero_speed) || 6000);

  const [i, setI] = useState(0);
  const [hover, setHover] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduce, setReduce] = useState(false);
  const touch = useRef(null);
  const n = slides.length;
  // Trois raisons distinctes de suspendre le défilement — les mélanger dans un
  // seul booléen faisait redémarrer le carrousel quand la souris quittait le
  // héros, même chez quelqu'un qui a demandé « moins d'animations ».
  const paused = hover || hidden || reduce;

  const go = useCallback((d) => setI((v) => (n ? (v + d + n) % n : 0)), [n]);

  useEffect(() => {
    if (n < 2 || paused) return;
    const id = setInterval(() => setI((v) => (v + 1) % n), speed);
    return () => clearInterval(id);
  }, [n, paused, speed]);

  // L'onglet en arrière-plan ne doit pas accumuler les changements de diapo.
  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Respecte « réduire les animations » : pas de rotation automatique.
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!m) return;
    const sync = () => setReduce(m.matches);
    sync();
    m.addEventListener?.('change', sync);
    return () => m.removeEventListener?.('change', sync);
  }, []);

  const onKey = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };

  const stats = [
    [wbp.brands.length + '', '+', t('stat_brands')],
    ['18', '+', t('stat_clients')],
    ['7', '', t('stat_years')],
    [wbp.products.length + '', '+', t('stat_products')],
  ];

  const cur = n ? slides[Math.min(i, n - 1)] : null;
  const title = (cur && pick(cur.title, lang)) || heroOv.title || t('hero_title');
  const sub = (cur && pick(cur.sub, lang)) || heroOv.sub || t('hero_sub');
  const ctaLabel = (cur && pick(cur.cta, lang)) || t('hero_cta1');
  const align = cur?.align || 'left';

  const onCta = () => {
    if (!cur || !cur.link || cur.link === 'catalog') return nav('catalog');
    if (cur.link === 'custom') {
      const href = (cur.href || '').trim();
      if (href) window.open(href, /^https?:/i.test(href) ? '_blank' : '_self', 'noopener,noreferrer');
      return;
    }
    nav(cur.link);
  };

  return (
    <section
      className={`hero hero-slider ${n ? 'has-slides' : ''} align-${align}`}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onKeyDown={onKey} tabIndex={-1}
      aria-roledescription="carousel" aria-label={t('hero_kicker')}
      onTouchStart={(e) => { touch.current = e.changedTouches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        touch.current = null;
        if (Math.abs(dx) > 55) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="hero-bg">
        {n ? slides.map((s, k) => (
          <div key={s.id || k} className={`hslide ${k === i ? 'on' : ''}`} aria-hidden={k !== i}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.image_url} alt="" loading={k === 0 ? 'eager' : 'lazy'} fetchPriority={k === 0 ? 'high' : 'auto'} />
            <span className="hslide-tint" style={{ '--tint': `${Math.max(0, Math.min(90, Number(s.tint) || 0)) / 100}` }} />
          </div>
        )) : (
          <div className="hero-fallback" aria-hidden="true">
            <span className="hf-grid" /><span className="hf-blob hf-blob-1" /><span className="hf-blob hf-blob-2" /><span className="hf-scan" /><span className="hf-noise" />
          </div>
        )}
        <div className="hero-overlay" />
      </div>

      <div className="hero-inner hero-inner-v">
        <div className="hero-content">
          {/* La clé force le remontage du bloc texte à chaque diapo : c'est ce
              qui rejoue le fondu. Les statistiques restent en dehors, sinon le
              compteur repartirait de zéro toutes les six secondes. */}
          <div className="hero-copy" key={cur?.id || 'default'}>
            <div className="hero-fade"><Kicker icon="bolt">{t('hero_kicker')}</Kicker></div>
            <h1 className="hero-title hero-fade d1">{title}</h1>
            <p className="hero-sub hero-fade d2">{sub}</p>
            <div className="hero-cta hero-fade d3">
              <Btn variant="primary" size="lg" iconRight="arrow" onClick={onCta}>{ctaLabel}</Btn>
              <Btn variant="glass" size="lg" icon="mail" onClick={() => nav('contact')}>{t('hero_cta2')}</Btn>
            </div>
          </div>
          <Reveal className="hero-stats" delay={360}>
            {stats.map(([num, suf, label], k) => <HeroStat key={k} n={num} suf={suf} label={label} />)}
          </Reveal>
        </div>
      </div>

      {n > 1 && (
        <>
          <button className="hero-arw hero-arw-prev" onClick={() => go(-1)} aria-label="Précédent"><Icon name="chevleft" size={22} /></button>
          <button className="hero-arw hero-arw-next" onClick={() => go(1)} aria-label="Suivant"><Icon name="chevright" size={22} /></button>
          <div className="hero-dots" role="tablist">
            {slides.map((s, k) => (
              <button key={s.id || k} className={`hero-dot ${k === i ? 'on' : ''}`} onClick={() => setI(k)}
                role="tab" aria-selected={k === i} aria-label={`${k + 1} / ${n}`}>
                <span style={{ animationDuration: `${speed}ms`, animationPlayState: k === i && !paused ? 'running' : 'paused' }} />
              </button>
            ))}
          </div>
        </>
      )}
      <div className="hero-scroll"><span /></div>
    </section>
  );
}

/** Chaque tuile catégorie prend sa propre teinte, en boucle sur cette palette. */
const CAT_TONES = ['tone-azure', 'tone-amber', 'tone-mint', 'tone-lilac', 'tone-coral', 'tone-sky'];

/**
 * Visuel d'une tuile catégorie.
 *   1. l'image définie dans /admin/categories, si elle existe — elle remplit
 *      le cadre ;
 *   2. sinon une composition de 1 à 3 vraies photos du rayon, détourées sur le
 *      fond teinté : un produit principal plus grand, deux en appui. Central
 *      Network est distributeur agréé — du matériel Dahua ou Ajax réellement en
 *      stock porte le bon logo et prouve la disponibilité, ce qu'aucune image
 *      générée ne sait faire. Trois est un maximum : la tuile fait ~200 px de
 *      large, au-delà on ne distingue plus rien ;
 *   3. sinon l'icône du rayon.
 * L'ordre de préférence suit ce que l'admin a déjà trié (vitrine, best-sellers,
 * mis en avant) : ce sont les produits les mieux photographiés.
 */
function catVisual(cat, wbp) {
  if (cat.image_url) return { kind: 'img', src: cat.image_url };
  const inCat = wbp.products.filter((p) => p.cat === cat.id && p.image_url);
  if (!inCat.length) return { kind: 'icon' };
  const score = (p) => (wbp.pickRank(p.id) !== Infinity ? 0 : p.badge === 'bestseller' ? 1 : p.featured ? 2 : 3);
  const ranked = [...inCat].sort((a, b) => score(a) - score(b));
  // Deux références au visuel identique donneraient une tuile qui bégaie.
  const seen = new Set();
  const shots = [];
  for (const p of ranked) {
    if (seen.has(p.image_url)) continue;
    seen.add(p.image_url);
    shots.push(p.image_url);
    if (shots.length === 3) break;
  }
  return { kind: 'prod', shots };
}

function CategoriesGrid() {
  const { t, nav, lang, wbp } = useApp();
  // Treize catégories en grille prenaient trois écrans de haut. En rail
  // horizontal, comme les produits, la section tient sur une rangée et on
  // parcourt le reste à la molette, au doigt ou avec les flèches.
  const trackRef = useRef(null);
  const scroll = (dir) => { const el = trackRef.current; if (!el) return; el.scrollBy({ left: dir * (el.clientWidth * 0.8), behavior: 'smooth' }); };
  return (
    <section className="sec sec-cats">
      <div className="wrap">
        <SectionHead kicker={t('sec_cat_kicker')} kickerIcon="layers" title={t('sec_cat_title')} sub={t('sec_cat_sub')} action={t('view_all')} onAction={() => nav('catalog')} />
        <div className="carousel cat-carousel">
          <button className="car-nav car-prev" onClick={() => scroll(-1)} aria-label="prev"><Icon name="chevleft" size={20} /></button>
          <div className="car-track cat-track" ref={trackRef}>
          {wbp.categories.map((c, i) => {
            const count = wbp.products.filter((p) => p.cat === c.id).length;
            const vis = catVisual(c, wbp);
            return (
              <div className="car-cell" key={c.id}>
                <button
                  className={`cat-card ${vis.kind === 'img' ? 'has-img' : ''} ${vis.kind === 'prod' ? 'has-prod' : ''} ${CAT_TONES[i % CAT_TONES.length]}`}
                  onClick={() => nav('catalog', { cat: c.id })}
                >
                  <span className={`cat-photo shots-${vis.shots ? vis.shots.length : 0}`} aria-hidden="true">
                    {vis.kind === 'icon' && <span className="cat-ico"><Icon name={c.icon} size={26} /></span>}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {vis.kind === 'img' && <img src={vis.src} alt="" loading="lazy" />}
                    {vis.kind === 'prod' && vis.shots.map((src, k) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className={`cat-shot s${k}`} key={src} src={src} alt="" loading="lazy" />
                    ))}
                  </span>
                  <span className="cat-body">
                    <span className="cat-name">{c[lang]}</span>
                    <span className="cat-blurb">{c.blurb[lang] || c.blurb.fr}</span>
                    <span className="cat-foot">
                      <span className="cat-count">{count} {t('products_count')}</span>
                      <span className="cat-arrow"><Icon name="arrow" size={15} /></span>
                    </span>
                  </span>
                </button>
              </div>
            );
          })}
          </div>
          <button className="car-nav car-next" onClick={() => scroll(1)} aria-label="next"><Icon name="chevright" size={20} /></button>
        </div>
      </div>
    </section>
  );
}

/** Carrousel de produits réutilisable (meilleures ventes, nouveautés…). */
function ProductCarousel({ className, kicker, kickerIcon, title, sub, items, onAction, actionLabel }) {
  const trackRef = useRef(null);
  const scroll = (dir) => { const el = trackRef.current; if (!el) return; el.scrollBy({ left: dir * (el.clientWidth * 0.8), behavior: 'smooth' }); };
  if (!items.length) return null;
  return (
    <section className={`sec ${className}`}>
      <div className="wrap">
        <SectionHead kicker={kicker} kickerIcon={kickerIcon} title={title} sub={sub} action={actionLabel} onAction={onAction} />
        <div className="carousel">
          <button className="car-nav car-prev" onClick={() => scroll(-1)} aria-label="prev"><Icon name="chevleft" size={20} /></button>
          <div className="car-track" ref={trackRef}>
            {items.map((p, i) => <div className="car-cell" key={p.id}><ProductCard product={p} index={i} /></div>)}
          </div>
          <button className="car-nav car-next" onClick={() => scroll(1)} aria-label="next"><Icon name="chevright" size={20} /></button>
        </div>
      </div>
    </section>
  );
}

function BestSellers() {
  const { t, nav, wbp } = useApp();
  // Vitrine choisie dans /admin/showcase, dans l'ordre exact défini par l'admin.
  // Si elle est vide, on retombe sur les best-sellers puis sur le catalogue.
  return (
    <ProductCarousel
      className="sec-best" kicker={t('sec_best_kicker')} kickerIcon="bolt"
      title={t('sec_best_title')} sub={t('sec_best_sub')}
      items={wbp.showcase(8)}
      actionLabel={t('view_all')} onAction={() => nav('catalog')}
    />
  );
}

function NewArrivals() {
  const { t, nav, wbp } = useApp();
  // Sélection faite dans /admin/arrivals. Si elle est vide, on retombe sur les
  // produits marqués « Nouveau » dans leur fiche, puis sur les derniers ajoutés.
  return (
    <ProductCarousel
      className="sec-new" kicker={t('sec_new_kicker')} kickerIcon="spark"
      title={t('sec_new_title')} sub={t('sec_new_sub')}
      items={wbp.newArrivals(8)}
      actionLabel={t('view_all')} onAction={() => nav('catalog', { sort: 'new' })}
    />
  );
}

/* ---------------------------------------------------------------------------
   « Pourquoi Central Network » — quatre cartes-métier.
   Chacune porte sa propre teinte (--wc), une pastille d'icône, son numéro, la
   liste de ce qu'elle couvre et un lien vers le contact. Le liseré coloré et
   le halo n'apparaissent qu'au survol, pour que la grille reste calme au repos.
   --------------------------------------------------------------------------- */
const WHY_TONES = ['var(--accent)', 'var(--green)', 'var(--amber)', 'var(--violet)'];

function WhyWBP() {
  const { t, nav } = useApp();
  const feats = [
    ['badge', t('why1_t'), t('why1_d'), t('why1_b')],
    ['box', t('why2_t'), t('why2_d'), t('why2_b')],
    ['headset', t('why3_t'), t('why3_d'), t('why3_b')],
    ['truck', t('why4_t'), t('why4_d'), t('why4_b')],
  ];
  return (
    <section className="sec sec-why">
      <div className="wrap">
        <SectionHead
          kicker={t('sec_why_kicker')} kickerIcon="shield" title={t('sec_why_title')}
          action={t('hero_cta2')} onAction={() => nav('contact')}
        />
        <div className="why-grid">
          {feats.map(([ic, ti, de, bullets], i) => (
            <Reveal key={i} delay={i * 80}>
              <button className="why-card" style={{ '--wc': WHY_TONES[i] }} onClick={() => nav('contact')}>
                <span className="why-head">
                  <span className="why-ico"><Icon name={ic} size={23} /></span>
                  <span className="why-num">0{i + 1}</span>
                </span>
                <h3>{ti}</h3>
                <p>{de}</p>
                {Array.isArray(bullets) && bullets.length > 0 && (
                  <ul className="why-bullets">
                    {bullets.slice(0, 4).map((b, bi) => <li key={bi}>{b}</li>)}
                  </ul>
                )}
                <span className="why-more">{t('why_more')} <Icon name="arrow" size={14} /></span>
              </button>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function BrandsShowcase() {
  const { t, nav, wbp } = useApp();
  return (
    <section className="sec sec-brands">
      <div className="wrap">
        <SectionHead kicker={t('sec_brand_kicker')} kickerIcon="badge" title={t('sec_brand_title')} sub={t('sec_brand_sub')} action={t('view_all')} onAction={() => nav('brands')} />
        <div className="brand-grid">
          {wbp.brands.map((b, i) => (
            <Reveal key={b.id} delay={(i % 4) * 55}>
              <button className="brand-card" style={{ '--bc': b.color }} onClick={() => nav('catalog', { brand: b.id })}>
                {brandLogo(b)
                  ? <span className="brand-card-logo"><img src={brandLogo(b)} alt={b.name} loading="lazy" /></span>
                  : <span className="brand-card-mark">{b.short.slice(0, 2)}</span>}
                <span className="brand-card-name">{b.name}</span>
                <span className="brand-card-go"><Icon name="arrow" size={15} /></span>
              </button>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function ClientStrip() {
  const { t } = useApp();
  const row = [...CLIENTS, ...CLIENTS];
  return (
    <section className="sec sec-clients">
      <div className="wrap">
        <Reveal className="clients-head"><Kicker icon="badge">{t('sec_client_kicker')}</Kicker><h2 className="sec-title">{t('sec_client_title')}</h2></Reveal>
      </div>
      <div className="cmarquee"><div className="cmarquee-track">{row.map((c, i) => (
        <span className="client-logo" key={i} title={c.name}><img src={c.logo} alt={c.name} loading="lazy" /></span>
      ))}</div></div>
    </section>
  );
}

export function CTABand() {
  const { t, nav, wbp } = useApp();
  return (
    <section className="sec">
      <div className="wrap">
        <Reveal className="ctaband">
          <div className="ctaband-bg" />
          <div className="ctaband-in">
            <div><h2>{t('cta_band_title')}</h2><p>{t('cta_band_sub')}</p></div>
            <div className="ctaband-actions">
              <Btn variant="light" size="lg" icon="mail" onClick={() => nav('contact')}>{t('hero_cta2')}</Btn>
              <a className="btn btn-whatsapp btn-lg" href={`https://wa.me/${wbp.WHATSAPP}`} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" size={20} /><span>WhatsApp</span></a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main className="page-home">
      <Hero /><ClientStrip /><CategoriesGrid /><BestSellers /><NewArrivals /><BrandsShowcase /><WhyWBP /><NewsletterCTA /><CTABand />
    </main>
  );
}
