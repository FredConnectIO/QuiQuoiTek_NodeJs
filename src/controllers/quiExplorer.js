const fs = require('node:fs/promises');
const path = require('node:path');
const { fileURLToPath } = require('node:url');
const db = require('../db');

const escapeHtml = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

module.exports = async function quiExplorer(req, res, type = 'Qui', lien = 'Doc') {
  res.set('Cache-Control', 'no-store');
  res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
  const { domaine, target = '' } = req.query;
  if (typeof domaine !== 'string' || !domaine || typeof target !== 'string' || /[:\0]/.test(target)) {
    return res.sendStatus(400);
  }
  const parts = target.split(/[\\/]+/).filter(Boolean);
  if (parts.some(part => /^[. ]+$/.test(part))) return res.sendStatus(400);

  const { rows } = await db.query('SELECT niv1 FROM parametre WHERE lower(trim(nom)) = lower($1)',
    [`lien${lien}${type}${domaine}_prefixe`]);
  const prefix = rows[0]?.niv1?.trim();
  if (!prefix) return res.status(404).send('Aucun répertoire configuré pour ce domaine.');

  const link = (segments, label, newTab = false) => {
    const params = new URLSearchParams({ domaine, target: segments.join('/') });
    const attrs = newTab ? ' target="_blank" rel="noopener"' : '';
    return '<a href="?' + escapeHtml(params.toString()) + '"' + attrs + '>' + escapeHtml(label) + '</a>';
  };
  const parent = parts.length ? link(parts.slice(0, -1), '↑ Dossier parent') : '';
  const domainPath = /^file:/i.test(prefix) ? fileURLToPath(prefix) : prefix;
  const folder = type === 'Qui' ? 'Qui' : domaine.toUpperCase() === 'CINE' ? 'Films' : '';
  const base = path.join(domainPath, folder);
  try {
    if (!path.isAbsolute(base)) return res.status(400).send('Répertoire configuré invalide.');
    const root = await fs.realpath(base);
    const current = await fs.realpath(path.join(root, ...parts));
    // Vérifier aussi la destination réelle des jonctions et des liens symboliques.
    const relative = path.relative(root, current);
    if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
      return res.sendStatus(403);
    }
    const stat = await fs.stat(current);
    if (stat.isFile()) {
      if (path.extname(current).toLowerCase() === '.pdf') {
        res.set('Content-Disposition', 'inline');
        res.set('Content-Security-Policy', "default-src 'none'; object-src 'self'");
        return res.sendFile(current);
      }
      return res.download(current);
    }
    if (!stat.isDirectory()) return res.sendStatus(404);

    const contents = await fs.readdir(current, { withFileTypes: true });
    const { pdf } = req.query;
    if (typeof pdf === 'string' && /\.pdf$/i.test(pdf)) {
      const name = pdf.toLowerCase();
      const match = contents.find(entry => entry.isFile() && entry.name.toLowerCase() === name);
      if (match) {
        const params = new URLSearchParams({ domaine, target: [...parts, match.name].join('/') });
        return res.redirect('?' + params);
      }
    }

    const entries = contents
      .filter(entry => entry.isDirectory() || entry.isFile())
      .sort((a, b) => b.isDirectory() - a.isDirectory() || a.name.localeCompare(b.name, 'fr', { numeric: true }));
    const items = entries.map(entry => '<li>' + (entry.isDirectory() ? '📁 ' : '📄 ') +
      link([...parts, entry.name], entry.name, entry.isFile() && /\.pdf$/i.test(entry.name)) + '</li>').join('');
    res.send('<!doctype html><html lang="fr"><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<title>' + escapeHtml(path.basename(current)) + '</title>' +
      '<style>body{font:16px system-ui;max-width:60rem;margin:2rem auto;padding:0 1rem;overflow-wrap:anywhere}' +
      'h1{font-size:1.2rem}ul{padding:0;list-style:none}li{padding:.6rem;border-bottom:1px solid #ddd}' +
      'a{color:#14539b;text-decoration:none}a:hover{text-decoration:underline}</style>' +
      '<h1>' + escapeHtml(current) + '</h1>' + parent +
      (items ? '<ul>' + items + '</ul>' : '<p>Ce dossier est vide.</p>') + '</html>');
  } catch (error) {
    if (['ENOENT', 'ENOTDIR'].includes(error.code)) {
      const requestedPath = path.join(base, ...parts);
      return res.status(404).send('<meta charset="utf-8"><p>Dossier ou fichier introuvable.</p>' +
        '<p><code>' + escapeHtml(requestedPath) + '</code></p>' + parent);
    }
    if (['EACCES', 'EPERM'].includes(error.code)) return res.sendStatus(403);
    throw error;
  }
};
