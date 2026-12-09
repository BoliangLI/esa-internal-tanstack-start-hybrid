import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { useLocale } from '../locale';

const getSnapshot = createServerFn({ method: 'GET' }).handler(() => ({
  generatedAt: new Date().toISOString(),
  id: crypto.randomUUID(),
}));

export const Route = createFileRoute('/guides/$slug')({
  loader: async ({ params }) => {
    const slug = params.slug;
    if (slug !== 'static-snapshot' && slug !== 'live-snapshot') throw notFound();
    return { slug, snapshot: await getSnapshot() };
  },
  component: Guide,
});

function Guide() {
  const { t } = useLocale();
  const { slug, snapshot } = Route.useLoaderData();
  const configuredForPrerender = slug === 'static-snapshot';
  return (
    <article className="space-y-5 border-t-2 border-[var(--ink)] pt-5">
      <h1 className="text-2xl font-semibold">{configuredForPrerender ? t('Prerender candidate', '预渲染示例') : t('Live route loader', '实时路由加载')}</h1>
      <p>{configuredForPrerender
        ? t('The optional native prerender build includes this URL. A static delivery preserves the snapshot ID across full reloads.', '原生预渲染构建可包含此 URL。以静态文件提供时，刷新页面会保留快照 ID。')
        : t('The same file route renders this URL on demand. A full reload creates a new snapshot.', '同一个文件路由按请求渲染此 URL。刷新页面会生成新快照。')}</p>
      <dl className="space-y-2 rounded-sm border border-[var(--border)] p-4">
        <dt>{t('Route parameter', '路由参数')}</dt><dd><code>{slug}</code></dd>
        <dt>{t('Snapshot ID', '快照 ID')}</dt><dd data-snapshot-id={snapshot.id}><code>{snapshot.id}</code></dd>
        <dt>{t('Generated at', '生成时间')}</dt><dd><time dateTime={snapshot.generatedAt}>{snapshot.generatedAt}</time></dd>
      </dl>
      <Link to="/guides/$slug" params={{ slug: configuredForPrerender ? 'live-snapshot' : 'static-snapshot' }}>
        {configuredForPrerender ? t('Open the live URL', '打开实时快照') : t('Open the prerender URL', '打开预渲染快照')}
      </Link>
    </article>
  );
}
