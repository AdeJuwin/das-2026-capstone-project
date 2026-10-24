import {randomBytes, randomUUID} from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function newId() {
  // Generate a new unique identifier using the crypto API
  return randomUUID();
}

export function referenceId(length = 8) {
  // Generate a reference ID which is readable and can be used for tracking purposes and math.random is not secure enough for generating unique identifiers in a production environment.
    const bytes = randomBytes(length);
    let code = '';
    for(const byte of bytes) {
        code += ALPHABET[byte % ALPHABET.length];
    } 
    return code;
}