import { publicFetch } from '../publicFetch';
import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { setResponseHeader } from '@tanstack/react-start/server';
import { revalidateByPath, revalidateByTag } from '@alicloud-esa/functions';
import { ElapsedClock } from '../components/ElapsedClock';
import { IsrHeadersInspector } from '../components/IsrHeadersInspector';
import { useLocale } from '../locale';

const DEMO_TAG = 'revalidate-demo';
const DEMO_PATH = '/revalidate';

const getRevalidateSnapshot = createServerFn({ method: 'GET' }).handler(async () => {
  setResponseHeader('Cache-Tag', DEMO_TAG);
  return {
    generatedAt: new Date().toISOString(),
    generationId: crypto.randomUUID().slice(0, 8),
  };
});

const revalidateViaServerFn = createServerFn({ method: 'POST' })
  .validator((input: { mode: 'tag' | 'path' }) => input)
  .handler(async ({ data }) => {
    const result =
      data.mode === 'path'
        ? await revalidateByPath(DEMO_PATH)
        : await revalidateByTag(DEMO_TAG);
    return {
      ok: true,
      method: 'createServerFn + @alicloud-esa/functions',
      mode: data.mode,
      target: data.mode === 'path' ? DEMO_PATH : DEMO_TAG,
      result,
      timestamp: new Date().toISOString(),
    };
  });

export const Route = createFileRoute('/revalidate')({
  loader: () => getRevalidateSnapshot({ fetch: publicFetch }),
  component: RevalidatePage,
});

interface ActionRecord {
  id: number;
  label: string;
  endpoint: string;
  status: number;
  ok: boolean;
  latencyMs: number;
  at: string;
  payload: unknown;
}

