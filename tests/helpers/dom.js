const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const publicDir = path.join(__dirname, '../../public');
const mainScript = fs.readFileSync(path.join(publicDir, 'main.js'), 'utf8');

function jsonResponse(status, body) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function waitFor(check, timeoutMs = 1000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (check()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('Timed out waiting for condition');
}

async function loadPage(fileName, pathName, options = {}) {
  const html = fs.readFileSync(path.join(publicDir, fileName), 'utf8');
  const dom = new JSDOM(html, {
    url: `http://localhost${pathName}`,
    runScripts: 'outside-only'
  });
  const calls = [];
  const fetchImpl = options.fetchImpl || (async () => jsonResponse(200, {}));

  dom.window.fetch = async (url, init) => {
    calls.push({ url, init });
    return fetchImpl(url, init);
  };

  if (options.beforeEval) options.beforeEval(dom.window);
  dom.window.eval(mainScript);

  if (dom.window.document.readyState !== 'complete') {
    await new Promise((resolve) => {
      dom.window.document.addEventListener('DOMContentLoaded', resolve, { once: true });
    });
  }
  await flush();
  if (options.waitFor) {
    await waitFor(() => options.waitFor(dom.window.document, dom.window));
  }
  await flush();

  return {
    window: dom.window,
    document: dom.window.document,
    calls,
    close: () => dom.window.close()
  };
}

module.exports = { jsonResponse, flush, waitFor, loadPage };
