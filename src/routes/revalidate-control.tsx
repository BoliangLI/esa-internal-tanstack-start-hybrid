import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { publicFetch } from '../publicFetch';

const snapshot = createServerFn({ method: 'GET' }).handler(async () => ({
  generationId: crypto.randomUUID().slice(0, 8),
}));

export const Route = createFileRoute('/revalidate-control')({
  loader: () => snapshot({ fetch: publicFetch }),
  component: ScopePage,
});

function ScopePage() {
  const data = Route.useLoaderData();
  return (
    <section className="space-y-4 border-t-2 pt-5" data-isr-generation-id={data.generationId}>
      <a className="underline" href="/revalidate">← Revalidate</a>
      <h1 className="text-xl font-semibold">Cache-Tag · revalidate-control</h1>
      <p>Generation ID · <code>{data.generationId}</code></p>
    </section>
  );
}
