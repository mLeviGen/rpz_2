"use strict";
const ns="http://www.w3.org/2000/svg";
const model=new Polar.Plot(), $=id=>document.getElementById(id);
const svg=(tag,a,txt)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(a))e.setAttribute(k,v);if(txt)e.textContent=txt;return e};
const grid=$("grid"), dots=$("dots"), beam=$("beam"), chart=$("chart");
const center=300, radius=241;
for(const km of [30,60,90,120,150]){
  let r=km/150*radius;
  grid.append(svg("circle",{cx:center,cy:center,r,fill:"none",stroke:"#25463d","stroke-width":1}));
  grid.append(svg("text",{x:center+7,y:center-r+15,fill:"#9dc6b5","font-size":11},km+" км"));
}
for(let a=0;a<360;a+=30){
  const p=Polar.point(a,150), label=Polar.point(a,165);
  grid.append(svg("line",{x1:300,y1:300,x2:p.x,y2:p.y,stroke:"#25463d","stroke-width":1}));
  grid.append(svg("text",{x:label.x,y:label.y+4,fill:a%90===0?"#f0f9f4":"#9dc6b5","text-anchor":"middle","font-size":a%90===0?13:11},a+"°"));
}
grid.append(svg("circle",{cx:300,cy:300,r:3,fill:"#b8d5c7"}));
let connection, seq=0, pending=false;
function draw(){
  pending=false;
  $("frames").textContent=String(model.frames);
  $("rejected").textContent=String(model.rejected);
  $("azimuth").textContent=model.angle===null?"—":model.angle.toFixed(1)+"°";
  $("count").textContent=String(model.points.length);
  const a=model.angle===null?null:Polar.point(model.angle,150);
  beam.replaceChildren(...(a?[svg("line",{x1:300,y1:300,x2:a.x,y2:a.y,stroke:"#70cdad","stroke-opacity":.48,"stroke-width":2})]:[]));
  dots.replaceChildren(...model.visible().map(p=>{
    const pos=Polar.point(p.angle,p.km);
    const c=svg("circle",{cx:pos.x,cy:pos.y,r:4.7,fill:"#8ff5bc",opacity:p.opacity});
    c.append(svg("title",{},p.angle.toFixed(1)+"° · "+p.km.toFixed(1)+" км"));return c;
  }));
}
function queue(){if(!pending){pending=true;requestAnimationFrame(draw);}}
function status(label){$("status").textContent=label;}
function stop(){
  seq++;
  if(connection){connection.close();connection=undefined;}
}
function begin(label){stop();model.clear();queue();status(label);return seq;}
function connect(){
  let endpoint;
  try{
    endpoint=new URL($("address").value.trim());
    if(endpoint.protocol!=="ws:" || !["localhost","127.0.0.1","[::1]"].includes(endpoint.hostname)
        || endpoint.username || endpoint.password)throw Error();
  } catch {status("Вкажіть локальну адресу ws://localhost:21700");return;}
  const token=begin("З’єднання з локальним WebSocket…");
  try{
    connection=new WebSocket(endpoint);
    connection.onopen=()=>{if(token===seq)status("Емулятор підключено");};
    connection.onmessage=(event)=>{
      if(token===seq){model.add(event.data);queue();}
    };
    connection.onerror=()=>{if(token===seq)status("WebSocket недоступний. Запустіть емулятор і натисніть «Підключити».");};
    connection.onclose=(event)=>{
      if(token===seq){connection=undefined;status(event.wasClean?"З’єднання завершено.":"WebSocket недоступний. Запустіть емулятор і натисніть «Підключити».");}
    };
  } catch {status("Не вдалося створити WebSocket.");}
}
$("connect").addEventListener("click",connect);
$("stop").addEventListener("click",()=>{stop();status("Показ призупинено.");queue();});
$("address").addEventListener("keydown",event=>{if(event.key==="Enter")connect();});
draw();
connect();