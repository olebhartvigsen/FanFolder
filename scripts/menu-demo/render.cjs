// With Playwright and ffmpeg on PATH, run from anywhere:
// CHROMIUM=/usr/bin/chromium NODE_PATH=$(npm root -g) node scripts/menu-demo/render.cjs
const { chromium } = require('playwright');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {execFileSync} = require('node:child_process');
const ff = args => execFileSync('ffmpeg', ['-nostdin','-hide_banner','-loglevel','error','-y',...args], {stdio:'inherit'});
async function main(){
  const out = path.resolve(__dirname, '../../assets');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'ff-menu-render-'));
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
    const page = await browser.newPage({viewport:{width:840,height:1252},deviceScaleFactor:1});
    page.on('pageerror', e => { throw e; });
    await page.goto(pathToFileURL(path.join(__dirname,'scene.html')).href);
    await page.evaluate(()=>document.fonts.ready);
    const rate=24, frames=rate*await page.evaluate(()=>duration);
    const poster=await page.evaluate(()=>posterTime);
    const visible = t=>page.evaluate(t=>{draw(t);return [...document.querySelectorAll('#rows > g')].filter(e=>+e.getAttribute('opacity')>.99).map(e=>e.querySelector('text').textContent);},t);
    assert.deepEqual(await visible(1.5),[]);
    assert.equal((await visible(poster)).length,15);
    assert.deepEqual(await visible(8),['Harbor.svg','Poppies.svg']);
    const sizes=t=>page.evaluate(t=>{
      draw(t);
      const rect=s=>document.querySelector(s).getBoundingClientRect();
      return {tile:+document.querySelector('#active').getAttribute('opacity'),
        thumbnail:rect('#rows use').width, label:rect('#rows text').width,
        taskbar:rect('#active').toJSON()};
    },t);
    const idle=await sizes(0), target=await sizes(1.5), hover=await sizes(4), full=await sizes(poster), filtered=await sizes(8);
    assert(target.tile>idle.tile+.5);
    assert(hover.thumbnail>full.thumbnail*1.35 && hover.label===full.label);
    assert.equal(filtered.thumbnail,full.thumbnail);
    for (const t of [target,hover,full,filtered]) assert.deepEqual(t.taskbar,idle.taskbar);
    for (let i=0;i<frames;i++) {
      await page.evaluate(t=>draw(t),i/rate);
      await page.screenshot({path:path.join(tmp,`${String(i).padStart(3,'0')}.png`),omitBackground:true});
    }
    await browser.close(); browser=null;
    ff(['-framerate',String(rate),'-i',path.join(tmp,'%03d.png'),'-an','-vf','scale=630:940:flags=lanczos','-c:v','libvpx-vp9','-pix_fmt','yuva420p','-b:v','0','-crf','34','-row-mt','1','-cpu-used','4',path.join(tmp,'taskbar-demo.webm')]);
    ff(['-i',path.join(tmp,`${String(Math.round(poster*rate)).padStart(3,'0')}.png`),'-frames:v','1','-c:v','libwebp','-lossless','1',path.join(tmp,'taskbar-demo.webp')]);
    // Decode the alpha plane, not just the container's alpha flag.
    for (const ext of ['webm','webp']) {
      const decoder=ext==='webm' ? ['-c:v','libvpx-vp9','-ss',String(poster)] : [];
      const alpha=execFileSync('ffmpeg',['-v','error',...decoder,'-i',path.join(tmp,'taskbar-demo.'+ext),'-vf','alphaextract','-frames:v','1','-f','rawvideo','-pix_fmt','gray','-'],{maxBuffer:4*1024*1024});
      assert.equal(alpha.length,ext==='webm' ? 630*940 : 840*1252);
      assert.equal(alpha[0],0); assert(alpha.includes(255));
    }
    for(const ext of ['webm','webp']) await fs.copyFile(path.join(tmp,'taskbar-demo.'+ext),path.join(out,'taskbar-demo.'+ext));
    console.log(`Rendered ${frames} frames with alpha into ${out}`);
  } finally { if(browser) await browser.close(); await fs.rm(tmp,{recursive:true,force:true}); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
