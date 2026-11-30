global.TextEncoder = require("util").TextEncoder;
global.TextDecoder = require("util").TextDecoder;

// jsdom strips Node's built-in fetch globals, but next-auth v5 (via
// next/server) needs Request/Response/Headers/fetch at import time.
// Restore them from Node's own implementation.
const nodeGlobals = ["fetch", "Request", "Response", "Headers", "FormData"];
for (const name of nodeGlobals) {
  if (typeof global[name] === "undefined" && typeof globalThis[name] !== "undefined") {
    global[name] = globalThis[name];
  }
}

// Same story for the web streams globals: undici (pulled in by @vercel/blob,
// which the image upload field imports) touches ReadableStream at import time.
const webStreams = require("node:stream/web");
for (const name of ["ReadableStream", "WritableStream", "TransformStream"]) {
  if (typeof global[name] === "undefined" && webStreams[name]) {
    global[name] = webStreams[name];
  }
}

// jsdom can't parse CSS container queries (@container, used by the portfolio
// page) and logs every stylesheet that has one. Tests don't check layout, so
// only those messages are hidden; every other console.error still shows.
const consoleError = console.error;
console.error = (...args) => {
  const [first] = args;
  if (first?.type === "css parsing" && String(first.detail).includes("@container")) return;
  consoleError(...args);
};

require("dotenv").config({ path: ".env.local" });
import "@testing-library/jest-dom";
