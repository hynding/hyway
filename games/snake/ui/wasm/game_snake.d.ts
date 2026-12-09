/* tslint:disable */
/* eslint-disable */

export class SnakeGame {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * `"wall"`, `"self"` or empty when still alive.
     */
    death_reason(): string;
    /**
     * `"up"`, `"down"`, `"left"` or `"right"`: the direction of the last step.
     */
    direction(): string;
    /**
     * `[x, y]`, or empty when there is no food (board full).
     */
    food(): Int32Array;
    height(): number;
    interval_ms(): number;
    constructor(seed: number, width: number, height: number, wrap: boolean);
    restart(): void;
    score(): number;
    /**
     * Queues a turn; returns false if it was ignored (reversal, repeat, full buffer, bad name).
     */
    set_direction(direction: string): boolean;
    /**
     * Flat `[x, y, ...]`, head first.
     */
    snake(): Int32Array;
    /**
     * `"ready"`, `"playing"`, `"paused"`, `"won"` or `"lost"`.
     */
    status(): string;
    tick(): void;
    toggle_pause(): void;
    width(): number;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_snakegame_free: (a: number, b: number) => void;
    readonly snakegame_death_reason: (a: number) => [number, number];
    readonly snakegame_direction: (a: number) => [number, number];
    readonly snakegame_food: (a: number) => [number, number];
    readonly snakegame_height: (a: number) => number;
    readonly snakegame_interval_ms: (a: number) => number;
    readonly snakegame_new: (a: number, b: number, c: number, d: number) => number;
    readonly snakegame_restart: (a: number) => void;
    readonly snakegame_score: (a: number) => number;
    readonly snakegame_set_direction: (a: number, b: number, c: number) => number;
    readonly snakegame_snake: (a: number) => [number, number];
    readonly snakegame_status: (a: number) => [number, number];
    readonly snakegame_tick: (a: number) => void;
    readonly snakegame_toggle_pause: (a: number) => void;
    readonly snakegame_width: (a: number) => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
