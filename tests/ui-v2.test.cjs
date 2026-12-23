const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const pages=['index.html','store/store.html','store/admin.html','store/bulk-asset-checkout.html','store/index.html','require/index.html','report/report.html','maintenance/index.html','maintenance/maintenance.html','maintenance/history.html','eventasset/index.html'];
const scripts=p=>Array.from(read(p).matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi),m=>m[1]);
for(const page of pages) {
 for(const [i,script] of scripts(page).entries()) new vm.Script(script,{filename:page+'#'+i});
}
const localLinks=Array.from(read('index.html').matchAll(/href="([^"]+)"/g),m=>m[1]).filter(x=>!x.startsWith('http'));
for(const link of localLinks) assert.ok(fs.existsSync(path.join(root,link.split('?')[0])),link);
assert.equal((read('index.html').match(/class="task(?: featured)?"/g)||[]).length,11);
function context(page, options={}) {
 const elements=new Map();
 const get=id=>{if(!elements.has(id)) elements.set(id,{value:'',textContent:'',innerHTML:'',hidden:false,style:{},classList:{add(){},remove(){},toggle(){}},selectedOptions:[{textContent:'งานใหญ่'}]});return elements.get(id)};
 const ctx=vm.createContext({console:{log(){},warn(){}},URLSearchParams,window:{addEventListener(){}},document:{getElementById:get,querySelectorAll:()=>[],addEventListener(){},body:{dataset:{}}},alert(){},confirm:()=>true,setTimeout(){},...options});
 vm.runInContext(read('assets/availability.js'),ctx);
 for(let s of scripts(page)){if(page==='eventasset/index.html')s=s.replace(/^init\(\);/m,'');vm.runInContext(s,ctx);}
 return {ctx,get,run:s=>vm.runInContext(s,ctx)};
}
(async()=>{
 const avail=context('require/index.html');
 assert.equal(avail.run("AssetAvailability.canCheckout({id:1,status_label:{status_type:'deployable'}})"),true);
 for(const item of [{id:1,status_label:{status_type:'undeployable'}},{id:2,status_label:{status_type:'pending'}},{id:3,status_label:{status_type:'deployable'},assigned_to:{id:1}},{id:4,status_label:{}}]) assert.equal(avail.run('AssetAvailability.canCheckout('+JSON.stringify(item)+')'),false);
 assert.equal(avail.run("normalizeStockItem({id:1,remaining_qty:0,qty_avail:10},'Accessory').disabled"),true);
 assert.equal(avail.run("normalizeAssetItem({id:1,status_label:{status_type:'pending'}}).disabled"),true);
 const store=context('store/store.html',{location:{search:'',replace:path=>{store.get('redirect').value=path}}});
 assert.equal(read('store/store.html').includes('id="screen-home"'),false);
 assert.equal(store.run('openRequestedMode()'),false);
 assert.equal(store.get('redirect').value,'../');
 store.run("location.search='?mode=checkout';showScreen=(n)=>{document.getElementById('route').value=n};openRequestedMode()");
 assert.equal(store.get('route').value,'checkout');
 store.run("renderAssets([{id:1,name:'Test asset',asset_tag:'A1',status_label:{name:'Ready to Deploy',status_type:'deployable'}}])");
 assert.match(store.get('stock-list').innerHTML,/Test asset/);
 assert.match(store.get('stock-list').innerHTML,/badge ready/);
 store.run('bulkCheckoutList=[];renderBulkList()');
 assert.equal(store.get('am-queue-count').textContent,'0 รายการ');
 for(const p of ['store/index.html','maintenance/index.html'])assert.match(read(p),/location.replace\('\.\.\/'\)/);
 const bulk=context('store/bulk-asset-checkout.html');
 bulk.run("renderAssetList=()=>{};renderSelectedList=()=>{};currentAssets=[{id:1,status_label:{status_type:'deployable'}},{id:2,status_label:{status_type:'undeployable'}},{id:3,assigned_to:{id:1},status_label:{status_type:'deployable'}}];selectAllReady()");
 assert.equal(bulk.run('selectedMap.size'),1);
 let fail=false, offsets=[];
 const report=context('report/report.html',{fetch:async url=>{
  if(fail) return {ok:false,status:503};
  const endpoint=new URL(url).searchParams.get('endpoint');
  const offset=Number(new URLSearchParams(endpoint.split('?')[1]).get('offset'));offsets.push(offset);
  return {ok:true,json:async()=>({total:3,rows:offset===0?[{id:1},{id:2}]:[{id:3}]})};
 }});
 assert.equal((await report.run("fetchAllRows('hardware')")).length,3);assert.deepEqual(offsets,[0,2]);
 fail=true;await assert.rejects(report.run("fetchAllRows('hardware')"),/HTTP 503/);
 await report.run('loadAll()');
 assert.match(report.get('report-notice').textContent,/ไม่สามารถโหลด/);
 assert.equal(report.get('report-print').disabled,true);
 const event=context('eventasset/index.html');
 event.get('templateSelect').value='1';event.get('eventSize').value='large';
 event.run("templates=[{id:'1',name:'Test',date:'-'}];worshipItems=[{tid:'1',cat:'อาหาร',item:'ธูป',defQty:6}];eqBaseItems=[{cat:'อุปกรณ์',item:'โต๊ะ',small:2,medium:5,large:9}];eqExtraItems=[];renderWorship=()=>{};renderEquipment=()=>{};showCustomSections=()=>{};setStatus=()=>{};loadTemplate();customEquip=[{name:'เก้าอี้เพิ่มเติม',qty:3}];preparePrint()");
 assert.equal(event.run('curEquip[0].qty'),9);
 assert.match(event.get('am-print-event').textContent,/เก้าอี้เพิ่มเติม/);
 assert.match(event.get('am-print-event').textContent,/ธูป/);
 console.log('PASS: script syntax, portal links, readiness, zero stock, bulk selection, report pagination/error handling, event sizes and complete print.');
})().catch(e=>{console.error(e);process.exitCode=1});

