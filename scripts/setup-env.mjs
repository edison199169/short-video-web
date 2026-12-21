import { copyFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const copies = [
  ['.env.example', '.env'],
  ['apps/api/.env.example', 'apps/api/.env'],
];

for (const [source, target] of copies) {
  if (!existsSync(target)) {
    copyFileSync(resolve(source), resolve(target));
    console.log(`Created ${target}`);
  } else {
    console.log(`Kept existing ${target}`);
  }
}
console.log('Development environment ready. Change all secrets before production deployment.');
