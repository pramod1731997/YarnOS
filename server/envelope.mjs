import {generateKeyPairSync,createPublicKey,privateDecrypt,createDecipheriv} from 'node:crypto';
import {existsSync,writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {home} from './store.mjs';

// A locked tablet can forward ciphertext without retaining a decryption key.
const path=join(home,'queue.key');
if(!existsSync(path)){
 const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});
 writeFileSync(path,privateKey.export({type:'pkcs8',format:'pem'}),{flag:'wx',mode:0o600});
}
const key=readFileSync(path);
export const publicKey=createPublicKey(key).export({format:'jwk'});
export function openEnvelope(x){
 const aes=privateDecrypt({key,oaepHash:'sha256'},Buffer.from(x.wrapped,'base64'));
 const body=Buffer.from(x.payload,'base64');
 const cipher=createDecipheriv('aes-256-gcm',aes,body.subarray(0,12));
 cipher.setAAD(Buffer.from(x.id));
 cipher.setAuthTag(body.subarray(-16));
 const {input}=JSON.parse(Buffer.concat([cipher.update(body.subarray(12,-16)),cipher.final()]));
 if(input.action!=='pack'||input.client!==x.client||input.as!==x.as||input.op!==x.id)throw Error('Invalid envelope');
 return input;
}
