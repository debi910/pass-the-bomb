const M=require('../src/modem.js'),fs=require('fs');
const sr=48000,pk=M.encode(M.pack({t:0,from:3,to:0,hop:42,fuse:100,gid:0x5b}),sr,{sym:0.08});
const n=sr*8,x=new Float32Array(n);for(let r=0;r<3;r++){const o=Math.floor(sr*(1+r*2.5));for(let i=0;i<pk.length;i++)x[o+i]=pk[i]*0.3;}
const b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,x[i]))*32767),44+i*2);fs.writeFileSync(process.argv[2],b);
