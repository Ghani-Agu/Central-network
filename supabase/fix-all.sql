-- ============================================================================
-- Central Network — CORRECTIF COMPLET DE LA BASE
-- ----------------------------------------------------------------------------
-- ⚠️  BASE PARTAGÉE AVEC WORLD BUSINESS PLUS
-- Les deux sites utilisent le MÊME projet Supabase. Le catalogue (marques,
-- catégories, produits) est commun ; tout le reste est séparé par la colonne
-- `site` ('cn' = Central Network, 'wbp' = World Business Plus).
--
-- La partie SCHÉMA de ce fichier est donc identique à celle de
-- wbp/supabase/fix-all.sql et A DÉJÀ ÉTÉ APPLIQUÉE le 08/09/2026.
-- Le relancer ne casse rien (tout est idempotent) : il ne fera que confirmer.
-- La partie utile ici est la SECTION 11 — les lignes propres à 'cn'.
--
--   Supabase → SQL Editor → New query → coller → Run
--
-- Idempotent : ré-exécutable sans risque, aucune perte de données.
-- ============================================================================

create extension if not exists pgcrypto;

-- ============================================================================
-- 1) COLONNES MANQUANTES SUR LE CATALOGUE (partagé)
-- ============================================================================
alter table brands     add column if not exists logo_url  text;
alter table categories add column if not exists image_url text;
alter table products   add column if not exists images    jsonb   not null default '[]'::jsonb;
alter table products   add column if not exists featured  boolean not null default false;
alter table products   add column if not exists price     numeric;
create index if not exists products_featured_idx    on products(featured) where featured;
create index if not exists products_active_sort_idx on products(active, sort);

do $$ begin
  if exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='brands'
               and column_name='short' and is_nullable='NO') then
    alter table brands alter column short drop not null;
  end if;
end $$;
update brands set short = left(name, 14) where short is null or short = '';

-- ============================================================================
-- 2) NEWSLETTER & CAMPAGNES
-- ============================================================================
alter table newsletter_subscribers add column if not exists status          text not null default 'subscribed';
alter table newsletter_subscribers add column if not exists token           text;
alter table newsletter_subscribers add column if not exists lang            text not null default 'fr';
alter table newsletter_subscribers add column if not exists source          text not null default 'website';
alter table newsletter_subscribers add column if not exists confirmed_at    timestamptz;
alter table newsletter_subscribers add column if not exists unsubscribed_at timestamptz;

alter table newsletter_subscribers drop constraint if exists newsletter_subscribers_status_chk;
alter table newsletter_subscribers add  constraint newsletter_subscribers_status_chk
  check (status in ('subscribed','pending','unsubscribed','bounced'));

update newsletter_subscribers set token = replace(gen_random_uuid()::text,'-','') where token is null;
create unique index if not exists newsletter_subscribers_token_key  on newsletter_subscribers (token);
create index        if not exists newsletter_subscribers_status_idx on newsletter_subscribers (status);

create table if not exists email_campaigns (
  id          uuid primary key default gen_random_uuid(),
  subject     text not null,
  preheader   text,
  body_html   text not null default '',
  audience    text not null default 'all',
  status      text not null default 'draft',
  sent_count  integer not null default 0,
  open_count  integer not null default 0,
  click_count integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  sent_at     timestamptz
);
alter table email_campaigns drop constraint if exists email_campaigns_status_chk;
alter table email_campaigns add  constraint email_campaigns_status_chk
  check (status in ('draft','sending','sent'));

create table if not exists email_campaign_sends (
  id            uuid primary key default gen_random_uuid(),
  campaign_id   uuid not null references email_campaigns(id) on delete cascade,
  subscriber_id uuid references newsletter_subscribers(id) on delete set null,
  email         text not null,
  status        text not null default 'sent',
  error         text,
  opened_at     timestamptz,
  clicked_at    timestamptz,
  sent_at       timestamptz not null default now()
);
create unique index if not exists email_campaign_sends_unq          on email_campaign_sends (campaign_id, email);
create index        if not exists email_campaign_sends_campaign_idx on email_campaign_sends (campaign_id);

