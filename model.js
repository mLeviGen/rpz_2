/* Модель навчального полярного графіка. Не керує джерелом даних. */
(function(root,factory){const api=factory();if(typeof module==="object")module.exports=api;else root.Polar=api;})(globalThis,()=>{
  "use strict";
  const C=299792.458, MAX_KM=150, TRAIL_TURNS=3, ECHO_LIMIT=50, LIMIT=50*360*TRAIL_TURNS+50;
  function toKm(time) {
    return typeof time==="number"&&Number.isFinite(time)&&time>=0? C*time/2 : null;
  }
  function parseFrame(data) {
    let v; try { v=typeof data==="string"?JSON.parse(data):data; } catch{return null}
    if (!v || typeof v.scanAngle!=="number" || !Number.isFinite(v.scanAngle)
        || v.scanAngle<0 || v.scanAngle>=360 || !Array.isArray(v.echoResponses)) return null;
    return {angle:v.scanAngle, distances:v.echoResponses.slice(0,ECHO_LIMIT).flatMap(e=>{
      const km=e?toKm(e.time):null;
      return km!==null&&km<=MAX_KM?[km]:[];
    })};
  }
  function point(angle,km,center=300,radius=241){
    const phi=angle*Math.PI/180, r=km/MAX_KM*radius;
    return {x:center+Math.sin(phi)*r,y:center-Math.cos(phi)*r};
  }
  class Plot {
    constructor(){this.clear();}
    clear(){this.turn=0;this.angle=null;this.points=[];this.frames=0;this.rejected=0;}
    add(data){
      const f=parseFrame(data); if (!f){this.rejected++;return false;}
      // WebSocket зберігає порядок сканів; кожне зменшення кута означає новий оберт.
      if(this.angle!==null&&f.angle<this.angle) this.turn++;
      this.angle=f.angle; this.frames++;
      const position=this.turn+f.angle/360;
      this.points=this.points.filter(p=>position-p.position<TRAIL_TURNS);
      this.points.push(...f.distances.map(km=>({angle:f.angle,km,position})));
      if(this.points.length>LIMIT)this.points.splice(0,this.points.length-LIMIT);
      return true;
    }
    visible(){
      const position=this.turn+(this.angle??0)/360;
      return this.points.map(p=>({...p,opacity:Math.max(.15,1-Math.max(0,position-p.position)/TRAIL_TURNS)}));
    }
  }
  return {C,MAX_KM,TRAIL_TURNS,toKm,parseFrame,point,Plot};
});