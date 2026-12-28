let state,index=0,cursor=0,chosen=null,hint=[],busy=false,history=[],events=[];
const hp=s=>Object.values(s.cores).reduce((sum,v)=>sum+v,0);
function paint(message){
 draw(state);
 $('steps').textContent=state.steps;$('score').textContent=state.score;
 $('hp').textContent=hp(state)+' / '+hp(LEVELS[index]);
 $('seed').textContent='种子 '+state.seed+'　重排 '+state.shuffles;
 $('say').className=state.status==='playing'?'':'end';
 const prefix={won:'通关！全部晶核已击碎',lost:'步数用尽，撤销再试',invalid:'无法生成可用棋盘'}[state.status];
 $('say').textContent=[prefix,message].filter(Boolean).join('　·　');
 $('log').textContent=['初始种子 '+LEVELS[index].seed+'　当前 '+state.seed,
 ...events.map((e,i)=>(i+1)+'  '+e.pair.map(pos).join(' ↔ ')+'  清除 '+JSON.stringify(e.waves)+'  得分 +'+e.gain+'  种子 '+e.seed)].join('\n');
 for(let id of ['hint','undo','again','level','reset','demo','help'])$(id).disabled=busy;
 if(!history.length)$('undo').disabled=$('again').disabled=true;
 if(state.status!=='playing')$('hint').disabled=true;
}
function reset(){
 state=start(LEVELS[index]);history=[];events=[];chosen=null;hint=[];cursor=0;
 paint(state.shuffles?'两层均无解，已自动重排':'点选同层两枚宝石，直线相邻或隔一格交换');
}
function frame(wave,phase,ms){
 return new Promise(resolve=>{
  const start=performance.now();
  function run(now){
   let t=Math.min(1,Math.max(0,(now-start)/ms));
   draw(phase==='fall'?wave.after:wave.pre,{phase,wave,t,fall:t});
   if(t<1)requestAnimationFrame(run);else resolve();
  }
  requestAnimationFrame(run);
 });
}
async function perform(pair){
 let result=play(state,...pair);
 if(!result){paint('无法交换，请同层直线换出三连');return}
 const {waves,state:next}=result,prev=state;
 const gain=next.score-prev.score;
 history.push(prev);chosen=null;hint=[];
 let summary=waves.length+' 波 · 消除 '+gain/10+' 格 · +'+gain+' 分';
 if(waves.some(w=>w.links.length))summary='跨层传送 · '+summary;
 if(next.shuffles>prev.shuffles)summary+=' · 已重排';
 paint('正在结算');
 for(const wave of waves){
  $('say').textContent=wave.links.length?'传送共振，冲击另一层':'消除 '+wave.hits.length+' 格';
  await frame(wave,'clear',wave.links.length?450:250);await frame(wave,'fall',240);
 }
 state=next;
 events.push({pair,waves:waves.map(w=>w.hits),gain,seed:state.seed});
 paint(summary);return summary;
}
async function run(seq,replay=false){
 if(busy||!seq.length)return;
 busy=true;let last='';
 try{
  if(replay)reset();
  for(const pair of seq){
   last=await perform(pair);
   if(!last)break;
  }
 }finally{
  busy=false;
  paint(last?(replay?'回放结束 · ':'')+last:'无法交换，请同层直线换出三连');
 }
}
function pick(n){
 if(busy||state.status!=='playing')return;
 hint=[];cursor=n;
 if(chosen===null){chosen=n;paint('已选 '+pos(n)+'，再选一枚宝石');return}
 const a=chosen;chosen=null;
 if(a===n){paint('已取消选择');return}
 run([[a,n]]);
}
boards.forEach((el,l)=>{
 el.onfocus=()=>{if(layer(cursor)!==l)cursor=l*25;if(!busy)draw(state)};
 el.onblur=()=>{if(!busy)draw(state)};
 el.onpointerup=e=>{
  if(e.button!==0||busy)return;
  const r=el.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*5/r.width),y=Math.floor((e.clientY-r.top)*5/r.height);
  if(Math.min(x,y)>=0&&Math.max(x,y)<5)pick(l*25+5*y+x);
 };
 el.onkeydown=e=>{
  if(busy)return;
  if(layer(cursor)!==l)cursor=l*25;
  let x=col(cursor),y=row(cursor);
  if(e.key==='ArrowUp')y--;else if(e.key==='ArrowDown')y++;
  else if(e.key==='ArrowLeft')x--;else if(e.key==='ArrowRight')x++;
  else if(e.key==='Escape'){chosen=null;hint=[];paint('已取消选择');return}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)pick(cursor);return}
  else return;
  e.preventDefault();
  if(x>=0&&x<5&&y>=0&&y<5)cursor=l*25+y*5+x;
  draw(state);
 };
});
$('level').innerHTML=LEVELS.map((l,i)=>'<option value="'+i+'">0'+(i+1)+'　'+l.name+'</option>').join('');
$('level').onchange=()=>{index=+$('level').value;reset()};
$('reset').onclick=reset;
$('undo').onclick=()=>{
 if(busy||!history.length)return;
 state=history.pop();events.pop();chosen=null;hint=[];cursor=0;
 paint('已撤销 · 恢复种子 '+state.seed);
};
$('hint').onclick=()=>{
 const legal=moves(state.board);
 const value=m=>{const r=play(state,...m);return (hp(state)-hp(r.state))*10000+r.state.score};
 hint=legal.sort((a,b)=>value(b)-value(a))[0]||[];chosen=null;
 paint('试试 '+hint.map(pos).join(' ↔ ')+' · 白框标记');
};
$('again').onclick=()=>run(events.map(e=>e.pair),true);
$('demo').onclick=()=>run(REPLAY[index],true);
$('help').onclick=()=>$('rules').showModal();
$('close').onclick=()=>$('rules').close();
window.addEventListener('resize',()=>{cavern();if(!busy)draw(state)});
cavern();reset();
