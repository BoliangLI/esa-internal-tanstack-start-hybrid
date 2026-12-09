/** Opt-in native Start builds. Normal production builds keep the hybrid server. */
export function startBuildOptions(mode: string) {
  if (mode === 'spa') return { spa: { enabled: true } };
  if (mode === 'prerender') {
    return {
      pages: [{ path: '/guides/static-snapshot' }],
      prerender: {
        enabled: true,
        autoStaticPathsDiscovery: false,
        crawlLinks: false,
        failOnError: true,
      },
    };
  }
}
