import {woods} from "./nature.js"
import original from "./planting.json";
import plan from "./parcels.json";
import { outerTrees } from "./land.js";
// The yard of the police station: no branches over the cars or before its door.
const yard = (t) => Math.hypot(Math.max(0, Math.abs(t.x - 102) - 7.8), Math.max(0, Math.abs(t.z - 87) - 9.4)) < (t.radius ?? 3.5);
export default woods(original
  .map((t) => {
    const p = plan.moved[t.id];
    return p ? { ...t, x: p[0], z: p[1] } : t;
  })
  .concat(plan.trees)).filter((t) => !yard(t)).concat(outerTrees);
