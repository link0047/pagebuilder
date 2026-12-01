import { sql } from "#lib/server/database/index.js";

type Usage = {
  build_id: string;
  node_id: string;
  saved_section_id: string;
  source_version: number;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Walks the content tree and collects nodes stamped with { savedSection: { id, version } }.
// Adjust `children` and `id` to match your node shape.
export function extractUsages(buildId: string, root: unknown): Usage[] {
  const found = new Map<string, Usage>();
  const walk = (node: any) => {
    if (!node || typeof node !== "object") return;
    const ref = node.savedSection;
    if (
      typeof node.id === "string" &&
      typeof ref?.id === "string" &&
      UUID.test(ref.id) &&
      Number.isInteger(ref.version)
    ) {
      found.set(node.id, {
        build_id: buildId,
        node_id: node.id,
        saved_section_id: ref.id,
        source_version: ref.version,
      });
    }
    if (Array.isArray(node.children)) node.children.forEach(walk);
  };
  walk(root);
  return [...found.values()];
}

// Rebuilds the usage rows for one build in a single transaction (delete, then insert).
// Call it after a successful save. The usage table is derived from builds.content, so if a
// request dies between the save and this call, the next save of that build repairs it.
//
// Stamps that point at a section that no longer exists are dropped by the join.
export async function syncUsages(buildId: string, content: unknown) {
  const usages = extractUsages(buildId, content);

  const clear = sql`DELETE FROM build_section_usages WHERE build_id = ${buildId}`;
  if (usages.length === 0) {
    await clear;
    return;
  }

  const insert = sql`
    INSERT INTO build_section_usages (build_id, node_id, saved_section_id, source_version)
    SELECT x.build_id, x.node_id, x.saved_section_id, x.source_version
    FROM json_to_recordset(${JSON.stringify(usages)}::json)
      AS x(build_id uuid, node_id text, saved_section_id uuid, source_version int)
    JOIN saved_sections s ON s.id = x.saved_section_id
  `;

  await sql.transaction([clear, insert]);
}
