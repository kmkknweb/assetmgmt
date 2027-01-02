const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const source = fs.readFileSync(__dirname+'/../store/admin.html','utf8');
for (const mismatch of [false,true]) {
  const calls=[], alerts=[], location={};
  const ctx={
    location, alert:m=>alerts.push(m), visualDraft:{loc:50,width:3,type:'asset'},
    document:{getElementById:()=>({})}, sessionStorage:{removeItem(){}},
    gv:k=>({name:'ทดสอบ',asset_tag:'A',visual_tags:'B',notes:'คงไว้',model_id:'7',status_id:'1'})[k]||'',
    apiCall(method,path,body,done){
      calls.push(path);
      if(method==='POST'){
        assert.equal(body.location_id,50);
        assert.equal(body.rtd_location_id,50);
        assert.equal(body.notes,'คงไว้\n[VISUAL_STORAGE_WIDTH:3]');
        done({status:'success',payload:{id:body.asset_tag==='A'?1:2}});
      }else done({asset_tag:path==='hardware/1'?'A':'B',notes:'คงไว้\n[VISUAL_STORAGE_WIDTH:3]',rtd_location:mismatch?null:{id:50}});
    }
  };
  for(const name of ['loadAssets','loadConsumables','loadAccessories','loadLocations','loadCategories','loadModels','loadUsers'])ctx[name]=()=>{};
  vm.runInNewContext(source.slice(source.indexOf('function doSave('),source.indexOf('\n}',source.indexOf('function doSave('))+2)+';doSave("asset",null)',ctx);
  assert.equal(alerts.length,mismatch?1:0);
  assert.equal(!!location.href,!mismatch);
  assert.deepEqual(calls,mismatch?['hardware','hardware/1']:['hardware','hardware/1','hardware','hardware/2']);
}
