const fs = require('node:fs/promises');
const path = require('node:path');

async function formatDatedPath(rootDir, relativePath) {
  const { birthtime, mtime } = await fs.stat(path.join(rootDir, relativePath));
  return `${relativePath};${birthtime.toISOString()};${mtime.toISOString()}`;
}

async function writeDirectoryTreeText(rootDir, outputFile, tree, {
  detailed,
  omitIntermediateLevels,
  minimumLevel = 1,
}) {
  const lines = [];

  async function appendLines(nodes, level) {
    for (const node of nodes) {
      const terminal = node.children.length === 0;
      if (level >= minimumLevel && (!omitIntermediateLevels || terminal)) {
        lines.push(detailed && terminal ? await formatDatedPath(rootDir, node.path) : node.path);
      }
      await appendLines(node.children, level + 1);
    }
  }

  await appendLines(tree, 1);
  await fs.writeFile(outputFile, `${lines.join('\n')}\n`, 'utf8');
}

module.exports = { formatDatedPath, writeDirectoryTreeText };
