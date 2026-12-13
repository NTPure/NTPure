const test=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const context=vm.createContext({Uint8Array,atob,console});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../storage-commit.js'),'utf8')+'\nthis.check=ntpCheckDimensions;this.data=ntpCheckImageData;this.file=ntpCheckImageFile;this.limit=NTPURE_MAX_BACKUP_BYTES;',context);
const png=(w,h)=>{const b=Buffer.alloc(24);Buffer.from([137,80,78,71,13,10,26,10]).copy(b);b.writeUInt32BE(13,8);b.write('IHDR',12);b.writeUInt32BE(w,16);b.writeUInt32BE(h,20);return b;};
test('PNG and oversized metadata rejected before decoding',async()=>{
 assert.deepEqual(Array.from(context.check(png(3840,2160))),[3840,2160]);
 assert.throws(()=>context.check(png(20000,20000)),/too large/);
 assert.throws(()=>context.data('data:image/png;base64,'+png(10000,10000).toString('base64')),/too large/);
 await assert.rejects(context.file(new Blob([png(10000,10000)])),/too large/);
 assert.throws(()=>context.check(png(6000,4000),16000000),/too large/);
});
test('JPEG SOF and WebP VP8X, VP8L, VP8 dimension paths',()=>{
 const jpg=Buffer.from([255,216,255,192,0,8,8,0,32,0,64,1]);
 assert.deepEqual(Array.from(context.check(jpg)),[64,32]);
 const webp=Buffer.alloc(30);webp.write('RIFF',0);webp.write('WEBP',8);webp.write('VP8X',12);webp[24]=63;webp[27]=31;
 assert.deepEqual(Array.from(context.check(webp)),[64,32]);
 webp.write('VP8L',12);webp[20]=47;webp[21]=63;webp[22]=192;webp[23]=7;webp[24]=0;
 assert.deepEqual(Array.from(context.check(webp)),[64,32]);
 webp.write('VP8 ',12);webp[23]=157;webp[24]=1;webp[25]=42;webp[26]=64;webp[27]=0;webp[28]=32;webp[29]=0;
 assert.deepEqual(Array.from(context.check(webp)),[64,32]);
 assert.throws(()=>context.check(Buffer.from('broken')),/unreadable/);
 assert.equal(context.limit,64*1024*1024);
});
