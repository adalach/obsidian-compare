import { describe, expect, it } from "vitest";
import { cellAt, cellTextMap, lineOfTableRow, sourceCharInCell, sourceOffsetAt, tableCells } from "../src/editor/tableCells";

const texts = (line: string) => tableCells(line).map(({ from, to }) => line.slice(from, to));

describe("tableCells", () => {
	it("splits a row at its pipes", () => {
		expect(texts("| Alpha | 12.40 | 10.0 | 1.24 |")).toEqual(["Alpha", "12.40", "10.0", "1.24"]);
	});

	it("handles rows without outer pipes, escaped pipes and empty cells", () => {
		expect(texts("Alpha | 12.40")).toEqual(["Alpha", "12.40"]);
		expect(texts("| a \\| b | |")).toEqual(["a \\| b", ""]);
	});

	it("finds the cell of a character", () => {
		const line = "| Alpha | 12.40 | 10.0 |";
		expect(cellAt(tableCells(line), line.indexOf("10.0"))).toBe(2);
	});
});

describe("table rows and clicks", () => {
	it("maps rendered rows to source lines, skipping the separator line", () => {
		expect(lineOfTableRow(10, 0)).toBe(10);
		expect(lineOfTableRow(10, 1)).toBe(12);
		expect(lineOfTableRow(10, 3)).toBe(14);
	});

	it("maps a click in a cell to the character in the source line", () => {
		const line = "| Alpha | 12.40 | 10.0 |";
		expect(sourceCharInCell(line, 1, " 12.40 ", 3)?.ch).toBe(line.indexOf("12.40") + 2);
		expect(sourceCharInCell(line, 2, "10.0", 1)?.ch).toBe(line.indexOf("10.0") + 1);
	});

	it("maps clicks through markup the cell does not render", () => {
		const line = "| **Alpha** beta | 1 |";
		const found = sourceCharInCell(line, 0, "Alpha beta", 6);
		expect(line[found!.ch!]).toBe("b");
		expect(line.slice(found!.cell.from, found!.cell.to)).toBe("**Alpha** beta");
		expect(sourceCharInCell(line, 5, "x", 0)).toBeNull();
	});
});

describe("cellTextMap", () => {
	it("skips line breaks and emphasis marks", () => {
		const source = "First part.<br>Second **bold** part.";
		const rendered = " First part.Second bold part. ";
		const map = cellTextMap(source, rendered)!;
		const at = (text: string) => rendered.slice(map[source.indexOf(text)], map[source.indexOf(text) + text.length]);
		expect(at("Second")).toBe("Second");
		expect(at("bold")).toBe("bold");
		expect(at("part.")).toBe("part.");
		expect(sourceOffsetAt(map, rendered.indexOf("bold"))).toBe(source.indexOf("bold"));
	});

	it("gives up when the rendered text is not in the source", () => {
		expect(cellTextMap("$x^2$", "x²")).toBeNull();
	});
});
