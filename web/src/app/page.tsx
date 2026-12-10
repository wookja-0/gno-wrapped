import { IntroScreen } from '@/components/IntroScreen';
import { yearbookSigners } from '@/lib/chain';
import { CONFIG } from '@/lib/config';
import { FIXTURES_ENABLED, getPersonas, getSeasonData } from '@/lib/data';

// The home page is the whole chain's season in review; each section hides while its data is missing
// (right after a deploy, or in tests without batch output).
export default async function Home() {
  const id = CONFIG.CURRENT_SEASON.id;
  const [season, personas, signers] = await Promise.all([
    getSeasonData(id).catch(() => null),
    getPersonas(id).catch(() => null),
    FIXTURES_ENABLED ? null : yearbookSigners(id), // tests never reach the chain
  ]);
  return <IntroScreen season={season} personas={personas} signers={signers} />;
}
