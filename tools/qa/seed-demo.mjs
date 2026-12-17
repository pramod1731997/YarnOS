// Isolated browser tests only. Refuse to write to any existing database.
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {randomBytes,pbkdf2Sync} from 'node:crypto';
const home=process.env.YARNOS_DATA;
if(!home||existsSync(join(home,'mill.sqlite'))||!process.env.YARNOS_QA_PASS)throw Error('Use an empty temporary test folder');
const v=JSON.parse(readFileSync(process.argv[2]));
const {save,close}=await import('../../server/store.mjs');
const users=v.users.map(u=>{
 const salt=randomBytes(12).toString('hex');
 return {...u,salt,proof:pbkdf2Sync(process.env.YARNOS_QA_PASS,salt,600000,32,'sha256').toString('base64')};
});
save({users,devices:[],logs:v.logs,factory:v.factory},0);close();
