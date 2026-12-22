import { pits } from "./data.js";
import { IMAGE_BASE_URL, STATUS_STYLES } from "./config.js";
import "../../lib/index.js";

document.querySelector("plantation-explorer").configure({
  pits,
  statusStyles: STATUS_STYLES,
  imageBaseUrl: IMAGE_BASE_URL,
});
