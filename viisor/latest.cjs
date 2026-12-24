// node viisor/latest.cjs <setup.exe> <folder>: moves the installer there under its release name and writes latest.json.
// The updater (src/vs/platform/update/electron-main/updateService.win32.ts) reads latest.json from the newest release.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const [, , setup, folder] = process.argv;
const { viisorVersion, commit, date } = JSON.parse(fs.readFileSync(path.join(process.env.VIISOR_BUILD, 'resources/app/product.json'), 'utf8'));
const name = `Viisor-${viisorVersion}-setup.exe`;
fs.renameSync(setup, path.join(folder, name));
fs.writeFileSync(path.join(folder, 'latest.json'), JSON.stringify({
	version: commit,
	productVersion: viisorVersion,
	timestamp: Date.parse(date),
	url: `https://github.com/splure/Viisor/releases/download/v${viisorVersion}/${name}`,
	sha256hash: crypto.createHash('sha256').update(fs.readFileSync(path.join(folder, name))).digest('hex'),
}, undefined, '\t') + '\n');
