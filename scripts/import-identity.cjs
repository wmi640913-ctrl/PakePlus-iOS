'use strict';
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const env = process.env;
const ssl = env.OPENSSL_BIN;
const original = env.P12_PASSWORD;
const wrap = crypto.randomBytes(32).toString('hex');
const dir = fs.mkdtempSync(path.join(env.RUNNER_TEMP, 'identity-'));
const p12 = path.join(dir,'original.p12');
const compat = path.join(dir,'compatible.p12');
const cert = path.join(dir,'leaf.pem');
const chain = path.join(dir,'chain.pem');
const emit = (kind,msg) => console.log('::'+kind+'::P12 audit: '+msg.replaceAll('%','%25').replace(/[\r\n]/g,' '));
const fail = msg => { throw new Error(msg); };
const sensitive = [wrap,original,env.P12_DATA,env.NOTARY_PASSWORD,env.NOTARY_ACCOUNT,env.SIGNING_IDENTITY,env.TEAM_ID];
function diagnostic(r) {
  let s = r.stderr?.toString() || '';
  for(const secret of sensitive) if(secret) s=s.replaceAll(secret,'[redacted]');
  return s.split(/\r?\n/).filter(line => /^(security:|[a-f0-9]+:error:|Error |Could not |No cert|No key|Mac verify|Warning:|pkcs12:)/i.test(line))
    .map(line => line.replace(/\/[^:\s]+/g,'[path]').replace(/[A-Za-z0-9+/=]{20,}/g,'[redacted]'))
    .join(' | ').slice(0,450) || 'exit '+r.status;
}
function run(cmd,args,input,extra={}) {
  return spawnSync(cmd,args,{input,env:{PATH:env.PATH,HOME:env.HOME,LANG:'C',...extra},maxBuffer:1024*1024});
}
function check(label,r) {
  if (r.status!==0) fail(label+': '+diagnostic(r));
  return r.stdout;
}
function inspect(data,password,label) {
  const read = args => run(ssl,['pkcs12','-passin','env:PW',...args],data,{PW:password});
  const info=read(['-info','-noout']);
  check(label+' MAC',info);
  if(!/^MAC: /mi.test(info.stderr.toString())) fail(label+' missing integrity MAC');
  const pem = check(label+' leaf extraction',read(['-clcerts','-nokeys']));
  const keys = check(label+' private key extraction',read(['-nocerts','-noenc']));
  const leaves = pem.toString().match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g)||[];
  if(leaves.length!==1 || keys.toString().split('-----BEGIN PRIVATE KEY-----').length!==2)
    fail(label+' expected one leaf and one private key');
  const leaf=new crypto.X509Certificate(leaves[0]);
  const pub=check(label+' private key public component',run(ssl,['pkey','-pubout','-outform','DER'],keys));
  if(!pub.equals(leaf.publicKey.export({format:'der',type:'spki'}))) fail(label+' certificate and key do not match');
  if(!leaf.subject.split('\n').includes('OU='+env.TEAM_ID) || !leaf.subject.split('\n').includes('CN='+env.SIGNING_IDENTITY))
    fail(label+' subject mismatch: check APPLE_SIGNING_IDENTITY and APPLE_TEAM_ID');
  if(!(Date.parse(leaf.validFrom)<=Date.now() && Date.now()<Date.parse(leaf.validTo))) fail(label+' certificate outside validity period');
  return {leaf,keys,read};
}
function importFile(file,password) {
  return run('/usr/bin/security',['import',file,'-f','pkcs12','-k',env.NOTARY_KEYCHAIN,'-P',password,'-T','/usr/bin/codesign']);
}
function main() {
  const version=check('version',run(ssl,['version'])).toString().split(' ').slice(0,2).join(' ');
  const encoded=env.P12_DATA.replace(/\s/g,'');
  const data=Buffer.from(encoded,'base64');
  if (!data.length || data.toString('base64')!==encoded) fail('invalid APPLE_CERTIFICATE Base64');
  const bsd=run('/usr/bin/base64',['-D'],Buffer.from(encoded));
  const same=bsd.status===0 && data.equals(bsd.stdout);
  const result=inspect(data,original,'original');
  emit('notice',version+'; '+data.length+' bytes; macOS base64 identical='+same+'; MAC, extraction, validity, identity, team and public keys OK');
  fs.writeFileSync(p12,data,{mode:0o600});
  const first=importFile(p12,original);
  if(first.status===0) return emit('notice','original imported directly');
  emit('warning','original security import: '+diagnostic(first));
  const options=['-export','-passout','env:WRAP','-keypbe','PBE-SHA1-3DES','-certpbe','PBE-SHA1-3DES','-macalg','sha1'];
  // Reproduce the previous combined-input operation in memory for diagnosis.
  const combined=run(ssl,['pkcs12','-legacy','-in',p12,'-passin','env:PW','-noenc'],null,{PW:original});
  if(combined.status!==0) emit('warning','previous extraction: '+diagnostic(combined));
  else {
    const replay=run(ssl,['pkcs12',...options],combined.stdout,{WRAP:wrap});
    if(replay.status!==0) emit('warning','previous mixed stdin export: '+diagnostic(replay));
    else emit('notice','mixed input export also succeeded in this environment');
  }
  fs.writeFileSync(cert,result.leaf.toString(),{mode:0o600});
  const cas=check('CA extraction',result.read(['-cacerts','-nokeys']));
  if(cas.includes('BEGIN CERTIFICATE')){
    fs.writeFileSync(chain,cas,{mode:0o600});
    options.push('-certfile',chain);
  }
  const rebuilt=check('separate key and certificate export',run(ssl,['pkcs12',...options,'-in',cert,'-inkey','-'],result.keys,{WRAP:wrap}));
  const verified=inspect(rebuilt,wrap,'compatible');
  if(!verified.leaf.raw.equals(result.leaf.raw)) fail('leaf changed during rewrap');
  fs.writeFileSync(compat,rebuilt,{mode:0o600});
  check('compatible security import',importFile(compat,wrap));
  emit('notice','compatible P12 verified and imported; identical certificate and public key');
}
try { main(); }
catch(e) {
  emit('error',e.constructor===Error && !e.code ? e.message : 'internal operation failed: '+(e.code||e.name));
  process.exitCode=1;
} finally {
  fs.rmSync(dir,{recursive:true,force:true});
}
