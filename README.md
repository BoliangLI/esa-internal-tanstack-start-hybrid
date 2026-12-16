# TanStack Start hybrid

The default `npm run build` builds the hybrid application. Nitro prerenders `/ssg` and the other routes exercise SSR, streaming, ISR, Server Functions and API handlers. `/guides/static-snapshot` and `/guides/live-snapshot` share a file route and loader. Full reloads of either URL in the default build generate fresh snapshot IDs.

Use **EN / 中文** in the site header to change the interface language. The browser remembers the choice across routes and reloads. The first request to `/isr` after the 10-second TTL serves the previous snapshot while Nitro regenerates it in the background.

## Native TanStack Start build modes

Run each mode in a clean copy of this example so files from previous builds cannot affect the comparison.

| Build | Framework output and check |
| --- | --- |
| `npm run build:prerender` | Start prerenders `/guides/static-snapshot` to `.output/public/guides/static-snapshot/index.html`. Its HTML includes a snapshot ID. The live URL is excluded. |
| `npm run build:spa` | Start generates the HTML shell at `.output/public/_shell.html`. The ESA Nitro server serves the shell for document navigations. Server Functions and API routes use their server handlers. |

To check the ESA package, run `TANSTACK_EXAMPLE_MODE=prerender pcg build` or `TANSTACK_EXAMPLE_MODE=spa pcg build` with the workspace CLI. Compare the file under `.output/public/` with its counterpart under `.pcg/output/assets/`. For prerender mode, compare two requests to `/guides/static-snapshot` with the packaged HTML. The snapshot ID should match the file on both requests and change between requests to `/guides/live-snapshot`. For SPA mode, open an unregistered document URL and compare its response bytes with the packaged `_shell.html`. `/api/time` should still return JSON and a missing JavaScript asset should return 404.

## Refresh `/revalidate`

The page has a 60-second TTL and one application tag, `revalidate-demo`.
Each method has its own card with **Refresh by URL** and **Refresh by Tag**.
ISR probes, page checks and refresh requests use `credentials: 'same-origin'`
so the browser can send the site's access cookies.
While visible, the page checks the same URL on load and every
2 seconds. It checks immediately when you return to the tab. Manual refresh
pauses idle polling and checks the generation ID every 1.5 seconds up to 12 times.
**Age** shows the latest response header in seconds, or `—` if absent.
The active card shows the old and new generation IDs when they differ.

Each button also samples two read-only pages before and after the request.
Compare generation IDs within one 60-second cache window. Natural expiry can
also change an ID. A dash or an unavailable result is not a cache hit.

| Page | Cache-Tag | Refresh by URL | Refresh by Tag |
| --- | --- | --- | --- |
| `/revalidate` | `revalidate-demo` | changes | changes |
| `/revalidate-shared` | `revalidate-demo` | unchanged | changes |
| `/revalidate-control` | `revalidate-control` | unchanged | unchanged |


- **@alicloud-esa/functions** calls `revalidateByPath('/revalidate')` or
  `revalidateByTag('revalidate-demo')` on the server. This public demo only
  accepts these two operations. Protect this endpoint before production use.
- **Webhook** prefills the editable header with `local-purge-token`. This value
  is public. Use it for `ESA_REVALIDATE_TOKEN` only on isolated demos where
  visitors may purge caches. Keep production tokens out of browser code.
  To test with curl, set `ORIGIN` and `ESA_REVALIDATE_TOKEN` in your shell.

```sh
curl -X POST "$ORIGIN/__esa_revalidate" -H "x-revalidate-token: $ESA_REVALIDATE_TOKEN" -H 'Content-Type: application/json' -d '{"paths":["/revalidate"]}'
curl -X POST "$ORIGIN/__esa_revalidate" -H "x-revalidate-token: $ESA_REVALIDATE_TOKEN" -H 'Content-Type: application/json' -d '{"tags":["revalidate-demo"]}'
```
