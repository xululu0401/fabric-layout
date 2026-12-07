(function(root){'use strict';
const SAMPLE={width:150,length:200,patterns:[{name:'袋身',width:45,height:55,quantity:4,rotate:true},{name:'口袋',width:25,height:30,quantity:4,rotate:true},{name:'提手',width:10,height:60,quantity:4,rotate:false}]};
function validate(raw){
 if(!raw||typeof raw!=='object')throw Error('请输入布料与纸样');
 const size=(v,label)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<=0||v>100000||Math.abs(v*100-Math.round(v*100))>1e-6)throw Error(label+'须为 0.01–100000 cm，最多两位小数');return Math.round(v*100)};
 const width=size(raw.width,'门幅'),length=size(raw.length,'布长');
 if(!Array.isArray(raw.patterns)||raw.patterns.length<1||raw.patterns.length>50)throw Error('请提供 1–50 种纸样');
 let count=0;const patterns=raw.patterns.map((p,i)=>{if(!p||typeof p.name!=='string'||!p.name.trim()||p.name.length>60)throw Error('纸样名称须为 1–60 字');if(!Number.isInteger(p.quantity)||p.quantity<1||p.quantity>200)throw Error('每种数量须为 1–200 的整数');if(typeof p.rotate!=='boolean')throw Error('允许旋转须为布尔值');count+=p.quantity;return {name:p.name.trim(),width:size(p.width,'纸样宽'),height:size(p.height,'纸样高'),quantity:p.quantity,rotate:p.rotate,type:i}});
 if(count>200)throw Error('每次最多排 200 片');return {width,length,patterns,count};
}
function attempt(input,mode){
 const items=input.patterns.flatMap(p=>Array.from({length:p.quantity},(_,i)=>({...p,id:`${p.type+1}-${i+1}`})));
 items.sort((a,b)=> mode===0 ? b.width*b.height-a.width*a.height : mode===1 ? Math.max(b.width,b.height)-Math.max(a.width,a.height) : b.height-a.height);
 let free=[{x:0,y:0,w:input.width,h:input.length}],placed=[],unplaced=[];
 for(const item of items){let best=null;
  for(const f of free)for(const rotated of item.rotate&&item.width!==item.height?[false,true]:[false]){const w=rotated?item.height:item.width,h=rotated?item.width:item.height;if(w>f.w||h>f.h)continue;const score=[Math.min(f.w-w,f.h-h),Math.max(f.w-w,f.h-h),f.y,f.x];if(!best||score.some((n,i)=>n<best.score[i]&&score.slice(0,i).every((v,j)=>v===best.score[j])))best={x:f.x,y:f.y,w,h,rotated,score};}
  if(!best){unplaced.push(item);continue}const p={...item,...best};delete p.score;placed.push(p);
  const next=[];for(const f of free){if(p.x>=f.x+f.w||p.x+p.w<=f.x||p.y>=f.y+f.h||p.y+p.h<=f.y){next.push(f);continue}
   if(p.x>f.x)next.push({...f,w:p.x-f.x});if(p.x+p.w<f.x+f.w)next.push({...f,x:p.x+p.w,w:f.x+f.w-p.x-p.w});if(p.y>f.y)next.push({...f,h:p.y-f.y});if(p.y+p.h<f.y+f.h)next.push({...f,y:p.y+p.h,h:f.y+f.h-p.y-p.h});
  }
  free=next.filter((f,i)=>!next.some((g,j)=>j!==i&&g.x<=f.x&&g.y<=f.y&&g.x+g.w>=f.x+f.w&&g.y+g.h>=f.y+f.h&&(g.x!==f.x||g.y!==f.y||g.w!==f.w||g.h!==f.h||j<i)));
 }
 return {placed,unplaced};
}
function solve(raw){const input=validate(raw);const trials=[0,1,2].map(m=>attempt(input,m));trials.sort((a,b)=>b.placed.length-a.placed.length||b.placed.reduce((s,p)=>s+p.w*p.h,0)-a.placed.reduce((s,p)=>s+p.w*p.h,0)||Math.max(0,...a.placed.map(p=>p.y+p.h))-Math.max(0,...b.placed.map(p=>p.y+p.h)));const winner=trials[0];
 const placedArea=winner.placed.reduce((s,p)=>s+p.w*p.h,0)/10000,totalArea=input.width*input.length/10000,demandArea=input.patterns.reduce((s,p)=>s+p.width*p.height*p.quantity,0)/10000;
 const oversize=input.patterns.some(p=>!(p.width<=input.width&&p.height<=input.length)&&!(p.rotate&&p.height<=input.width&&p.width<=input.length));
 const status=winner.unplaced.length?(oversize||demandArea>totalArea?'impossible':'not_found'):'complete';
 return {status,message:status==='complete'?'全部纸样已排入（启发式，不保证最优）':status==='impossible'?'无解：存在单片超限或需求总面积超过布料面积':'当前启发式未找到完整方案，不代表数学上无解',width:raw.width,length:raw.length,placed:winner.placed.map(p=>({id:p.id,name:p.name,type:p.type,x:p.x/100,y:p.y/100,width:p.w/100,height:p.h/100,rotated:p.rotated})),unplaced:winner.unplaced.map(p=>({id:p.id,name:p.name,width:p.width/100,height:p.height/100})),totalCount:input.count,placedArea,demandArea,totalArea,remainingArea:totalArea-placedArea,utilization:placedArea/totalArea,usedLength:Math.max(0,...winner.placed.map(p=>p.y+p.h))/100};
}
const safe=v=>{let s=String(v);if(/^[\s]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
function csv(r){return '\ufeff'+[['编号','纸样','状态','x(cm)','y(cm)','宽(cm)','高(cm)','旋转90°'],...r.placed.map(p=>[p.id,p.name,'已排入',p.x,p.y,p.width,p.height,p.rotated?'是':'否']),...r.unplaced.map(p=>[p.id,p.name,'未排入','','',p.width,p.height,''])].map(row=>row.map(safe).join(',')).join('\r\n');}
function markdown(r){return '# 布要浪费 · 排料记录\n\n'+r.message+'\n\n'+`布料：${r.width} × ${r.length} cm；排入 ${r.placed.length}/${r.totalCount} 片；利用率 ${(r.utilization*100).toFixed(2)}%；余料面积 ${r.remainingArea.toFixed(2)} cm²。\n\n坐标原点为左上角，x 横跨门幅，y 沿布长。余料为总面积差，并非连续可用矩形。未计缝份、刀缝、疵点与纹向。\n\n|编号|纸样|状态|x|y|宽|高|旋转90°|\n|---|---|---|---|---|---|---|---|\n`+[...r.placed.map(p=>[p.id,p.name,'已排入',p.x,p.y,p.width,p.height,p.rotated?'是':'否']),...r.unplaced.map(p=>[p.id,p.name,'未排入','—','—',p.width,p.height,'—'])].map(row=>'|'+row.map(v=>String(v).replace(/\|/g,'\\|').replace(/[\r\n]/g,' ')).join('|')+'|').join('\n');}
const api={SAMPLE,validate,solve,csv,markdown};if(typeof module==='object'&&module.exports)module.exports=api;root.AppCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);
