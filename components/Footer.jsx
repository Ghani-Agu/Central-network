'use client';
import React, { useState } from 'react';
import { useApp } from '@/components/ctx';
import { Icon } from '@/components/primitives';
import { subscribeNewsletter } from '@/app/actions';
import { CONTACT } from '@/lib/config';

export default function Footer() {
  const { t, lang, nav, wbp, settings } = useApp();
  const [sub, setSub] = useState(false);
  const [email, setEmail] = useState('');
  return (
    <footer className="ftr">
      <div className="ftr-top">
        <div className="ftr-brand">
          <button className="logo logo-ftr" onClick={() => nav('home')}>
            <span className="logo-mark" aria-hidden="true">
              <svg viewBox="0 0 40 40" width="26" height="26" fill="none">
                <g stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.9"><path d="M20 20 11 12M20 20 29 12M20 20 20 30" /></g>
                <g fill="#fff"><circle cx="20" cy="20" r="3.4" /><circle cx="11" cy="12" r="2.3" /><circle cx="29" cy="12" r="2.3" /><circle cx="20" cy="30" r="2.3" /></g>
              </svg>
              <span className="logo-dot" />
            </span>
            <span className="logo-txt"><b>Central</b><i>Network</i></span>
          </button>
          <p className="ftr-slogan">{t('foot_tag')}</p>
          <div className="ftr-contact">
            <a href={`https://wa.me/${wbp.WHATSAPP}`} target="_blank" rel="noopener noreferrer" className="ftr-wa"><Icon name="whatsapp" size={16} /> {CONTACT.phones[0]}</a>
            <span><Icon name="mail" size={15} /> {settings?.contact?.email || CONTACT.emailDisplay}</span>
            <span><Icon name="pin" size={15} /> {CONTACT.city}</span>
          </div>
        </div>
        <div className="ftr-cols">
          <div className="ftr-col">
            <h4>{t('foot_shop')}</h4>
            {wbp.categories.slice(0, 5).map((c) => (
              <button key={c.id} onClick={() => nav('catalog', { cat: c.id })}>{c[lang] || c.fr}</button>
            ))}
          </div>
          <div className="ftr-col">
            <h4>{t('foot_company')}</h4>
            <button onClick={() => nav('about')}>{t('nav_about')}</button>
            <button onClick={() => nav('brands')}>{t('nav_brands')}</button>
            <button onClick={() => nav('contact')}>{t('nav_contact')}</button>
            <button onClick={() => nav('catalog')}>{t('nav_catalog')}</button>
          </div>
          <div className="ftr-col ftr-news">
            <h4>{t('foot_newsletter')}</h4>
            <p>{t('foot_news_sub')}</p>
            {sub ? (
              <p className="ftr-news-ok"><Icon name="check" size={15} /> {t('foot_check_email')}</p>
            ) : (
              <form className="ftr-form" onSubmit={async (e) => {
                e.preventDefault();
                try { await subscribeNewsletter(email, lang); } catch { /* ignore */ }
                setSub(true);
              }}>
                <input type="email" required placeholder="email@exemple.dz" value={email} onChange={(e) => setEmail(e.target.value)} />
                <button type="submit">{t('foot_sub')}</button>
              </form>
            )}
          </div>
        </div>
      </div>
      <div className="ftr-bot">
        <span>© {new Date().getFullYear()} SARL Central Network. {t('rights')}</span>
        <span className="ftr-badge"><Icon name="badge" size={14} /> {t('agreed')}</span>
      </div>
    </footer>
  );
}
