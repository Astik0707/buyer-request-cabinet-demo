import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validate,summarize,filterItems,getScenario,rub,STAGES} from './model.js';
const order=JSON.parse(await readFile(new URL('./order.json',import.meta.url)));
test('source data and exact integer-kopek calculation',()=>{
  assert.deepEqual(validate(order),{matched:9,pending:1,total:10,totalKopecks:13178600});
  for(const item of order.items.filter(x=>x.status==='matched'))assert.equal(item.quantity*item.unitPriceKopecks,item.lineTotalKopecks);
});
test('pending row has quantity, but unknown supplier and costs; not priced at zero',()=>{
  const [pending]=filterItems(order.items,'pending');assert.equal(pending.id,10);assert.equal(pending.quantity,4);assert.equal(pending.unitPriceKopecks,null);assert.equal(pending.lineTotalKopecks,null);assert.equal(pending.supplierName,null);assert.equal(rub(null),'Не определена');
});
test('filter does not change overall total',()=>{assert.equal(filterItems(order.items,'all').length,10);assert.equal(filterItems(order.items,'matched').length,9);assert.equal(filterItems(order.items,'pending').length,1);assert.equal(summarize(order).totalKopecks,13178600)});
test('all five processing stages have exactly one current step',()=>{
  for(const [index,stage] of STAGES.entries()){const state=getScenario(stage.key,order);assert.equal(state.steps.filter(x=>x.state==='done').length,index);assert.equal(state.steps.filter(x=>x.state==='current').length,1);assert.equal(state.steps[index].state,'current');assert.ok(state.next);}
});
test('processing and payment are shown separately; switching scenarios does not mutate data',()=>{
  const before=JSON.stringify(order);assert.equal(getScenario('matching',order).payment,'unpaid');assert.equal(getScenario('offer',order).payment,'unpaid');assert.equal(getScenario('prepare',order).payment,'paid');assert.equal(getScenario('shipped',order).payment,'paid');assert.equal(JSON.stringify(order),before);
});
test('invalid amount and duplicate item are rejected',()=>{const bad=structuredClone(order);bad.items[0].lineTotalKopecks++;assert.throws(()=>validate(bad));const dup=structuredClone(order);dup.items[1].id=dup.items[0].id;assert.throws(()=>validate(dup));});
test('provided PDF exists and has PDF header; links are relative and downloadable',async()=>{
  const pdf=await readFile(new URL('./invoice-demo.pdf',import.meta.url));assert.equal(pdf.subarray(0,5).toString(),'%PDF-');assert.ok(pdf.byteLength>70000);const html=await readFile(new URL('./index.html',import.meta.url),'utf8');assert.equal((html.match(/href="\.\/invoice-demo\.pdf" download=/g)||[]).length,2);
});
test('RUB formatting does not lose kopecks',()=>{assert.equal(rub(13178600).replace(/\s/g,''),'131786₽');assert.equal(rub(12345).replace(/\s/g,''),'123,45₽')});
