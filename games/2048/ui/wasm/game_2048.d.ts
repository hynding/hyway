/* tslint:disable */
/* eslint-disable */

export class Game2048 {
    free(): void;
    [Symbol.dispose](): void;
    best(): number;
    keep_playing(): void;
    /**
     * `direction` is `"up"`, `"down"`, `"left"` or `"right"`. Returns true if the board changed.
     */
    move(direction: string): boolean;
    constructor(seed: number, best: number);
    restart(): void;
    score(): number;
    size(): number;
    /**
     * `"playing"`, `"won"` or `"lost"`.
     */
    status(): string;
    /**
     * Flat `[id, value, row, col, ...]`, four numbers per tile.
     */
    tiles(): Uint32Array;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_game2048_free: (a: number, b: number) => void;
    readonly game2048_best: (a: number) => number;
    readonly game2048_keep_playing: (a: number) => void;
    readonly game2048_move: (a: number, b: number, c: number) => number;
    readonly game2048_new: (a: number, b: number) => number;
    readonly game2048_restart: (a: number) => void;
    readonly game2048_score: (a: number) => number;
    readonly game2048_size: (a: number) => number;
    readonly game2048_status: (a: number) => [number, number];
    readonly game2048_tiles: (a: number) => [number, number];
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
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