function RevalidatePage() {
  const { t } = useLocale();
  const data = Route.useLoaderData();
  const [token, setToken] = useState('local-purge-token');
  const [autoProbe, setAutoProbe] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [logs, setLogs] = useState<ActionRecord[]>([]);
  const latest = logs[0] ?? null;

  function pushLog(entry: Omit<ActionRecord, 'id' | 'at'>) {
    setLogs((prev) => [
      { ...entry, id: (prev[0]?.id ?? 0) + 1, at: new Date().toISOString() },
      ...prev,
    ].slice(0, 12));
  }

  async function triggerHttp(
    key: string,
    label: string,
    endpoint: string,
    body: Record<string, unknown>,
    extraHeaders: Record<string, string> = {}
  ) {
    setBusyKey(key);
    const start = performance.now();
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json', ...extraHeaders },
        body: JSON.stringify(body),
      });
      const text = await res.text();
      let payload: unknown = text;
      try {
        payload = JSON.parse(text);
      } catch {}
      pushLog({ label, endpoint, status: res.status, ok: res.ok, latencyMs: Math.round(performance.now() - start), payload });
      if (res.ok && autoProbe) window.dispatchEvent(new Event('esa-isr-probe'));
    } catch (err) {
      pushLog({ label, endpoint, status: 0, ok: false, latencyMs: Math.round(performance.now() - start), payload: { error: String(err) } });
    } finally {
      setBusyKey(null);
    }
  }

  async function triggerServerFn(key: string, mode: 'tag' | 'path') {
    setBusyKey(key);
    const label = `createServerFn · ${mode === 'tag' ? `revalidateByTag('${DEMO_TAG}')` : `revalidateByPath('${DEMO_PATH}')`}`;
    const start = performance.now();
    try {
      const payload = await revalidateViaServerFn({ data: { mode }, fetch: publicFetch });
      pushLog({ label, endpoint: 'ServerFn RPC', status: 200, ok: true, latencyMs: Math.round(performance.now() - start), payload });
      if (autoProbe) window.dispatchEvent(new Event('esa-isr-probe'));
    } catch (err) {
      pushLog({ label, endpoint: 'ServerFn RPC', status: 500, ok: false, latencyMs: Math.round(performance.now() - start), payload: { error: String(err) } });
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-8">
      <header className="border-t-2 border-[var(--ink)] pt-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-xs border border-orange-200 bg-orange-50 px-2 py-0.5 font-mono text-[11px] font-medium text-orange-800">
            {t("ISR · 60s TTL · On-Demand Revalidate", "ISR · 60 秒 TTL · 按需刷新")}
          </span>
          <span className="font-mono text-xs text-[var(--ink-muted)]">
            routeRules: &#123; &apos;/revalidate/**&apos;: &#123; isr: 60 &#125; &#125; · tag: revalidate-demo
          </span>
        </div>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--ink)]">
          {t("On-Demand Cache Revalidation (TanStack Start / Nitro 3)", "按需刷新缓存（TanStack Start / Nitro 3）")}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--ink-secondary)]">
          {t("60-second Nitro 3 ISR page with ", "Nitro 3 ISR 页面缓存 60 秒，使用 ")}<code className="font-mono text-xs">Cache-Tag: revalidate-demo</code>{t(". Test all supported refresh paths: ", "。可以测试以下刷新方式： ")}<code className="font-mono text-xs">@alicloud-esa/functions</code>{' '}
          {t("(via Server Route and ", "（通过服务端路由和 ")}<code className="font-mono text-xs">createServerFn</code>{t(") and", "）以及")}{' '}
          <code className="font-mono text-xs">POST /__esa_revalidate</code>.
        </p>
      </header>

      <section
        className="grid gap-4 sm:grid-cols-3"
        data-isr-generated-at={data.generatedAt}
        data-isr-generation-id={data.generationId}
      >
        <div className="rounded-sm border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">{t("Cached Snapshot (UTC)", "缓存快照（UTC）")}</div>
          <div className="mt-1.5 font-mono text-sm font-semibold text-[var(--ink)]">{data.generatedAt}</div>
        </div>
        <div className="rounded-sm border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">{t("Generation ID", "生成 ID")}</div>
          <div className="mt-1.5 font-mono text-sm font-semibold text-[var(--accent)]">{data.generationId}</div>
        </div>
        <div className="rounded-sm border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">{t("Cache Policy", "缓存策略")}</div>
          <div className="mt-1.5 font-mono text-xs font-semibold text-[var(--ink)]">{t("60s TTL · tag: revalidate-demo", "60 秒 TTL · 标签 revalidate-demo")}</div>
        </div>
      </section>

      <ElapsedClock generatedAt={data.generatedAt} ttlSeconds={60} />

      <section className="rounded-sm border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-3.5">
          <div>
            <h2 className="m-0 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              {t("On-Demand Revalidation Workbench (TanStack Start / Nitro 3)", "按需刷新测试（TanStack Start / Nitro 3）")}
            </h2>
          </div>
          <div className="flex items-center gap-2.5">
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-xs text-[var(--ink-secondary)]">
              <input type="checkbox" checked={autoProbe} onChange={(e) => setAutoProbe(e.target.checked)} className="accent-[var(--accent)]" />
              {t("Auto-probe", "自动探测")}
            </label>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="cursor-pointer rounded-sm border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-mono text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
            >
              {t("Reload Page", "刷新页面")}
            </button>
          </div>
        </div>

        <div className="grid gap-4 p-5 lg:grid-cols-3">
          <div className="flex flex-col justify-between rounded-sm border border-[var(--border)] bg-[var(--bg)] p-4">
            <div>
              <span className="rounded-xs border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-800">
                1 · @alicloud-esa/functions (API)
              </span>
              <p className="mt-2.5 text-xs text-[var(--ink-secondary)]">
                {t("Calls ", "调用 ")}<code className="font-mono">revalidateByTag</code> / <code className="font-mono">revalidateByPath</code>{t(" in ", " ，接口为 ")}<code className="font-mono">POST /api/revalidate/functions</code>.
              </p>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => void triggerHttp('fn-tag', "@alicloud-esa/functions · revalidateByTag('revalidate-demo')", '/api/revalidate/functions', { mode: 'tag', tag: DEMO_TAG })}
                className="w-full cursor-pointer rounded-sm bg-emerald-700 px-3 py-2 text-left font-mono text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {busyKey === 'fn-tag' ? '...' : `revalidateByTag('${DEMO_TAG}')`}
              </button>
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => void triggerHttp('fn-path', "@alicloud-esa/functions · revalidateByPath('/revalidate')", '/api/revalidate/functions', { mode: 'path', path: DEMO_PATH })}
                className="w-full cursor-pointer rounded-sm border border-emerald-200 bg-emerald-50 px-3 py-2 text-left font-mono text-xs font-medium text-emerald-900 hover:border-emerald-400 disabled:opacity-50"
              >
                {busyKey === 'fn-path' ? '...' : `revalidateByPath('${DEMO_PATH}')`}
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-sm border border-[var(--border)] bg-[var(--bg)] p-4">
            <div>
              <span className="rounded-xs border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-medium text-indigo-800">
                2 · createServerFn + functions
              </span>
              <p className="mt-2.5 text-xs text-[var(--ink-secondary)]">
                {t("Calls ", "调用 ")}<code className="font-mono">@alicloud-esa/functions</code>{t(" inside a TanStack Start RPC ", " ，通过 TanStack Start RPC ")}<code className="font-mono">createServerFn</code>.
              </p>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => void triggerServerFn('sfn-tag', 'tag')}
                className="w-full cursor-pointer rounded-sm bg-indigo-700 px-3 py-2 text-left font-mono text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {busyKey === 'sfn-tag' ? '...' : `ServerFn · revalidateByTag('${DEMO_TAG}')`}
              </button>
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => void triggerServerFn('sfn-path', 'path')}
                className="w-full cursor-pointer rounded-sm border border-indigo-200 bg-indigo-50 px-3 py-2 text-left font-mono text-xs font-medium text-indigo-900 hover:border-indigo-400 disabled:opacity-50"
              >
                {busyKey === 'sfn-path' ? '...' : `ServerFn · revalidateByPath('${DEMO_PATH}')`}
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-sm border border-[var(--border)] bg-[var(--bg)] p-4">
            <div>
              <span className="rounded-xs border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-800">
                3 · POST /__esa_revalidate
              </span>
              <label className="mt-3 block">
                <span className="block font-mono text-[11px] text-[var(--ink-muted)]">x-revalidate-token</span>
                <input
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="mt-1 w-full rounded-sm border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs"
                />
              </label>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => void triggerHttp('ep-tag', "POST /__esa_revalidate · { tags: ['revalidate-demo'] }", '/__esa_revalidate', { tags: [DEMO_TAG] }, { 'x-revalidate-token': token })}
                className="w-full cursor-pointer rounded-sm bg-[var(--ink)] px-3 py-2 text-left font-mono text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {busyKey === 'ep-tag' ? '...' : `POST /__esa_revalidate { tags }`}
              </button>
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => void triggerHttp('ep-path', "POST /__esa_revalidate · { paths: ['/revalidate'] }", '/__esa_revalidate', { paths: [DEMO_PATH] }, { 'x-revalidate-token': token })}
                className="w-full cursor-pointer rounded-sm border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-left font-mono text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-50"
              >
                {busyKey === 'ep-path' ? '...' : `POST /__esa_revalidate { paths }`}
              </button>
            </div>
          </div>
        </div>

        {latest && (
          <div className="border-t border-[var(--border)] px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <div className="flex items-center gap-2">
                <span className={`rounded-xs border px-1.5 py-0.5 text-[11px] font-semibold ${latest.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800'}`}>
                  HTTP {latest.status || 'ERR'}
                </span>
                <strong>{latest.label}</strong>
                <span className="text-[var(--ink-muted)]">({latest.latencyMs} ms)</span>
              </div>
              <button type="button" onClick={() => setLogs([])} className="cursor-pointer text-[11px] text-[var(--ink-muted)]">
                {t("Clear", "清空")}
              </button>
            </div>
            <pre className="mt-2.5 mb-0 overflow-x-auto rounded-sm border border-[var(--border)] bg-[var(--bg)] p-3 font-mono text-[11px]">
              {JSON.stringify(latest.payload, null, 2)}
            </pre>
          </div>
        )}
      </section>

      <IsrHeadersInspector targetPath="/revalidate" />
    </div>
  );
}
