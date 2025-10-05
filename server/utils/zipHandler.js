const AdmZip = require('adm-zip');
const fs = require('fs');
const path = require('path');

exports.extractZipToFolder = async (zipPath, folder) => {
  if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true });
  const zip = new AdmZip(zipPath);
  zip.extractAllTo(folder, true);
  // return list of extracted file paths (filter out directories)
  const files = fs.readdirSync(folder).map(f => path.join(folder, f)).filter(fp => fs.lstatSync(fp).isFile());
  return files;
};
