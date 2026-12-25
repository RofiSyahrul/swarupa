/** The `exports` of the package do not name its types. */
declare module 'petite-vue' {
  export function createApp(data?: object): { mount(): void; unmount(): void };
  export function reactive<T extends object>(target: T): T;
}
