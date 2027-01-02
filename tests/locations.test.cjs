const assert = require("node:assert/strict");
const test = require("node:test");
const vm = require("node:vm");
const fs = require("node:fs");
const load = vm.runInNewContext(fs.readFileSync(__dirname+"/../assets/locations.js","utf8")+";loadLocationPages");
test("location selectors include rows past 500",async()=>{
  const rows=Array.from({length:506},(_,i)=>({id:i+1}));
  const response=await load(async endpoint=>{
    const offset=Number(new URLSearchParams(endpoint.split("?")[1]).get("offset"));
    return {rows:rows.slice(offset,offset+500),total:506};
  });
  assert.equal(response.rows.length,506);
  assert.equal(response.rows[505].id,506);
  await assert.rejects(load(async()=>({rows:rows.slice(0,500),total:506})),/ซ้ำ/);
});
