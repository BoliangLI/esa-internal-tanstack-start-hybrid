import { useEffect, useState } from 'react';
import { useLocale } from '../locale';

export function ElapsedClock({
  generatedAt,
  ttlSeconds,
}: {
  generatedAt: string;
  ttlSeconds?: number;
}) {
  const { t } = useLocale();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const generatedMs = Date.parse(generatedAt);
  const elapsed =
    now !== null && !Number.isNaN(generatedMs)
      ? Math.max(0, Math.floor((now - generatedMs) / 1000))
      : null;

  const pct =
    elapsed !== null && ttlSeconds
      ? Math.min(100, Math.round((elapsed / ttlSeconds) * 100))
      : 0;

  return (
    <section className="rounded-sm border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
          {t("Browser Clock vs. Server Snapshot", "浏览器时钟与服务端快照")}
        </span>
        <span className="font-mono text-xs text-[var(--ink-secondary)]">
          {now !== null ? new Date(now).toISOString() : t('Synchronizing...', '正在同步…')}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <div>
          <div className="text-xs text-[var(--ink-muted)]">{t("Snapshot Age", "快照年龄")}</div>
          <div className="mt-0.5 font-mono text-xl font-semibold text-[var(--ink)]">
            {elapsed !== null ? `${elapsed}s` : '--'}
          </div>
        </div>
        {ttlSeconds !== undefined && (
          <div>
            <div className="text-xs text-[var(--ink-muted)]">{t("Cache Window", "缓存有效期")}</div>
            <div className="mt-0.5 font-mono text-sm font-medium text-[var(--ink)]">
              {elapsed === null
                ? t(`${ttlSeconds}s window`, `${ttlSeconds} 秒窗口`)
                : elapsed >= ttlSeconds
                  ? t(`Expired (${elapsed}s / ${ttlSeconds}s) — reload to revalidate`, `已过期（${elapsed} 秒 / ${ttlSeconds} 秒），刷新可触发再验证`)
                  : t(`Fresh (${elapsed}s / ${ttlSeconds}s)`, `有效（${elapsed} 秒 / ${ttlSeconds} 秒）`)}
            </div>
          </div>
        )}
      </div>
      {ttlSeconds !== undefined && (
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-xs bg-[var(--surface-subtle)]">
          <div
            className={`h-full transition-all duration-500 ${
              elapsed !== null && elapsed >= ttlSeconds ? 'bg-amber-600' : 'bg-[var(--accent)]'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </section>
  );
}
