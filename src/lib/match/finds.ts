import { addressKey, parseFloor } from "./address";
import { daysBetween } from "./date";
import { cleanName } from "./name";
import type { Permit } from "./permit";
import type { Find } from "../shops/schema";

export const MAX_FINDS = 4;

export function findFormer(current: Permit, permits: Permit[]) {
  const key = addressKey(current.jibun, current.road);
  const { openedOn } = current;
  if (!key || !openedOn) return { finds: [], hiddenFindCount: 0 };
  const currentBase = cleanName(current.name).base;

  const all = permits
    .flatMap((p): Find[] => {
      if (p.status !== "closed" || !p.openedOn || !p.closedOn || p.closedOn < p.openedOn) return [];
      if (addressKey(p.jibun, p.road) !== key || cleanName(p.name).base === currentBase) return [];
      return [
        {
          permitId: p.id,
          name: p.name,
          openedOn: p.openedOn,
          closedOn: p.closedOn,
          kind: p.kind,
          area: p.area,
          floor: parseFloor(p.road, p.jibun),
          relation: p.closedOn <= openedOn ? "before" : "neighbor",
        },
      ];
    })
    .sort(
      (a, b) =>
        Number(a.relation === "neighbor") - Number(b.relation === "neighbor") ||
        daysBetween(b.openedOn, b.closedOn) - daysBetween(a.openedOn, a.closedOn) ||
        a.permitId.localeCompare(b.permitId),
    );

  return { finds: all.slice(0, MAX_FINDS), hiddenFindCount: Math.max(0, all.length - MAX_FINDS) };
}
