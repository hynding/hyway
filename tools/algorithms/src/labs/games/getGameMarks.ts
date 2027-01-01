import type { Mark } from "../../lab/Mark.ts";
import type { GameBoard } from "./GameBoard.ts";
import { getCellLayout } from "./getCellLayout.ts";
import type { PlayedMove } from "./PlayedMove.ts";

const GAP = 2;
const PIECE_SHARE = 0.36;
const RING_SHARE = 0.1;
const CELL_STRENGTH = 0.5;

/** A cell of the board, and the piece in it, if any. */
const getCellMarks = (
  { cellSize, getMiddle }: ReturnType<typeof getCellLayout>,
  piece: number,
  cell: number,
): Mark[] => {
  const middle = getMiddle(cell);
  const side = cellSize - 2 * GAP;
  const corner = { x: middle.x - side / 2, y: middle.y - side / 2 };
  const size = { width: side, height: side };
  const ground: Mark = { kind: "cell", ...corner, ...size, tone: "faint", strength: CELL_STRENGTH };
  if (piece === 0) return [ground];
  const colour = piece === 1 ? "blue" : "orange";
  const tone = piece === 1 ? "first" : "second";
  return [ground, { kind: "dot", ...middle, radius: cellSize * PIECE_SHARE, tone, label: colour }];
};

/** The board after a move: its cells and pieces, the last one marked, and the line that won. */
export const getGameMarks = (board: GameBoard, { position, cell }: PlayedMove): Mark[] => {
  const layout = getCellLayout(board);
  const { cells, line } = position;
  const marks = cells.flatMap((piece, index) => getCellMarks(layout, piece, index));
  if (cell !== null) {
    const radius = layout.cellSize * RING_SHARE;
    marks.push({ kind: "dot", ...layout.getMiddle(cell), radius, tone: "strong" });
  }
  if (line !== null) {
    const points = line.map(layout.getMiddle);
    marks.push({ kind: "line", points, tone: "strong", stroke: "thick" });
  }
  return marks;
};
