import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {coreHeight,relief} from '../public/site.js';
const read=name=>readFileSync(new URL('../public/assets/'+name,import.meta.url));
export const site=JSON.parse(read('site.json'));
const unpack=name=>new Uint8Array(gunzipSync(read(name)));
export const ground=coreHeight(site,relief(site,unpack('height.pack').buffer,unpack('light.pack')));
