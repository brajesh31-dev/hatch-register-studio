const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const http=require("node:http");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"../site");
const prefix="/hatch-register-studio/";
const files=fs.readdirSync(root,{recursive:true});
const known=new Set(files.filter(f=>fs.statSync(path.join(root,f)).isFile()));
const mime={".html":"text/html",".mjs":"text/javascript",".css":"text/css",
  ".svg":"image/svg+xml",".xml":"application/xml",".txt":"text/plain"};
const server=http.createServer((req,res)=>{
  const u=new URL(req.url,"http://localhost");
  let file=u.pathname===prefix?"index.html":
    u.pathname.startsWith(prefix)?u.pathname.slice(prefix.length):"";
  const ok=known.has(file);
  if(!ok) file="404.html";
  res.writeHead(ok?200:404,{"Content-Type":mime[path.extname(file)]||"text/plain"});
  res.end(fs.readFileSync(path.join(root,file)));
});
async function fit(page,width,motion) {
  const f=await page.evaluate(()=>{
    const offenders=[...document.querySelectorAll("body *")].filter(e=>{
      const r=e.getBoundingClientRect();
      return r.width>0&&r.height>0&&r.right>innerWidth+.5;
    }).slice(0,10).map(e=>({tag:e.tagName,id:e.id,
      right:Math.round(e.getBoundingClientRect().right)}));
    return {ok:document.documentElement.scrollWidth<=innerWidth,
      viewport:innerWidth,scroll:document.documentElement.scrollWidth,offenders};
  });
  assert.equal(f.ok,true,"Viewport "+width+" "+motion+" "+JSON.stringify(f));
}
async function paintedLine(page) {
  const drawing=page.locator("#drawing");
  const first=page.locator("#hatches line").first();
  await drawing.waitFor({state:"visible"});
  await first.waitFor({state:"attached"});
  const evidence=await first.evaluate(line=>{
    const svg=line.ownerSVGElement;
    const box=svg.getBoundingClientRect();
    const style=getComputedStyle(line);
    const visible=[];
    for(let e=line;e;e=e.parentElement) {
      const s=getComputedStyle(e);
      visible.push(s.display!=="none"&&s.visibility==="visible"&&Number(s.opacity)>0);
    }
    return {width:box.width,height:box.height,length:line.getTotalLength(),
      stroke:style.stroke,strokeWidth:parseFloat(style.strokeWidth),
      strokeOpacity:Number(style.strokeOpacity),visible:visible.every(Boolean)};
  });
  assert.ok(evidence.width>0&&evidence.height>0&&evidence.length>0&&
    evidence.stroke!=="none"&&evidence.strokeWidth>0&&evidence.strokeOpacity>0&&
    evidence.visible,"Unpainted SVG line: "+JSON.stringify(evidence));
}
async function journey(browser,url,width,motion) {
  const ctx=await browser.newContext({
    viewport:{width,height:850},hasTouch:width<=390,reducedMotion:motion
  });
  const page=await ctx.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  for(const route of ["","archive.html","method.html","privacy.html"]) {
    assert.equal((await page.goto(url+route)).status(),200);
    assert.equal(await page.locator("main h1").count(),1);
    await fit(page,width,motion);
  }
  assert.equal((await page.goto(url+"bench.html")).status(),200);
  const l=id=>page.locator("#"+id),read=id=>l(id).textContent();
  await paintedLine(page);
  assert.equal(await read("count"),"7");
  assert.equal(await read("total"),"1400.00");
  assert.equal(await read("area"),"24000.00");
  const first=page.locator("#hatches line").first();
  assert.equal(Number(await first.getAttribute("x1")),60);
  assert.equal(Number(await first.getAttribute("y1")),80);
  assert.equal(Number(await first.getAttribute("x2")),260);
  assert.equal(Number(await first.getAttribute("y2")),80);
  const saved=await l("hatches").innerHTML();
  await l("angle").focus();
  await page.keyboard.press("End");
  for(let i=0;i<6;i++) await page.keyboard.press("ArrowLeft");
  await l("spacing").focus();
  await page.keyboard.press("End");
  assert.equal(await l("hatches").innerHTML(),saved);
  const apply=page.getByRole("button",{name:"Apply plate"});
  if(width<=390) await apply.tap(); else await apply.click();
  assert.equal(await read("applied"),"90° / 32");
  assert.equal(await read("total"),"840.00");
  assert.equal(await read("history"),"1");
  await paintedLine(page);
  assert.ok(Math.abs(Number(await first.getAttribute("x1"))-256)<1e-7);
  assert.ok(Math.abs(Number(await first.getAttribute("y1"))-80)<1e-7);
  await l("inspect").selectOption({value:"6"});
  assert.equal(await page.locator("#hatches .selected").getAttribute("data-index"),"6");
  assert.ok((await read("receipt")).includes("120.00 units"));
  await l("shape").selectOption({value:"diamond"});
  await apply.click();
  assert.equal(await read("count"),"7");
  assert.equal(await read("area"),"20900.00");
  assert.equal(await read("total"),"666.73");
  await paintedLine(page);
  await l("undo").click();
  assert.equal(await l("shape").inputValue(),"rectangle");
  assert.equal(await read("total"),"840.00");
  await l("reset").click();
  assert.equal(await read("total"),"1400.00");
  assert.equal(await read("history"),"0");
  assert.equal(await l("angle").inputValue(),"0");
  await fit(page,width,motion);
  await page.goto(url+"archive.html");
  await page.getByRole("link",{name:"Open hexagon ↗"}).click();
  await page.waitForURL("**/bench.html#hexagon");
  await paintedLine(page);
  assert.equal(await l("shape").inputValue(),"hexagon");
  await fit(page,width,motion);
  assert.equal((await page.goto(url+"absent")).status(),404);
  assert.deepEqual(errors,[]);
  await ctx.close();
}
(async()=>{
  assert.ok(process.env.CHROMIUM_PATH);
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH,headless:true,args:["--no-sandbox"]
  });
  try {
    const url="http://127.0.0.1:"+server.address().port+prefix;
    for(const width of [1280,768,390,320]) {
      for(const motion of ["reduce","no-preference"]) {
        await journey(browser,url,width,motion);
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