-- ============================================================================
-- 3) COLONNE `site` — séparation Central Network / World Business Plus
-- ----------------------------------------------------------------------------
-- Le défaut reste 'wbp' : c'est le site qui existait avant le partage de base,
-- donc toutes les lignes historiques lui appartiennent. Les nouvelles lignes de
-- Central Network reçoivent 'cn' explicitement depuis le code (lib/site.js).
-- ============================================================================
alter table quote_requests         add column if not exists site text not null default 'wbp';
alter table contact_messages       add column if not exists site text not null default 'wbp';
alter table reviews                add column if not exists site text not null default 'wbp';
alter table newsletter_subscribers add column if not exists site text not null default 'wbp';
alter table events                 add column if not exists site text not null default 'wbp';
alter table clients                add column if not exists site text not null default 'wbp';
alter table settings               add column if not exists site text not null default 'wbp';
alter table email_campaigns        add column if not exists site text not null default 'wbp';

create index if not exists quote_requests_site_idx   on quote_requests(site);
create index if not exists contact_messages_site_idx on contact_messages(site);
create index if not exists reviews_site_idx          on reviews(site);
create index if not exists newsletter_subs_site_idx  on newsletter_subscribers(site);
create index if not exists events_site_created_idx   on events(site, created_at);
create index if not exists clients_site_idx          on clients(site);
create index if not exists email_campaigns_site_idx  on email_campaigns(site);

alter table newsletter_subscribers drop constraint if exists newsletter_subscribers_email_key;
drop index if exists newsletter_subscribers_email_key;
create unique index if not exists newsletter_subscribers_site_email_key
  on newsletter_subscribers(site, email);

do $$
begin
  if exists (select 1 from information_schema.key_column_usage
             where table_schema='public' and table_name='settings' and constraint_name='settings_pkey')
     and not exists (select 1 from information_schema.key_column_usage
             where table_schema='public' and table_name='settings'
               and constraint_name='settings_pkey' and column_name='site') then
    alter table settings drop constraint settings_pkey;
  end if;
  if not exists (select 1 from information_schema.table_constraints
                 where table_schema='public' and table_name='settings' and constraint_type='PRIMARY KEY') then
    alter table settings add constraint settings_pkey primary key (site, key);
  end if;
end $$;

delete from clients a using clients b
  where a.site = b.site and a.name = b.name and a.id > b.id;

-- ============================================================================
-- 4) VITRINE / 5) NOUVEAUTÉS — une liste ordonnée PAR SITE
-- ============================================================================
create table if not exists featured_picks (
  id         bigint generated always as identity primary key,
  site       text not null default 'wbp',
  product_id text not null references products(id) on delete cascade,
  rank       int  not null default 0,
  created_at timestamptz not null default now()
);
create unique index if not exists featured_picks_site_product_key on featured_picks(site, product_id);
create index        if not exists featured_picks_site_rank_idx    on featured_picks(site, rank);

create table if not exists new_arrivals (
  id         bigint generated always as identity primary key,
  site       text not null default 'wbp',
  product_id text not null references products(id) on delete cascade,
  rank       int  not null default 0,
  created_at timestamptz not null default now()
);
create unique index if not exists new_arrivals_site_product_key on new_arrivals(site, product_id);
create index        if not exists new_arrivals_site_rank_idx    on new_arrivals(site, rank);

-- ============================================================================
-- 6) ASSISTANT IA — tables PRIVÉES
-- ============================================================================
create table if not exists ai_config (
  site         text primary key default 'wbp',
  enabled      boolean not null default true,
  provider     text    not null default 'builtin',   -- 'builtin' | 'external'
  base_url     text,
  widget_key   text,
  assistant    text    not null default 'Assistant',
  greeting     jsonb   not null default '{}'::jsonb,
  suggestions  jsonb   not null default '{}'::jsonb,
  accent       text    not null default '#0E63E6',
  updated_at   timestamptz not null default now()
);
alter table ai_config alter column provider set default 'builtin';

