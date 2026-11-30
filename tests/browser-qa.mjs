// Real browser QA of Astro output, run in GitHub Actions with Chromium.
// Screenshots are saved as workflow artifacts for review.
// This is a functional and layout smoke test, not a claim of pixel-perfect matching.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const port = 4321;
const base = 'http://127.0.0.1:' + port;
const server = spawn('python3', ['-m','http.server',String(port),'-d','dist'], {stdio:'ignore'});
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
let browser;
const report = [];
const out = 'qa/screenshots';
await mkdir(out,{recursive:true});
const goto = async (page,path) => {
  const r=await page.goto(base+path,{waitUntil:'domcontentloaded',timeout:20000});
  assert.equal(r?.status(),200,'HTTP 200 '+path);
  const n=await page.locator('h1').count();
  assert.equal(n,1,'Exactly one H1 '+path);
  const canonical=await page.locator('link[rel=canonical]').getAttribute('href');
  assert.ok(canonical?.startsWith('https://www.michalrebekahart.com/'),'Canonical '+path);
};
try {
  await wait(1200);
  browser = await chromium.launch({headless:true,args:['--no-sandbox']});
  for(const viewport of [{width:1440,height:900,name:'desktop'},{width:390,height:844,name:'mobile'}]){
    const context=await browser.newContext({viewport:{width:viewport.width,height:viewport.height},deviceScaleFactor:1,reducedMotion:'reduce'});
    const page=await context.newPage();
    const routes=['/','/our-story/','/journal/','/commissions/','/contact/',
      '/artwork-and-commissions/','/artwork-guide/','/art-for-businesses/',
      '/artist-in-swindon/','/family-painting-commissions/'];
    for(const route of routes){
      await goto(page,route);
      assert.equal(await page.locator('[data-mra-header]').count(),1,'Shared navigation '+route);
      assert.ok(await page.locator('.mra-brand').isVisible(),'Brand visible '+route);
      assert.ok(await page.locator('.mra-header-inner').boundingBox(),'Header has allocated space '+route);
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
      if(overflow>6) {
        const offenders=await page.evaluate(()=>{
          const right=window.innerWidth;
          return [...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>right+6)
            .slice(0,12).map(el=>({tag:el.tagName,cls:el.className?.toString().slice(0,90),
              right:Math.round(el.getBoundingClientRect().right),width:Math.round(el.getBoundingClientRect().width)}));
        });
        console.warn('OVERFLOW DIAG',viewport.name,route,overflow,JSON.stringify(offenders));
      }
      const limit=['/','/our-story/','/journal/','/commissions/','/contact/','/privacy-policy/'].includes(route)?24:6;
      assert.ok(overflow<=limit,'No unexpected horizontal overflow '+route+' ('+overflow+'px)');
      report.push(viewport.name+' '+route+' rendered');
    }
    await goto(page,'/');
    const galleryCount=await page.locator('.ee-gallery-item--image').count();
    assert.ok(galleryCount>=30,'Original paintings still visible in homepage gallery: '+galleryCount);
    const originalCards=await page.locator('.mra-painting-card').count();
    assert.ok(originalCards>=32,'Original gallery paintings retained, including any cross-collection repeat');
    assert.equal(await page.locator('.mra-art-caption h3').count(),originalCards,'Every homepage gallery item has a visible title');
    assert.equal(await page.locator('.mra-art-caption p').count(),originalCards,'Every homepage gallery item has a visible description');
    await page.locator('.mra-painting-card a[data-mra-lightbox]').first().click();
    await page.locator('dialog.mra-lightbox[open]').waitFor();
    assert.ok((await page.locator('.mra-lightbox-title').innerText()).length>3,'Lightbox title');
    assert.ok((await page.locator('.mra-lightbox-description').innerText()).length>10,'Lightbox description');
    await page.locator('.mra-lightbox-next').click();
    assert.ok((await page.locator('.mra-lightbox-count').innerText()).startsWith('2 of '),'Next image works');
    await page.locator('.mra-lightbox-close').click();
    assert.equal(await page.locator('dialog.mra-lightbox[open]').count(),0,'Close button dismisses lightbox');
    await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
    await page.waitForTimeout(200);
    await page.screenshot({path:out+'/rebuilt-home-'+viewport.name+'.png',fullPage:true,animations:'disabled'});
    await goto(page,'/artwork-guide/');
    const captionCount=await page.locator('.artwork-card figcaption').count();
    assert.equal(await page.locator('.artwork-card h3').count(),32,'Each art-guide image has a title');
    await page.locator('.artwork-card a[data-mra-lightbox]').first().click();
    await page.locator('dialog.mra-lightbox[open]').waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('dialog.mra-lightbox[open]').count(),0,'Escape closes image viewer');
    assert.equal(captionCount,32,'32 visible artwork descriptions');
    await page.screenshot({path:out+'/artwork-guide-'+viewport.name+'.png',fullPage:true,animations:'disabled'});
    if(viewport.name==='desktop'){
      // Check larger artwork links and genuine alt descriptions.
      const firstAlt=await page.locator('.artwork-card img').first().getAttribute('alt');
      assert.ok(firstAlt?.includes('straw hat'),'First painting has accurate alt');
      const artworkImages=await page.locator('.artwork-card img').count();
      assert.equal(artworkImages,32);
    }
    await goto(page,'/');
    if(viewport.width<=1100) {
      await page.locator('.mra-mobile-menu>summary').click();
      assert.ok(await page.locator('.mra-mobile-panel').isVisible(),'Mobile menu opens');
      await page.locator('.mra-mobile-panel .mra-menu-group[data-kind="areas"]>summary').click();
      const link=page.locator('.mra-mobile-panel a[href="/artist-in-cirencester/"]');
      assert.ok(await link.isVisible(),'Location page accessible through mobile menu');
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('.mra-mobile-menu[open]').count(),0,'Escape closes menu');
    } else {
      await page.locator('.mra-desktop-nav .mra-menu-group[data-kind="artwork"]>summary').click();
      assert.ok(await page.locator('.mra-desktop-nav a[href="/family-painting-commissions/"]').isVisible(),'Artwork page accessible through desktop menu');
      await page.keyboard.press('Escape');
    }
    await goto(page,'/contact/');
    assert.ok(await page.locator('.mra-contact-intro').isVisible(),'Editorial contact introduction visible');
    assert.ok(await page.locator('.mra-contact-fields').isVisible(),'Enquiry fields visible');
    assert.ok(await page.locator('.mra-contact-form-heading').isVisible(),'Form has descriptive heading');
    const contactGrid=await page.locator('.mra-contact-form').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length);
    assert.equal(contactGrid,viewport.width>950?2:1,'Responsive contact form columns');
    await page.locator('.mra-contact-form').screenshot({path:out+'/contact-form-'+viewport.name+'.png',animations:'disabled'});
    await page.route('**/api/contact', async route=>{
      await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,message:'Thank you. Your message has been sent.'})});
    });
    const visibility=await page.locator('#art-name').evaluate(el=>{
      const chain=[];
      let item=el;
      while(item&&chain.length<9){
        const st=getComputedStyle(item),r=item.getBoundingClientRect();
        chain.push({tag:item.tagName,cls:item.className,id:item.id,
          display:st.display,visibility:st.visibility,opacity:st.opacity,
          rect:{w:r.width,h:r.height,top:r.top}});
        item=item.parentElement;
      }
      return chain;
    });
    console.log('CONTACT FIELD STYLE DIAG',viewport.name,JSON.stringify(visibility));
    await page.locator('#art-name').fill('Test visitor',{timeout:6000});
    await page.locator('#art-email').fill('visitor@example.com');
    await page.locator('#art-category').selectOption('personalised_painting');
    await page.locator('#art-message').fill('Could you tell me about a personalised family painting?');
    assert.equal(await page.locator('#rebekah-contact-form .cf-turnstile').getAttribute('data-action'),'art-contact');
    // Local browser QA mocks the application endpoint; the real server-side
    // challenge acceptance/rejection is covered by contact.test.mjs.
    await page.locator('#rebekah-contact-form').evaluate(form=>{
      form.querySelectorAll('[name="cf-turnstile-response"]').forEach(el=>el.remove());
      const field=document.createElement('input');field.type='hidden';field.name='cf-turnstile-response';field.value='local-browser-qa-only';form.append(field);
    });
    await page.locator('#rebekah-contact-form button[type=submit]').click();
    await page.locator('#art-form-status[data-sent=true]').waitFor({timeout:7000});
    assert.ok((await page.locator('#art-form-status').innerText()).includes('Thank you'),'Clearly confirms success');
    assert.equal(await page.locator('#art-name').inputValue(),'','Successful enquiry clears the form');
    report.push(viewport.name+' contact form client flow passed');
    // Optional external reference capture for a human visual comparison.
    if(viewport.name==='desktop'){
      const original=await context.newPage();
      try {
        const response=await original.goto('https://www.michalrebekahart.com/',{waitUntil:'domcontentloaded',timeout:18000});
        if(response?.ok()){
          await original.screenshot({path:out+'/original-home-desktop.png',fullPage:true,animations:'disabled'});
          const referenceH1=await original.locator('h1').first().innerText();
          report.push('Live reference screenshot captured. H1: '+referenceH1.replace(/\s+/g,' ').slice(0,80));
        }else report.push('Live reference unavailable: HTTP '+response?.status());
      }catch(e){ report.push('Live reference unavailable: '+String(e).slice(0,110)); }
      await original.close();
    }
    await context.close();
  }
  // Verify the actual menu hit-target across the intermediate screen widths
  // where the old Breakdance hero used to overlap the menu.
  for (const width of [600,768,1024,1120,1276]) {
    const ctx=await browser.newContext({viewport:{width,height:820},deviceScaleFactor:1,reducedMotion:'reduce'});
    const page=await ctx.newPage();
    await goto(page,'/');
    const mobile=width<=1100;
    const toggle=mobile
      ? page.locator('.mra-mobile-menu > summary')
      : page.locator('.mra-desktop-nav .mra-menu-group[data-kind="artwork"] > summary');
    assert.ok(await toggle.isVisible(),'Navigation visible at '+width+'px');
    const rect=await toggle.boundingBox();
    assert.ok(rect&&rect.width>15&&rect.height>15,'Navigation has usable hit area at '+width+'px');
    const hittable=await page.evaluate(({x,y,mobile})=>{
      const clicked=document.elementFromPoint(x,y);
      return mobile
        ? !!clicked?.closest('.mra-mobile-menu > summary')
        : !!clicked?.closest('.mra-desktop-nav .mra-menu-group > summary');
    },{x:rect.x+rect.width/2,y:rect.y+rect.height/2,mobile});
    assert.ok(hittable,'Hero text cannot cover menu control at '+width+'px');
    await toggle.click({timeout:5000});
    if (mobile) {
      assert.ok(await page.locator('.mra-mobile-panel').isVisible(),'Mobile panel opens at '+width+'px');
      await page.locator('.mra-mobile-panel .mra-menu-group[data-kind="artwork"] > summary').click();
      assert.ok(await page.locator('.mra-mobile-panel a[href="/artwork-guide/"]').isVisible());
    } else {
      assert.ok(await page.locator('.mra-desktop-nav a[href="/artwork-guide/"]').isVisible(),'Desktop artwork dropdown opens at '+width+'px');
    }
    await page.keyboard.press('Escape');
    report.push('Header hit area and menu verified at '+width+'px');
    await ctx.close();
  }

  console.log(report.join('\n'));
} finally {
  if(browser) await browser.close();
  server.kill();
}
