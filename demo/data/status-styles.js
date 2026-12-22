import { PIT_STATUSES } from "./enums.js";

export const STATUS_STYLES = {
  [PIT_STATUSES.HEALTHY]: { fill: "#32b900", stroke: "#17212b" },
  [PIT_STATUSES.WEAK]: { fill: "#ff0000", stroke: "#17212b" },
  [PIT_STATUSES.EMPTY]: { fill: "#ffffff", stroke: "#17212b" },
};
