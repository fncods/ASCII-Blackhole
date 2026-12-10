export type RenderResolution = { columns: number; rows: number; rayColumns: number; rayRows: number };
/** Character density is independent of the expensive light-ray buffer. No hidden glyph downgrade. */
export function resolveDensity(columns: number, aspect: number, rayBudget = 380000): RenderResolution {
  columns=Math.max(64,Math.min(1536,Math.round(columns)));aspect=Math.max(.2,aspect);
  const rows=Math.max(32,Math.min(2400,Math.round(columns/aspect*2/3)));
  const scale=Math.min(1,Math.sqrt(rayBudget/(columns*rows)),768/columns);
  return {columns,rows,rayColumns:Math.max(64,Math.round(columns*scale)),rayRows:Math.max(32,Math.round(rows*scale))};
}
