import fs from "fs";
import ExcelJS from "exceljs";
import { parseTabunganTargetWorkbook } from "../lib/tabungan-target-reference";
import { buildTabunganActivityExcelBuffer } from "../lib/tabungan-activity-export";

async function main() {
  const buf = fs.readFileSync("Target Week 1.xlsx");
  const parsed = parseTabunganTargetWorkbook(buf);
  if (!parsed.ok) throw new Error(parsed.error);
  console.log("parsed rows", parsed.data.rows.length, "weeks", parsed.data.weekNumbers);
  console.log("14200", parsed.data.rows.find((r) => r.kodeCabang === "14200"));

  const out = await buildTabunganActivityExcelBuffer({
    asOf: "2026-09-08",
    allReports: [],
    targetRows: parsed.data.rows,
  });
  const outPath = "tmp-activity-tabungan-test.xlsx";
  fs.writeFileSync(outPath, out);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(outPath);
  console.log(
    "sheets",
    wb.worksheets.map((w) => w.name),
  );
  const dash = wb.getWorksheet("Dashboard");
  if (!dash) throw new Error("Dashboard missing");
  console.log("A1", dash.getCell("A1").value);
  console.log(
    "E9",
    dash.getCell("E9").value,
    "J9",
    dash.getCell("J9").value,
    "AV9",
    dash.getCell("AV9").value,
    "BG9",
    dash.getCell("BG9").value,
  );
  let ext = 0;
  dash.eachRow((row) =>
    row.eachCell({ includeEmpty: false }, (cell) => {
      const v = cell.value;
      const s =
        typeof v === "string"
          ? v
          : v && typeof v === "object" && "formula" in v
            ? String((v as { formula: string }).formula)
            : "";
      if (s.includes("Open New CIF")) ext++;
    }),
  );
  console.log("external cif leftovers", ext);
  fs.unlinkSync(outPath);
  console.log("OK golden smoke");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
