import { colors } from "../../../app/root_styles";

export type TransitionId =
    | "sticky"
    | "plane"
    | "scribble"
    | "swing"
    | "bloom"
    | "slide"
    | "slide-out";
export type TransitionSource = { pathname: string; stageBottom?: number };

type TransitionHost = (
    from: TransitionSource,
    to: string,
    id?: TransitionId,
) => Promise<void>;

let host: TransitionHost | undefined;
let cancelActiveTransition: (() => void) | undefined;
let busy = false;
let K = 0.85; // transition speed: 1 = full length, smaller = faster
let navigationSequence = 0;

export const d = (ms: number) => ms * K;
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T>(items: readonly T[]) =>
    items[Math.floor(Math.random() * items.length)];
export const stickyNoteColors = [
    colors.rose,
    colors.roseSelected,
    "#EFC7C5",
    "#E5AAA5",
    "#D9948D",
] as const;
export const easeIO = (t: number) =>
    t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
export const easeO = (t: number) => 1 - Math.pow(1 - t, 3);
export const sleep = (ms: number) =>
    new Promise<void>((resolve) => setTimeout(resolve, ms));

export function setTransitionSpeed(factor: number) {
    if (Number.isFinite(factor) && factor > 0 && !busy) K = factor;
}

export function registerTransitionHost(
    next: TransitionHost,
    cancel: () => void,
) {
    host = next;
    cancelActiveTransition = cancel;
    return () => {
        if (host === next) {
            host = undefined;
            cancelActiveTransition = undefined;
        }
    };
}

export async function navigateWithTransition(
    fromScreen: TransitionSource,
    toScreen: string,
    transitionId?: TransitionId,
) {
    if (!host || (!busy && fromScreen.pathname === toScreen)) return;
    if (busy) cancelActiveTransition?.();
    const sequence = ++navigationSequence;
    busy = true;
    try {
        await host(fromScreen, toScreen, transitionId);
    } finally {
        if (sequence === navigationSequence) {
            busy = false;
        }
    }
}

// every tab gets its own move, all from the same sketchbook world
export const tabTransitions: Partial<Record<string, TransitionId>> = {
    "/home": "scribble", // marker scribble covers the page, then erases into home
    "/Store": "sticky", // sticky notes slap on and peel off
    "/Listings": "bloom", // the gold + button blooms open into the page
    "/Contacts": "plane", // paper plane delivers the inbox
    "/Profile/1": "swing", // profile drops in on its lanyard and swings to rest
};

// shared path for the scribble transition: a fat marker zig-zag that covers the screen
export function scribblePath(W: number, H: number, rows = 7) {
    const rowH = H / rows;
    let path = `M ${-60} ${rowH * 0.5}`;
    for (let i = 0; i < rows; i += 1) {
        const y = rowH * (i + 0.5);
        const goingRight = i % 2 === 0;
        const x1 = goingRight ? W + 60 : -60;
        const wobble = (i % 3) * 10 - 10;
        path += ` C ${goingRight ? W * 0.3 : W * 0.7} ${y - 26 + wobble}, ${goingRight ? W * 0.7 : W * 0.3} ${y + 26 - wobble}, ${x1} ${y}`;
        if (i < rows - 1) path += ` Q ${x1 + (goingRight ? 50 : -50)} ${y + rowH / 2}, ${x1} ${y + rowH}`;
    }
    const length = rows * (W + 160) * 1.08 + (rows - 1) * rowH * 1.6;
    return { path, length, stroke: rowH * 1.45 };
}

/** Only tabs with a named transition receive an animation. */
export function getTabTransition(
    destination: string,
): TransitionId | undefined {
    return tabTransitions[destination];
}
