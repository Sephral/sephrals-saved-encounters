/**
 * Two quick ways in and out: save the tokens from the token HUD, and drag an encounter from the list onto the map.
 * The pure parts (what is dragged, which tokens a HUD click saves) are exported for tests.
 */

import {MODULE_ID, t} from "./config.mjs";
import {saveSelected} from "./editor-app.mjs";
import {placeEncounter} from "./placement.mjs";
import {findEncounter} from "./store.mjs";
import {tipUsed} from "./tips.mjs";
import {countFeature} from "./usage.mjs";

/** The type of the drag data an encounter row carries. */
export const DRAG_TYPE = "SephralSavedEncounter";

/**
 * The drag data of an encounter.
 * @param {string} uuid
 * @returns {{type: string, uuid: string}}
 */
export function dragPayload(uuid) {
  return {type: DRAG_TYPE, uuid};
}

/**
 * Is this canvas drop data an encounter of ours? Returns its UUID or null.
 * @param {object} data
 * @returns {string|null}
 */
export function droppedEncounter(data) {
  if ( data?.type !== DRAG_TYPE ) return null;
  return (typeof data.uuid === "string" && data.uuid) ? data.uuid : null;
}

/**
 * The tokens a click in the HUD saves: everything selected when the HUD's token is part of the selection, else the
 * HUD's token alone.
 * @param {object[]} controlled   Selected token documents
 * @param {object} hudToken       The token document of the HUD
 * @returns {object[]}
 */
export function hudSelection(controlled, hudToken) {
  const list = [...(controlled ?? [])];
  if ( !hudToken ) return list;
  return list.some(doc => doc === hudToken || (doc.id && doc.id === hudToken.id)) ? list : [hudToken];
}

/**
 * Hook "renderTokenHUD": the button "Save as encounter" (GM).
 * @param {foundry.applications.hud.TokenHUD} hud
 * @param {HTMLElement|jQuery} html
 */
export function onRenderTokenHUD(hud, html) {
  if ( !game.user.isGM ) return;
  const element = (html instanceof HTMLElement) ? html : html?.[0];
  const column = element?.querySelector(".col.right");
  if ( !column || column.querySelector(".sse-hud-button") ) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "control-icon sse-hud-button";
  button.dataset.tooltip = t("SSE.HUD.save");
  button.setAttribute("aria-label", t("SSE.HUD.save"));
  button.innerHTML = '<i class="fa-solid fa-people-group" inert></i>';
  button.addEventListener("click", event => {
    event.preventDefault();
    event.stopPropagation();
    const tokens = hudSelection(canvas.tokens.controlled.map(token => token.document), hud.document);
    countFeature(MODULE_ID, "hudSaved");
    tipUsed(MODULE_ID, "hudSaved");
    saveSelected(tokens);
  });
  column.append(button);
}

/**
 * Hook "dropCanvasData": an encounter dragged from the list is placed at the drop point. Shift switches the grid snap
 * off, like in the preview. Returning false keeps Foundry from treating the drop as anything else.
 * @param {Canvas} canvas
 * @param {object} data
 * @param {DragEvent} [event]
 * @returns {boolean|void}
 */
export function onDropCanvasData(canvas, data, event) {
  const uuid = droppedEncounter(data);
  if ( !uuid ) return;
  if ( !game.user.isGM ) return false;
  const center = {x: Number(data.x), y: Number(data.y)};
  if ( !Number.isFinite(center.x) || !Number.isFinite(center.y) ) return false;
  const snap = !(event?.shiftKey);
  findEncounter(uuid).then(async entry => {
    if ( !entry ) return;
    const created = await placeEncounter(entry, {center, snap});
    if ( created.length ) {
      countFeature(MODULE_ID, "dragPlaced");
      tipUsed(MODULE_ID, "dragPlaced");
    }
  }).catch(err => console.error(`${MODULE_ID} | The drop could not be placed`, err));
  return false;
}
