// Zašifruje zprávy z OVB pro aplikaci: node scripts/ovb_encrypt.mjs <prostý.json> [data/ovb-pub.json] [data/ovb-news.enc.json]
// Prostý text se do repozitáře NIKDY nedává (repo je veřejné). Šifruje se veřejným klíčem z aplikace.
import {readFileSync, writeFileSync} from "node:fs";
import {webcrypto as C} from "node:crypto";
const [src, pubP="data/ovb-pub.json", out="data/ovb-news.enc.json"]=process.argv.slice(2);
const pub=JSON.parse(readFileSync(pubP,"utf8")), data=readFileSync(src,"utf8"); JSON.parse(data);
const b64=u=>Buffer.from(u).toString("base64");
const rsa=await C.subtle.importKey("jwk",{kty:pub.kty,n:pub.n,e:pub.e,alg:"RSA-OAEP-256",ext:true},{name:"RSA-OAEP",hash:"SHA-256"},false,["encrypt"]);
const raw=C.getRandomValues(new Uint8Array(32)), iv=C.getRandomValues(new Uint8Array(12));
const aes=await C.subtle.importKey("raw",raw,"AES-GCM",false,["encrypt"]);
const ct=await C.subtle.encrypt({name:"AES-GCM",iv},aes,new TextEncoder().encode(data));
const ek=await C.subtle.encrypt({name:"RSA-OAEP"},rsa,raw);
writeFileSync(out, JSON.stringify({v:1, updated:new Date().toISOString(), ek:b64(ek), iv:b64(iv), ct:b64(new Uint8Array(ct))})+"\n");
console.log("ok", out);
