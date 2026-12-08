import { showAdminAccess } from "../session.js";

document.querySelector("#editor-links").hidden = !(await showAdminAccess(document.querySelector("#status")));
