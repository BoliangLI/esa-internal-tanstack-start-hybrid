import { useEffect, useRef } from 'react';
import { useLocale } from '../locale';
import { mountRefresh, HOOK, SDK } from '../components/refreshDemo';
import { publicFetch } from '../publicFetch';
import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { setResponseHeader } from '@tanstack/react-start/server';
const DEMO_TAG = 'revalidate-demo';

const getRevalidateSnapshot = createServerFn({ method: 'GET' }).handler(async () => {
  setResponseHeader('Cache-Tag', DEMO_TAG);
  return {
    generatedAt: new Date().toISOString(),
    generationId: crypto.randomUUID().slice(0, 8),
  };
});

export const Route = createFileRoute('/revalidate')({
  loader: () => getRevalidateSnapshot({ fetch: publicFetch }),
  component: RevalidatePage,
});

function RevalidatePage() {
  const data = Route.useLoaderData();
  const { t } = useLocale();
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (panel.current) return mountRefresh(panel.current);
  }, []);
  return (
    <section ref={panel} className="mx-auto max-w-2xl space-y-6" data-isr-generation-id={data.generationId} data-isr-generated-at={data.generatedAt}>
      <header className="space-y-2">
        <div className="font-mono text-xs text-[var(--ink-muted)]">ISR · 60s</div>
        <h1 className="text-2xl font-semibold">{t('Refresh this page', '按需刷新当前页')}</h1>
        <p className="text-sm">{t('Choose either button. Watch the generation ID change when the page is rebuilt.', '任选一个按钮。页面重新生成后，下方的生成 ID 会自动更新。')}</p>
      </header>
      <div className="space-y-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="text-sm text-[var(--ink-muted)]">{t('Generation ID', '生成 ID')}</div>
        <div className="font-mono text-3xl font-semibold text-[var(--accent)]" data-current-id="">{data.generationId}</div>
        <time className="block font-mono text-xs">{data.generatedAt}</time>
        <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-[var(--border)] pt-4 text-sm">
          <span>URL <code>/revalidate</code></span>
          <span>Tag <code>revalidate-demo</code></span>
        </div>
      </div>
      <label className="block text-sm font-medium">{t('Method', '调用方式')}
        <select className="mt-2 block w-full rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 font-mono">
          <option value="sdk">@alicloud-esa/functions</option>
          <option value="webhook">Webhook</option>
        </select>
      </label>
      <div data-webhook="" hidden>
        <label className="block text-sm">Webhook Token
          <input type="password" autoComplete="off" placeholder="ESA_REVALIDATE_TOKEN" className="mt-2 block w-full rounded-md border border-[var(--border)] bg-[var(--surface)] p-3" />
        </label>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer">{t('Webhook request examples', 'Webhook 请求示例')}</summary>
          <pre className="mt-2 overflow-x-auto rounded-md bg-slate-100 p-3 text-xs text-slate-900">{HOOK}</pre>
        </details>
      </div>
      <details data-sdk="" className="text-sm">
        <summary className="cursor-pointer">{t('Server code', '查看服务端代码')}</summary>
        <pre className="mt-2 overflow-x-auto rounded-md bg-slate-100 p-3 text-xs text-slate-900">{SDK}</pre>
      </details>
      <div className="grid gap-3 sm:grid-cols-2">
        <button type="button" value="path" className="cursor-pointer rounded-md bg-blue-700 px-4 py-3 font-medium text-white hover:bg-blue-800 disabled:opacity-50">{t('Refresh by URL', '按 URL 刷新')}</button>
        <button type="button" value="tag" className="cursor-pointer rounded-md bg-emerald-700 px-4 py-3 font-medium text-white hover:bg-emerald-800 disabled:opacity-50">{t('Refresh by Tag', '按 Tag 刷新')}</button>
      </div>
      <p className="min-h-6 text-sm font-medium" role="status" aria-live="polite"></p>
    </section>
  );
}
