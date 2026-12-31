# Public API

The public API of the three packages. `pnpm api:update` writes this file from the code, so do not edit it. A change in this file can break the code of users. [ADR 0016](adr/0016-stable-api.md) says which changes need a new major version.

## `swarupa`

```ts
export interface ReadonlySignal<T> {
  readonly value: T;
}

export interface SetupContext<Host extends HTMLElement = HTMLElement> {
  host: Host;
  get<S extends string>(selector: S): Match<S>;
  query<S extends string>(selector: S): Match<S> | null;
  queryAll<S extends string>(selector: S): Match<S>[];
}

export interface Signal<T> {
  value: T;
}

export interface Token<T> extends Symbol {
  readonly [typeOfValue]?: (value: T) => T;
}

export declare function bindAttr(
  element: Element,
  name: string,
  fn: () => string | number | boolean | null,
): Fn;

export declare function bindClass(element: Element, name: string, fn: () => boolean): Fn;

export declare function bindGroup(element: HTMLFieldSetElement, signal: Signal<string>): Fn;

export declare function bindGroup(
  element: HTMLFieldSetElement | HTMLSelectElement,
  signal: Signal<string[]>,
): Fn;

export declare function bindInput<
  Field extends FormField,
  Name extends keyof Field & FieldProperty,
>(element: Field, property: Name, signal: Signal<Field[Name]>): Fn;

export declare function bindStyle(
  element: Element & ElementCSSInlineStyle,
  name: string,
  fn: () => string | number,
): Fn;

export declare function bindText(element: Element, fn: () => string | number): Fn;

export declare function computed<T>(fn: () => T): ReadonlySignal<T>;

export declare function define<Tag extends string>(
  tag: Tag,
  setup: (context: SetupContext<ElementOf<Tag>>) => void,
): void;

export declare function define<Tag extends string>(
  tag: Tag,
  setup: (context: SetupContext<ElementOf<Tag>> & { internals: ElementInternals }) => void,
  options: { formAssociated: true },
): void;

export declare function delegate<Type extends string, Selector extends string>(
  root: Document | (Element & GlobalEventHandlers),
  type: Type | readonly Type[],
  selector: Selector,
  handler: (event: EventOf<HTMLElement, Type>, match: Match<Selector>) => void,
  options?: AddEventListenerOptions & { once?: never },
): Fn;

export declare function each<T>(
  list: HTMLElement,
  items: () => readonly T[],
  key: (item: T) => string | number,
  setup: (row: SetupContext, item: ReadonlySignal<T>) => void,
): void;

export declare function effect(fn: Fn): Fn;

export declare function exposeProp<Host extends HTMLElement, Name extends keyof Host & string>(
  host: Host,
  name: Name,
  initial: Host[Name],
): Signal<Host[Name]>;

export declare function flush(): void;

export declare function getAbortSignal(): AbortSignal;

export declare function getJson<T>(root: ParentNode, name: string): T;

export declare function on<Target extends EventTarget, Type extends string>(
  target: Target,
  type: Type | readonly Type[],
  handler: (event: EventOf<Target, Type>) => void,
  options?: AddEventListenerOptions,
): Fn;

export declare function onCleanup(fn: Fn): void;

export declare function onVisible(element: Element, fn: Fn, options?: VisibleOptions): Fn;

export declare function readAttr(element: Element, name: string): ReadonlySignal<string | null>;

export declare function readFromParent<T>(
  host: HTMLElement,
  token: Token<T>,
): ReadonlySignal<T | undefined>;

export declare function readOnEvent<Target extends EventTarget, Type extends string, T>(
  target: Target,
  type: Type | readonly Type[],
  fn: (event?: EventOf<Target, Type>) => T,
  options?: AddEventListenerOptions,
): ReadonlySignal<T>;

export declare function readVisible(
  element: Element,
  options?: VisibleOptions,
): ReadonlySignal<boolean>;

export declare function savedSignal(
  key: string,
  options?: StorageOption & { parse?: undefined },
): Signal<string | null>;

export declare function savedSignal<T>(key: string, options: ParseOption<T>): Signal<T | null>;

export declare function shareWithChildren<T>(
  host: HTMLElement,
  token: Token<T>,
  fn: NoInfer<() => T>,
): void;

export declare function signal<T>(initial: T): Signal<T>;

export declare function untracked<T>(fn: () => T): T;
```

Declarations without an export of their own, which the exports use.

```ts
type Bare<Selector extends string> = Selector extends `${infer Start}[${string}]${infer End}`
  ? Bare<`${Start}${End}`>
  : Selector extends `${infer Start}(${string})${infer End}`
    ? Bare<`${Start}${End}`>
    : Selector;

type ElementOf<Tag extends string> = Tag extends keyof HTMLElementTagNameMap
  ? HTMLElementTagNameMap[Tag]
  : HTMLElement;

type EventMap<Target> = Target extends Window
  ? WindowEventMap
  : Target extends Document
    ? DocumentEventMap
    : Target extends Element & GlobalEventHandlers
      ? HTMLElementEventMap
      : Target extends MediaQueryList
        ? MediaQueryListEventMap
        : Record<never, never>;

type EventOf<Target, Type extends string> = Type extends keyof EventMap<Target>
  ? EventMap<Target>[Type]
  : Event;

type FieldProperty = 'value' | 'valueAsNumber' | 'checked';

type Fn = () => void;

type FormField = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

type FoundElement<Tag extends string> =
  Tag extends Exclude<keyof SVGElementTagNameMap, keyof HTMLElementTagNameMap>
    ? SVGElementTagNameMap[Tag]
    : ElementOf<Tag>;

type LastPart<Selector extends string> = Selector extends `${string} ${infer Rest}`
  ? LastPart<Rest>
  : Selector;

type Match<Selector extends string> =
  Bare<Selector> extends `${string},${string}`
    ? HTMLElement
    : FoundElement<TagOf<LastPart<Bare<Selector>>>>;

interface ParseOption<T> extends StorageOption {
  parse: (saved: unknown) => T;
}

interface StorageOption {
  storage?: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
}

type TagOf<Part extends string> = Part extends `${infer Start}${'.' | '#' | ':'}${string}`
  ? TagOf<Start>
  : Part;

interface VisibleOptions {
  margin?: string;
}

declare const typeOfValue: unique symbol;
```

## `swarupa-lint`

The names that a user writes, and the JSON schemas for the options of each rule.

```json
{
  "commands": ["swarupa-lint"],
  "entries": ["swarupa-lint"],
  "biomePlugins": ["swarupa-lint/useDefine"],
  "rules": {
    "swarupa/needs-scope": [],
    "swarupa/selectors": [
      {
        "type": "object",
        "properties": { "markup": { "type": "string" } },
        "required": ["markup"],
        "additionalProperties": false
      }
    ],
    "swarupa/use-define": []
  }
}
```

The field in `package.json` that the command reads.

```ts
export interface PackageSettings {
  'swarupa-lint': { selectors?: Pair[]; 'needs-scope'?: string | string[] };
}

export interface Pair {
  scripts: string | string[];
  markup: string;
}
```

## `swarupa-testing`

```ts
export declare function cleanup(): void;

export declare function json(name: string, data: unknown): string;

export declare function mount<E extends Element = HTMLElement>(html: string): E;
```

## `swarupa-testing/node`

This entry has no exports.
