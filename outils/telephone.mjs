// Ouvre l'app sur un vrai téléphone branché au même Wi-Fi.
// Docker n'écoute que sur ce Mac : ce programme relaie ses ports vers le Wi-Fi, seulement tant qu'il tourne.
import { spawn } from 'node:child_process';
import { connect, createServer } from 'node:net';
import { networkInterfaces } from 'node:os';

const PORTS = [8080, 8091, 8092];
const privee = a => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a);
const adresse = Object.entries(networkInterfaces())
  .filter(([nom]) => /^(en|eth|wl)/.test(nom))
  .flatMap(([, l]) => l)
  .find(i => i.family === 'IPv4' && !i.internal && privee(i.address))?.address;
if (!adresse) {
  console.error('Aucun Wi-Fi trouvé. Connectez le Mac au même Wi-Fi que le téléphone.');
  process.exit(1);
}
if (!(await fetch('http://127.0.0.1:8080/api/config').catch(() => null))?.ok) {
  console.error('Hopla ne tourne pas. Lancez d’abord : npm run demarrer');
  process.exit(1);
}
for (const port of PORTS)
  createServer(client => {
    const serveur = connect(port, '127.0.0.1');
    client.pipe(serveur).pipe(client);
    const fermer = () => {
      client.destroy();
      serveur.destroy();
    };
    for (const s of [client, serveur]) s.on('error', fermer).on('close', fermer);
  })
    .on('error', e => {
      console.error(`Port ${port} : ${e.message}`);
      process.exit(1);
    })
    .listen(port, adresse);

console.log(`Hopla est ouvert sur le Wi-Fi à l’adresse ${adresse}. Ctrl+C pour fermer.`);
spawn('npx', ['expo', 'start', '--lan'], {
  cwd: new URL('../mobile', import.meta.url),
  stdio: 'inherit',
  env: { ...process.env, REACT_NATIVE_PACKAGER_HOSTNAME: adresse },
}).on('exit', c => process.exit(c ?? 0));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => {});
