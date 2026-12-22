import { pits, STATUS_STYLES } from "./data.js";
import { IMAGE_BASE_URL } from "./config.js";
import "./plantation-explorer/index.js";

document.querySelector("plantation-explorer").configure({
  pits,
  statusStyles: STATUS_STYLES,
  imageBaseUrl: IMAGE_BASE_URL,
});
