// Linux packaging: the launcher adds --no-sandbox only where AppArmor forbids the sandbox and no profile/setuid helper fixes it;
// package.json builds AppImage + deb + rpm + tar.gz with the launcher, the AppArmor profile and portable rpm requirements.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { lanzador } = require('../build/despues-empaquetar');

function probar({ restringido, perfil }) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'lanz-'));
  fs.writeFileSync(path.join(d, 'userns'), restringido ? '1\n' : '0\n');
  const sh = lanzador('paddock-x')
    .replace('/proc/sys/kernel/apparmor_restrict_unprivileged_userns', path.join(d, 'userns'))
    .replace('/proc/sys/kernel/unprivileged_userns_clone', path.join(d, 'no-existe'))
    .replace('/etc/apparmor.d/paddock-x', perfil ? path.join(d, 'userns') : path.join(d, 'sin-perfil'));
  fs.writeFileSync(path.join(d, 'paddock-x'), sh, { mode: 0o755 });
  fs.writeFileSync(path.join(d, 'paddock-x.bin'), '#!/bin/sh\necho "$@"\n', { mode: 0o755 });
  return execFileSync(path.join(d, 'paddock-x'), ['--abc'], { encoding: 'utf8' }).trim();
}

test('launcher: --no-sandbox only on AppArmor-restricted systems without a profile', () => {
  assert.strictEqual(probar({ restringido: false }), '--abc');
  assert.strictEqual(probar({ restringido: true, perfil: false }), '--no-sandbox --abc');
  assert.strictEqual(probar({ restringido: true, perfil: true }), '--abc');
});

test('package.json: every Linux format, launcher hook, AppArmor profile for deb and rpm, soname requirements for rpm', () => {
  const b = require('../package.json').build;
  assert.deepStrictEqual(b.linux.target, ['AppImage', 'deb', 'rpm', 'tar.gz']);
  assert.strictEqual(b.afterPack, 'build/despues-empaquetar.js');
  assert.strictEqual(b.deb.appArmorProfile, 'build/apparmor-profile.tpl');
  assert.strictEqual(b.rpm.appArmorProfile, 'build/apparmor-profile.tpl');
  assert.ok(b.rpm.depends.every((d) => d === 'xdg-utils' || /\.so(\.\d+)?\(\)\(64bit\)$/.test(d)), 'rpm requirements by soname work on Fedora and openSUSE alike');
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'build', 'apparmor-profile.tpl'), 'utf8'), /\$\{executable\}\{,\.bin\}/);
});

// The package scripts, run against a throwaway root instead of / (same text, /usr/bin and /opt moved there).
test('package scripts: own links only, upgrades keep them, the .rpm leaves no empty folders', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'pkg-'));
  const usr = path.join(raiz, 'usr/bin'), opt = path.join(raiz, 'opt/Paddock'), bin = path.join(opt, 'resources/app.asar.unpacked/bin');
  fs.mkdirSync(usr, { recursive: true });
  const correr = (tpl, ...args) => {
    const sh = fs.readFileSync(path.join(__dirname, '..', 'build', tpl), 'utf8')
      .replace(/\$\{sanitizedProductName\}/g, 'Paddock').replace(/\$\{executable\}/g, 'paddock-x')
      .replace(/\/usr\/bin\//g, usr + '/').replace(/\/opt\//g, path.join(raiz, 'opt') + '/').replace(/\/etc\//g, path.join(raiz, 'etc') + '/');
    const archivo = path.join(raiz, tpl);
    fs.writeFileSync(archivo, sh);
    // only the part about `paddock` / `paddock-run`: the rest is electron-builder's and touches the system
    const desde = sh.indexOf(tpl === 'after-install.tpl' ? '# `paddock` and' : '# The links made on install');
    const cabeza = tpl === 'after-remove.tpl' ? sh.slice(0, sh.indexOf('# Delete the link')) : '';
    fs.writeFileSync(archivo, cabeza + sh.slice(desde));
    execFileSync('bash', [archivo, ...args], { encoding: 'utf8' });
  };
  const destino = (n) => { try { return fs.readlinkSync(path.join(usr, n)); } catch { return null; } };
  fs.mkdirSync(bin, { recursive: true });
  fs.writeFileSync(path.join(usr, 'paddock'), 'mine');
  correr('after-install.tpl', 'configure');
  assert.strictEqual(fs.readFileSync(path.join(usr, 'paddock'), 'utf8'), 'mine', 'a file of somebody else stays');
  assert.strictEqual(destino('paddock-run'), path.join(bin, 'paddock-run'));
  for (const args of [['upgrade', '0.1.11'], ['1']]) correr('after-remove.tpl', ...args);   // deb and rpm upgrades
  assert.strictEqual(destino('paddock-run'), path.join(bin, 'paddock-run'), 'an upgrade keeps the link');
  correr('after-remove.tpl', '0');   // rpm erase: the files are already gone, the folders are not
  assert.strictEqual(destino('paddock-run'), null);
  assert.ok(fs.existsSync(path.join(usr, 'paddock')));
  assert.ok(!fs.existsSync(opt), 'empty folders are removed');
});