create table if not exists ai_messages (
  id         bigint generated always as identity primary key,
  site       text not null default 'wbp',
  session_id text,
  role       text not null,
  content    text not null,
  created_at timestamptz not null default now()
);
create index if not exists ai_messages_site_created_idx on ai_messages(site, created_at desc);

-- ============================================================================
-- 7) AVIS — modération réellement active
-- ============================================================================
alter table reviews alter column approved set default false;

-- ============================================================================
-- 8) SÉCURITÉ — Row Level Security
-- ============================================================================
do $$
declare t text;
begin
  foreach t in array array['brands','categories','products','clients','reviews',
                           'settings','featured_picks','new_arrivals']
  loop
    if to_regclass('public.'||t) is not null then
      execute format('alter table %I enable row level security', t);
      execute format('drop policy if exists "public read %s" on %I', t, t);
    end if;
  end loop;
end $$;

create policy "public read brands"         on brands         for select using (true);
create policy "public read categories"     on categories     for select using (true);
create policy "public read products"       on products       for select using (active = true);
create policy "public read clients"        on clients        for select using (true);
create policy "public read reviews"        on reviews        for select using (approved = true);
create policy "public read settings"       on settings       for select using (true);
create policy "public read featured_picks" on featured_picks for select using (true);
create policy "public read new_arrivals"   on new_arrivals   for select using (true);

do $$
declare t text;
begin
  foreach t in array array['quote_requests','contact_messages','newsletter_subscribers',
                           'events','ai_config','ai_messages','email_campaigns',
                           'email_campaign_sends','keep_alive']
  loop
    if to_regclass('public.'||t) is not null then
      execute format('alter table %I enable row level security', t);
      execute (
        select coalesce(string_agg(format('drop policy if exists %I on %I;', polname, t), ' '), '')
        from pg_policy where polrelid = to_regclass('public.'||t)
      );
    end if;
  end loop;
end $$;

do $$
declare r record;
begin
  for r in
    select c.relname as tbl, p.polname as pol
    from pg_policy p
    join pg_class c on c.oid = p.polrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and p.polcmd::text <> 'r'
  loop
    execute format('drop policy if exists %I on %I', r.pol, r.tbl);
    raise notice 'Policy ecriture publique supprimee : %.%', r.tbl, r.pol;
  end loop;
end $$;

-- ============================================================================
-- 9) STOCKAGE — bucket « media » utilisé par les uploads de /admin
-- ============================================================================
do $$
begin
  begin
    insert into storage.buckets (id, name, public)
    values ('media', 'media', true)
    on conflict (id) do update set public = true;
  exception when others then
    raise notice 'Bucket media non cree (%). Storage → New bucket → nom "media" → Public.', sqlerrm;
  end;
  begin
    execute 'drop policy if exists "media public read" on storage.objects';
    execute 'create policy "media public read" on storage.objects for select using (bucket_id = ''media'')';
  exception when others then
    raise notice 'Policy lecture non creee (%).', sqlerrm;
  end;
end $$;

-- ============================================================================
-- 10) KEEP-ALIVE
-- ============================================================================
create table if not exists keep_alive (
  id         int primary key default 1,
  ticks      bigint not null default 0,
  last_ping  timestamptz not null default now(),
  source     text
);
insert into keep_alive (id) values (1) on conflict (id) do nothing;
alter table keep_alive enable row level security;

