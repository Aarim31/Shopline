const axe = require('axe-core');

let axeSource = null;

async function runAxe(window, options = {}) {
  if (!axeSource) axeSource = axe.source;
  if (!window.axe) window.eval(axeSource);
  return window.axe.run(window.document, Object.assign({
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
    rules: { 'color-contrast': { enabled: false } }
  }, options));
}

function summarizeViolations(results) {
  return results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodes: violation.nodes.map((node) => ({
      target: node.target.join(' '),
      summary: node.failureSummary
    }))
  }));
}

module.exports = { runAxe, summarizeViolations };
