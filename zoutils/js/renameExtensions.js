#!/usr/bin/env node
/**
 * Renomme les fichiers d’un dossier et de ses sous-dossiers en remplaçant
 * leur extension. Le contenu des fichiers est conservé.
 *
 * Depuis la racine du projet
 *   cd "C:\PARTAGE\GitHub\QuiQuoiTek_NodeJs"
 *   node zoutils/js/renameExtensions.js <dossier> <ancienne_extension> <nouvelle_extension>
 *
 * Exemple avec un chemin contenant des espaces
 *   node zoutils/js/renameExtensions.js "C:\Mes fichiers" txt .md
 *
 * Le point initial est facultatif. La recherche respecte la casse.
 * Les liens symboliques sont ignorés pendant le parcours. Si le nom de
 * destination existe déjà, le script signale le conflit et poursuit le parcours.
 * Le bilan indique le nombre de renommages et d’échecs. Un échec entraîne
 * un code de sortie de 1.
 */
const fs = require('node:fs/promises');
const path = require('node:path');

function parseExtension(value) {
  const extension = value.replace(/^\./, '');
  if (!extension || /[<>:"/\\|?*\x00-\x1f]|^\.|[. ]$/.test(extension)) {
    throw new Error(`Extension invalide : ${JSON.stringify(value)}`);
  }
  return `.${extension}`;
}

async function* listFiles(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      yield* listFiles(entryPath);
    } else if (entry.isFile()) {
      yield entryPath;
    }
  }
}

async function destinationExists(source, destination) {
  const existing = await fs.lstat(destination).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (!existing) return false;

  // Sur un volume insensible à la casse, la destination peut désigner la source.
  if (existing.isFile() && source.toLowerCase() === destination.toLowerCase()) {
    return (await fs.realpath(source)) !== (await fs.realpath(destination));
  }
  return true;
}

async function main(args) {
  if (args.length !== 3 || !args[0]) {
    console.error('Usage : node renameExtensions.js <dossier> <ancienne_extension> <nouvelle_extension>');
    process.exitCode = 1;
    return;
  }

  const [directory, oldValue, newValue] = args;
  const oldExtension = parseExtension(oldValue);
  const newExtension = parseExtension(newValue);
  let renamed = 0;
  let failed = 0;

  for await (const source of listFiles(path.resolve(directory))) {
    const name = path.basename(source);
    if (oldExtension === newExtension || name.length <= oldExtension.length || !name.endsWith(oldExtension)) {
      continue;
    }

    const newName = name.slice(0, -oldExtension.length) + newExtension;
    const destination = path.join(path.dirname(source), newName);
    try {
      if (await destinationExists(source, destination)) {
        throw new Error(`la destination existe déjà : ${destination}`);
      }
      await fs.rename(source, destination);
      console.log(`${source} → ${newName}`);
      renamed++;
    } catch (error) {
      console.error(`Erreur pour ${source} : ${error.message}`);
      failed++;
    }
  }

  console.log(`Fichiers renommés : ${renamed}. Échecs : ${failed}.`);
  if (failed) process.exitCode = 1;
}

main(process.argv.slice(2)).catch((error) => {
  console.error(`Erreur : ${error.message}`);
  process.exitCode = 1;
});
