import { hasSupabase } from '@/lib/supabase/server';
import { getSettings } from '@/lib/queries';
import HeroSlidesManager from '@/components/admin/HeroSlidesManager';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin — Diaporama' };

export default async function HeroPage() {
  if (!hasSupabase()) return null;
  const settings = await getSettings();
  return (
    <>
      <div className="adm-head">
        <div>
          <h1 className="adm-h1">Diaporama d’accueil</h1>
          <p className="adm-sub">Les images qui défilent en haut de la page d’accueil. Glissez une photo, écrivez le texte, enregistrez.</p>
        </div>
      </div>
      <HeroSlidesManager slides={settings.hero_slides || []} speed={settings.hero_speed} />
    </>
  );
}
