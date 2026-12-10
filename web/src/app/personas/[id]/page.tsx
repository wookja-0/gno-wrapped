import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PERSONA_IDS } from '@/lib/art';
import { PERSONA_TITLES } from '@/lib/wrapped';
import { PageShell } from '@/components/PageShell';
import { PersonaDetailLoading } from '@/components/PersonaDetail';
import { PersonaDetailLoader } from '@/components/PersonaDetailLoader';

// /personas/<id>: one persona's page, linked from /personas, the recap and the home's card set.
type Props = PageProps<'/personas/[id]'>;

export function generateStaticParams() {
  return PERSONA_IDS.map((id) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const title = PERSONA_TITLES[id];
  return title ? { title: `${title} · Realm Wrapped`, description: `The ${title} persona on Realm Wrapped: its rule, and how the addresses with it spent Mainnet Season 1.` } : {};
}

export default function Page({ params }: Props) {
  return (
    <PageShell>
      <Suspense fallback={<PersonaDetailLoading />}>
        <Persona params={params} />
      </Suspense>
    </PageShell>
  );
}

// the id is read inside the Suspense boundary, so the shell can stream before it resolves
async function Persona({ params }: { params: Props['params'] }) {
  const { id } = await params;
  if (!PERSONA_IDS.includes(id)) notFound();
  return <PersonaDetailLoader id={id} />;
}
