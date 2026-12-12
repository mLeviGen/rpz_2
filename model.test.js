"use strict";
const assert=require("node:assert/strict"), test=require("node:test");
const m=require("./model.js");
const frame=(angle,...km)=>({scanAngle:angle,echoResponses:km.map(k=>({time:k*2/m.C}))});
test("час у секундах дає відстань у км з урахуванням двостороннього шляху",()=>{
  assert.equal(m.toKm(0),0);
  assert.ok(Math.abs(m.toKm(.0005)-74.9481145)<1e-8);
  assert.equal(m.toKm("0.001"),null);
  assert.equal(m.toKm(-1),null);
});
test("чотири напрямки; 0° угорі, кут зростає за годинниковою стрілкою",()=>{
 const check=(a,x,y)=>{const p=m.point(a,150);assert.ok(Math.abs(p.x-x)<1e-9);assert.ok(Math.abs(p.y-y)<1e-9)};
 check(0,300,59);check(90,541,300);check(180,300,541);check(270,59,300);
});
test("порожня відповідь оновлює кут і не створює точок",()=>{
  const p=new m.Plot();p.add(frame(2,12));p.add(frame(4));
  assert.equal(p.angle,4); assert.equal(p.points.length,1); assert.equal(p.frames,2);
});
test("декілька відбиттів з одного валідного повідомлення",()=>{
 const p=new m.Plot();p.add(JSON.stringify(frame(12,65,112)));
 assert.deepEqual(p.points.map(q=>Math.round(q.km)),[65,112]);
});
test("відкидання некоректного пакета та некоректних ехо",()=>{
 const p=new m.Plot();assert.equal(p.add("{"),false);
 assert.equal(p.add({scanAngle:400,echoResponses:[]}),false);
 p.add({scanAngle:2,echoResponses:[null,{time:-1},{time:4},{time:NaN},{time:.0001}]});
 assert.equal(p.rejected,2);assert.equal(p.points.length,1);
});
test("плавне згасання і видалення після трьох обертів",()=>{
 const p=new m.Plot();p.add(frame(0,70));p.add(frame(180));
 assert.ok(p.visible()[0].opacity<1);
 for(let i=1;i<=2;i++){p.add(frame(356));p.add(frame(0));assert.equal(p.points.length,1); }
 p.add(frame(356));p.add(frame(0));assert.equal(p.turn,3);assert.equal(p.points.length,0);
});
test("очищення даних при повторному підключенні",()=>{
 const p=new m.Plot();p.add(frame(0,42));p.add("{");
 p.clear();
 assert.deepEqual(p.visible(),[]);assert.equal(p.frames,0);assert.equal(p.rejected,0);
 assert.equal(p.angle,null);
});
test("рідкі виміри також визначають завершення оберту",()=>{
 const p=new m.Plot();p.add(frame(0,45));
 for(let i=0;i<3;i++){p.add(frame(120));p.add(frame(240));p.add(frame(0));}
 assert.equal(p.turn,3); assert.equal(p.points.length,0);
});
test("щільний дозволений потік не обрізає слід раніше трьох обертів",()=>{
 const p=new m.Plot();
 const echoes=Array.from({length:50},()=>({time:.0002}));
 // 180 кадрів на оберт, по 50 відліків у кадрі.
 for(let i=0;i<3*180;i++) p.add({scanAngle:(i%180)*2,echoResponses:echoes});
 assert.equal(p.points.length,27000);
 p.add({scanAngle:0,echoResponses:echoes});
 assert.equal(p.turn,3); assert.equal(p.points.length,27000);
});