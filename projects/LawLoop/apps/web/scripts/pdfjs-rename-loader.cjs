/**
 * pdfjs-dist ships pre-bundled by webpack, so its build declares its own
 * `var __webpack_require__` and `var __webpack_exports__`. In `next dev` every
 * module is wrapped in eval(), and those hoisted declarations shadow the real
 * webpack runtime variables. The first runtime call then receives `undefined`
 * ("Object.defineProperty called on non-object"). Renaming pdf.js's private
 * copies removes the clash. It is a pure identifier rename, safe in production too.
 * Upstream: mozilla/pdf.js#20478 (closed as wontfix).
 */
module.exports = function pdfjsRenameLoader(source) {
  return source
    .replace(/\b__webpack_require__\b/g, "__pdfjs_require__")
    .replace(/\b__webpack_exports__\b/g, "__pdfjs_exports__");
};
