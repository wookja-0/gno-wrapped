import Image from 'next/image';
import achDark from '@/assets/home/ach-dark.jpg';
import achLight from '@/assets/home/ach-light.jpg';
import recapDark from '@/assets/home/recap-dark.jpg';
import recapLight from '@/assets/home/recap-light.jpg';
import { useCopy } from './useLocale';

/**
 * The intro's proof under the fold line: the product itself, as screenshots of a sample recap (the
 * shared view of web/fixtures/full.json, so no real address) in the visitor's theme: the recap's
 * top in a browser frame, and its achievements laid over the corner. Retake them with the fixture
 * when the recap changes.
 */
export function HomeWindow() {
  const c = useCopy();
  return (
    <figure className="gw-shots">
      <div className="gw-shots-stage">
        <div className="gw-shots-main">
          <div className="gw-shots-bar" aria-hidden="true"><i /><i /><i /></div>
          <Image className="gw-shot-light" src={recapLight} alt={c.winAlt} sizes="(max-width: 820px) 100vw, 1000px" placeholder="blur" />
          <Image className="gw-shot-dark" src={recapDark} alt={c.winAlt} sizes="(max-width: 820px) 100vw, 1000px" placeholder="blur" />
        </div>
        <div className="gw-shots-side" aria-hidden="true">
          <Image className="gw-shot-light" src={achLight} alt="" sizes="(max-width: 820px) 60vw, 420px" />
          <Image className="gw-shot-dark" src={achDark} alt="" sizes="(max-width: 820px) 60vw, 420px" />
        </div>
      </div>
      <figcaption className="gw-shots-cap">{c.winCaption}</figcaption>
    </figure>
  );
}
