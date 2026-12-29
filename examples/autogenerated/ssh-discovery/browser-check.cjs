const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.TEST_CHROMIUM});
  try {
    const context = await browser.newContext({offline:true, viewport:{width:390, height:844}});
    const page = await context.newPage();
    const errors = [], external = [];
    page.on('pageerror', e=>errors.push(e.message));
    page.on('request', r=>{if(!r.url().startsWith('file:')) external.push(r.url())});
    await page.goto(pathToFileURL(process.argv[2]).href);
    const query = page.locator('#discovery');
    const ids = () => page.locator('.operation:visible').evaluateAll(cards=>cards.map(c=>c.id));
    assert.deepEqual(await ids(), ['ssh-shell','ssh-key-login','ssh-command']);
    assert.equal(await query.inputValue(), 'ssh');
    for (const entry of ['SSH public key','/keys/already here.pub', 'I WANT TO SIGN IN WITH A KEY', 'switch from password to key']) {
      await query.fill(entry);
      assert.deepEqual(await ids(), ['ssh-key-login']);
    }
    await query.fill('something irrelevant');
    assert.deepEqual(await ids(), []);
    assert.ok(await page.locator('#no-match').isVisible());
    await query.fill('my.pub');
    await query.evaluate(e=>e.setSelectionRange(2,2));
    const op=page.locator('#ssh-key-login');
    await op.locator(':scope > summary').click();
    const tests=[
      ["I haven't looked for keys yet","Look for a local key", "ls -a ~/.ssh"],
      ["I have no suitable key","Create a key pair on this device","ssh-keygen -t ed25519"],
      ["I recognize a .pub file","Find the matching private key","ssh-keygen -y"],
      ["I have several keys to choose from","Choose the identity you want to use","ssh-keygen -lf"],
      ["I selected a key; acceptance is unknown","Test a fresh login with the selected key","PreferredAuthentications=publickey"],
      ["This key needs enrollment; I have an authorized login","Enroll the public half for this account","ssh-copy-id -i ~/.ssh/work.pub"],
      ["This key needs enrollment through an administrator","Ask the account administrator to enroll it","cat ~/.ssh/work.pub"],
      ["Enrollment was attempted","Test a fresh login with the selected key","-S none"],
      ["I signed in with the account password","Test a fresh login with the selected key","IdentityAgent=none"],
      ["This key authenticated this account on a fresh connection","Connect with the accepted key","IdentityFile=~/.ssh/work"],
      ["This account disallows key login","Check the account's permitted sign-in methods","ssh -G"]
    ];
    for(const [label,move,command] of tests){
      const route=op.locator('.route').filter({has:page.getByText(label,{exact:true})});
      await route.locator(':scope > summary').click();
      assert.equal(await route.locator('h4').innerText(), move);
      assert.equal(await route.locator('.example:visible').count(),0);
      await route.locator('.commands > summary').click();
      assert.ok((await route.locator('.example:visible').allTextContents()).some(s=>s.includes(command)));
      assert.equal(await query.inputValue(),'my.pub');
    }
    await page.keyboard.press('Escape');
    assert.equal(await query.inputValue(),'my.pub');
    assert.equal(await query.evaluate(e=>e===document.activeElement),true);
    assert.equal(await query.evaluate(e=>e.selectionStart),2);
    assert.equal(await page.locator('.operation[open],.operation details[open]').count(),0);
    await query.fill('ssh');
    for(const [id,cmd] of [['ssh-shell','ssh -p'],['ssh-command','hostname']]){
      const card=page.locator('#'+id);
      for(const selector of [':scope > summary','.route > summary','.commands > summary'])
        await card.locator(selector).click();
      assert.ok((await card.locator('.example').innerText()).includes(cmd));
      await page.locator('#resume').click();
    }
    await page.locator('#options > summary').click();
    await page.locator('#search').fill('pseudo-terminal');
    assert.equal(await page.locator('.flag:visible').count(),1);
    assert.equal(await page.locator('.flag .example').innerText(),'ssh -T');
    await page.locator('#search').fill('missing');
    assert.equal(await page.locator('.flag:visible').count(),0);
    await query.fill('<img src=x onerror=alert(1)>.pub');
    assert.deepEqual(await ids(),['ssh-key-login']);
    assert.equal(await page.locator('img').count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.goto(pathToFileURL(process.argv[3]).href);
    assert.equal(await page.locator('.operation').count(),0);
    assert.equal(await page.locator('.flag .example').innerText(),'sample --output <FILE>');
    assert.ok((await page.locator('.flag p').innerText()).includes('<result> & exit.'));
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
    console.log('PASS offline Chromium: independent entries, 11 key situations, 2 other operations, command inspection, focus and query preservation, mobile width, generic flag filtering/escaping, zero external requests or page errors');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
