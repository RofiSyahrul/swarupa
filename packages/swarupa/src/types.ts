export type Fn = () => void;

type EventMap<Target> = Target extends Window
  ? WindowEventMap
  : Target extends Document
    ? DocumentEventMap
    : Target extends Element & GlobalEventHandlers
      ? HTMLElementEventMap
      : Target extends MediaQueryList
        ? MediaQueryListEventMap
        : Record<never, never>;

/** The event of `type` on `Target`: a click is a MouseEvent. A name that the browser does not know is an Event. */
export type EventOf<Target, Type extends string> = Type extends keyof EventMap<Target>
  ? EventMap<Target>[Type]
  : Event;

/** The element type of a tag. A component adds its own type to `HTMLElementTagNameMap`. */
export type ElementOf<Tag extends string> = Tag extends keyof HTMLElementTagNameMap
  ? HTMLElementTagNameMap[Tag]
  : HTMLElement;

/** The element type of a tag in a selector. It can also be a part of an SVG. */
type FoundElement<Tag extends string> =
  Tag extends Exclude<keyof SVGElementTagNameMap, keyof HTMLElementTagNameMap>
    ? SVGElementTagNameMap[Tag]
    : ElementOf<Tag>;

/** Without `[…]` and `(…)`: the words in them are not the tag of the element. */
type Bare<Selector extends string> = Selector extends `${infer Start}[${string}]${infer End}`
  ? Bare<`${Start}${End}`>
  : Selector extends `${infer Start}(${string})${infer End}`
    ? Bare<`${Start}${End}`>
    : Selector;

type LastPart<Selector extends string> = Selector extends `${string} ${infer Rest}`
  ? LastPart<Rest>
  : Selector;

type TagOf<Part extends string> = Part extends `${infer Start}${'.' | '#' | ':'}${string}`
  ? TagOf<Start>
  : Part;

/**
 * The element type that a selector gives. The tag of the last part decides: `.bar button.open` is an
 * HTMLButtonElement. Without a tag there, or with a list of selectors, it is an HTMLElement.
 */
export type Match<Selector extends string> =
  Bare<Selector> extends `${string},${string}`
    ? HTMLElement
    : FoundElement<TagOf<LastPart<Bare<Selector>>>>;
