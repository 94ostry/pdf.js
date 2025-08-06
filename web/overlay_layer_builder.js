/** @typedef {import("../src/display/api").PDFPageProxy} PDFPageProxy */
// eslint-disable-next-line max-len
/** @typedef {import("../src/display/display_utils").PageViewport} PageViewport */
/** @typedef {import("./interfaces").IPDFLinkService} IPDFLinkService */

import { info } from "../src/shared/util.js";
import { setLayerDimensions } from "pdfjs-lib";

/**
 * @typedef {Object} OverlayLayerBuilderOptions
 * @property {PDFPageProxy} pdfPage
 * @property {IPDFLinkService} linkService
 * @property {function} [onAppend]
 */

class OverlayLayerBuilder {
  #onAppend = null;

  #overlayLayer = null;

  /**
   * @param {OverlayLayerBuilderOptions} options
   */
  constructor({ pdfPage, linkService, onAppend = null }) {
    this.pdfPage = pdfPage;
    this.linkService = linkService;
    this.#onAppend = onAppend;
    this.#overlayLayer = null;
    this.div = null;
    this.cancelled = false;
  }

  /**
   * @param {PageViewport} viewport
   * @param {Object} options
   * @param {string} intent (default value is 'display')
   * @returns {Promise<void>} A promise that is resolved when rendering of the
   *   annotations is complete.
   */
  async render(viewport, options, intent = "display") {
    if (intent !== "display") {
      return;
    }

    if (this.cancelled) {
      return;
    }

    const clonedViewport = viewport.clone({ dontFlip: true });

    if (this.div) {
      // If an overlayLayer already exists, refresh its
      this.#overlayLayer.update({ viewport: clonedViewport });
      this.show();
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.style.width = "100%";
    canvas.style.height = "100%";

    // Create an overlay layer div and render
    const div = (this.div = document.createElement("div"));
    div.className = "overlayLayer";
    // div.style.border = "2px solid #1976d2"; // Add border here
    div.append(canvas);

    this.#onAppend?.(div);

    this.#overlayLayer = new OverlayLayer({
      div,
      canvas,
      pageIndex: this.pdfPage.pageNumber - 1,
      viewport: viewport.clone({ dontFlip: true }),
      linkService: this.linkService,
    });

    await this.#overlayLayer.update({ viewport: clonedViewport });
    this.show();
  }

  cancel() {
    this.cancelled = true;

    if (!this.div) {
      return;
    }
    this.#overlayLayer.destroy();
  }

  hide() {
    if (!this.div) {
      return;
    }
    this.#overlayLayer.pause(/* on */ true);
    this.div.hidden = true;
  }

  show() {
    if (!this.div) {
      return;
    }
    this.div.hidden = false;
    this.#overlayLayer.pause(/* on */ false);
  }
}

/**
 * @typedef {Object} OverlayLayerOptions
 * @property {number} pageIndex
 * @property {HTMLDivElement} div
 * @property {HTMLCanvasElement} canvas
 * @property {PageViewport} viewport
 * @property {IPDFLinkService} linkService
 */
class OverlayLayer {
  #eventBus = null;

  /**
   * @param {OverlayLayerOptions} options
   */
  constructor({ pageIndex, div, canvas, viewport, linkService }) {
    this.pageIndex = pageIndex;
    this.div = div;
    this.canvas = canvas;
    this.viewport = viewport;
    this.#eventBus = linkService.eventBus;
  }

  async enable() {}

  disable() {}

  destroy() {}

  render({ viewport }) {
    info("OverlayLayer render", this.pageIndex);

    this.viewport = viewport;

    setLayerDimensions(this.div, viewport);

    this.canvas.width = this.canvas.offsetWidth;
    this.canvas.height = this.canvas.offsetHeight;

    this.#eventBus?.dispatch("overlaylayerrender", {
      source: this,
      detail: {},
    });
  }

  update({ viewport }) {
    info("OverlayLayer update", this.pageIndex);

    this.viewport = viewport;

    setLayerDimensions(this.div, viewport);

    this.canvas.width = this.canvas.offsetWidth;
    this.canvas.height = this.canvas.offsetHeight;

    this.#eventBus?.dispatch("overlaylayerupdate", {
      source: this,
      detail: {},
    });
  }

  pause(on) {
    if (on) {
      // Pause the overlay layer rendering
    } else {
      // Resume the overlay layer rendering
    }
  }
}

export { OverlayLayerBuilder };
