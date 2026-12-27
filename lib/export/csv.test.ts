import { describe, expect, it } from "vitest";
import { escapeCsvCell, rowsToCsv } from "./csv";

describe("CSV export helpers", () => {
  it("escapes quotes, commas, and newlines per RFC 4180", () => {
    expect(escapeCsvCell('Hello, "world"')).toBe('"Hello, ""world"""');
    expect(escapeCsvCell("line1\nline2")).toBe('"line1\nline2"');
    expect(escapeCsvCell(null)).toBe("");
  });

  it("neutralizes spreadsheet formula injection prefixes", () => {
    expect(escapeCsvCell("=SUM(A1:A5)")).toBe("'=SUM(A1:A5)");
    expect(escapeCsvCell("+100")).toBe("'+100");
    expect(escapeCsvCell("@cmd")).toBe("'@cmd");
  });

  it("serializes headers and rows cleanly", () => {
    const csv = rowsToCsv(
      ["title", "amount"],
      [
        { title: "Rent", amount: 18000 },
        { title: "Food, groceries", amount: 2400.5 },
      ],
    );
    expect(csv).toBe('title,amount\r\nRent,18000\r\n"Food, groceries",2400.5');
  });
});
