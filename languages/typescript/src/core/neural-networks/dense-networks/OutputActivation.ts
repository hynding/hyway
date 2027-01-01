/**
 * What the last layer makes of its sums, and with it what it is trained for: numbers as they are
 * (`identity`), a chance for each on its own (`sigmoid`), or chances that add up to 1 (`softmax`).
 */
export type OutputActivation = "identity" | "sigmoid" | "softmax";
