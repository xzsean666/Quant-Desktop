import crypto from 'node:crypto';

console.log('Generating Ed25519 Key Pair for Quant License Server...');

const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519', {
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

console.log('\n--- PRIVATE KEY (Set as LICENSE_SIGNING_PRIVATE_KEY in server secrets) ---');
console.log(privateKey);

console.log('--- PUBLIC KEY (Embed inside Desktop Client binary) ---');
console.log(publicKey);
