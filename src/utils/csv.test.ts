import { expect, it } from "vitest";
import { csvDownloadUrl } from "./csv";

it("quotes CSV cells and neutralizes spreadsheet formulas in text", () => {
  const url = csvDownloadUrl([['=1+1', 'safe,"quoted"', -2, null]]);
  const csv = decodeURIComponent(url.slice(url.indexOf(",") + 1));
  expect(csv).toBe('"\'=1+1","safe,""quoted""","-2",""');
});
