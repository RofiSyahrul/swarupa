/** The parts of the Worker environment that the site uses. */
declare module 'cloudflare:workers' {
  export const env: { ASSETS: { fetch(address: URL): Promise<Response> } };
}