-- ============================================================================
-- 11) LIGNES PROPRES À CENTRAL NETWORK  ← la partie spécifique à ce site
-- ----------------------------------------------------------------------------
-- Constat du 08/09/2026 : la base ne contenait AUCUNE ligne 'cn'. L'écran
-- /admin/ai affichait donc « la table ai_config n'existe pas encore » alors que
-- la table existait — c'était la LIGNE du site qui manquait.
-- ============================================================================
insert into ai_config (site, enabled, provider, assistant, greeting, suggestions, accent)
values (
  'cn', true, 'builtin', 'Assistant Central Network',
  '{"fr":"Bonjour 👋 Je suis l''assistant Central Network. Dites-moi ce que vous cherchez — caméra, alarme, écran interactif, réseau — et je vous guide vers le bon produit.","en":"Hi 👋 I''m the Central Network assistant. Tell me what you need — camera, alarm, interactive display, network — and I''ll point you to the right product.","ar":"مرحباً 👋 أنا مساعد Central Network. أخبرني بما تبحث عنه — كاميرا، إنذار، شاشة تفاعلية، شبكة — وسأرشدك إلى المنتج المناسب."}'::jsonb,
  '{"fr":["Quelles caméras pour un entrepôt ?","Kit alarme pour un bureau","Écran interactif pour salle de réunion","Demander un devis"],"en":["Which cameras for a warehouse?","Alarm kit for an office","Interactive display for a meeting room","Request a quote"],"ar":["أي كاميرات لمستودع؟","طقم إنذار لمكتب","شاشة تفاعلية لقاعة اجتماعات","طلب عرض سعر"]}'::jsonb,
  '#0E63E6'
)
on conflict (site) do nothing;

-- ----------------------------------------------------------------------------
-- OPTIONNEL — liste « ils nous font confiance » de Central Network.
-- Décommentez pour reprendre la liste de World Business Plus comme point de
-- départ. C'est un choix ÉDITORIAL : par défaut on ne copie rien, pour ne pas
-- afficher sur Central Network des références qui ne sont pas les siennes.
-- ----------------------------------------------------------------------------
-- insert into clients (name, sort, site)
--   select name, sort, 'cn' from clients where site = 'wbp'
--     and not exists (select 1 from clients c where c.site = 'cn');

-- ============================================================================
-- VÉRIFICATION — tout doit afficher « OK ».
-- ============================================================================
select 'featured_picks' as objet, case when to_regclass('public.featured_picks') is not null then 'OK' else 'MANQUANT' end as etat
union all select 'new_arrivals',         case when to_regclass('public.new_arrivals')         is not null then 'OK' else 'MANQUANT' end
union all select 'ai_config',            case when to_regclass('public.ai_config')            is not null then 'OK' else 'MANQUANT' end
union all select 'email_campaigns',      case when to_regclass('public.email_campaigns')      is not null then 'OK' else 'MANQUANT' end
union all select 'email_campaign_sends', case when to_regclass('public.email_campaign_sends') is not null then 'OK' else 'MANQUANT' end
union all select 'products.images',      case when exists (select 1 from information_schema.columns where table_name='products' and column_name='images')   then 'OK' else 'MANQUANT' end
union all select 'products.featured',    case when exists (select 1 from information_schema.columns where table_name='products' and column_name='featured') then 'OK' else 'MANQUANT' end
union all select 'colonne site',         case when (select count(*) from information_schema.columns where table_schema='public' and column_name='site') >= 7 then 'OK' else 'MANQUANT' end
union all select 'avis moderes',         case when (select column_default from information_schema.columns where table_name='reviews' and column_name='approved') like '%false%' then 'OK' else 'A VERIFIER' end
union all select 'bucket media',         case when exists (select 1 from storage.buckets where id='media') then 'OK' else 'A CREER A LA MAIN' end
union all select 'ecriture publique',    case when (select count(*) from pg_policy p join pg_class c on c.oid=p.polrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and p.polcmd::text <> 'r') = 0 then 'OK - aucune' else 'A VERIFIER' end
union all select 'ligne ai_config cn',   case when exists (select 1 from ai_config where site='cn') then 'OK' else 'MANQUANTE' end
order by 1;
