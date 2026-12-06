/**
 * The cells of a Markdown table row, as character ranges of their trimmed text in the line.
 * Cells are split at unescaped pipes; the leading and trailing pipes are optional.
 */
export function tableCells(line: string): Array<{ from: number; to: number }> {
	const pipes: number[] = [];
	for (let i = 0; i < line.length; i++) {
		if (line[i] === "|" && line[i - 1] !== "\\") pipes.push(i);
	}
	const start = line.length - line.trimStart().length;
	const end = line.trimEnd().length;
	const bounds = [...pipes];
	if (pipes[0] !== start) bounds.unshift(start - 1);
	if (pipes[pipes.length - 1] !== end - 1) bounds.push(end);

	const cells: Array<{ from: number; to: number }> = [];
	for (let k = 0; k + 1 < bounds.length; k++) {
		let from = bounds[k]! + 1;
		let to = bounds[k + 1]!;
		while (from < to && /\s/.test(line[from]!)) from++;
		while (to > from && /\s/.test(line[to - 1]!)) to--;
		cells.push({ from, to });
	}
	return cells;
}

/** Index of the cell holding character `ch`, or -1. */
export function cellAt(cells: Array<{ from: number; to: number }>, ch: number) {
	return cells.findIndex(({ from, to }) => ch >= from && ch <= to);
}

/**
 * The source line (1-based) a rendered table row stands for: row 0 is the header line, and the
 * `| --- |` line below it has no row. `firstLine` is the table's first line.
 */
export function lineOfTableRow(firstLine: number, rowIndex: number) {
	return rowIndex === 0 ? firstLine : firstLine + rowIndex + 1;
}

/**
 * Where each character of a cell's source text ends up in its rendered text: `map[i]` is the
 * rendered offset of source character `i` (`map[source.length]` is the end). Markup the cell
 * does not render (`<br>`, `**`, `[[`…) is skipped by matching the rendered text as a
 * subsequence of the source. `rendered` may have spaces around it; offsets count them. Null
 * when the rendered text is not a subsequence of the source (entities, generated text).
 */
export function cellTextMap(source: string, rendered: string) {
	const lead = rendered.length - rendered.trimStart().length;
	const text = rendered.trim();
	const map: number[] = [];
	let j = 0;
	for (let i = 0; i < source.length; i++) {
		map.push(lead + j);
		if (j < text.length && source[i] === text[j]) j++;
	}
	map.push(lead + j);
	return j === text.length ? map : null;
}

/** The source character drawn at rendered offset `offset`, by a map from `cellTextMap`. */
export function sourceOffsetAt(map: number[], offset: number) {
	for (let i = 0; i + 1 < map.length; i++) {
		if (map[i]! >= offset && map[i + 1]! > map[i]!) return i;
	}
	return map.length - 1;
}

/**
 * The character in `line` for a click `offset` characters into the rendered text of cell
 * `cellIndex`, with the cell's range in the line. `ch` is null when the offset is unknown or
 * the rendered text cannot be matched to the source. Null when the row has no such cell.
 */
export function sourceCharInCell(line: string, cellIndex: number, rendered: string, offset: number | null) {
	const cell = tableCells(line)[cellIndex];
	if (!cell) return null;
	const map = offset == null ? null : cellTextMap(line.slice(cell.from, cell.to), rendered);
	return { cell, ch: map && offset != null ? cell.from + sourceOffsetAt(map, offset) : null };
}
