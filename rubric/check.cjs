const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const load=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const {play,start,LEVELS,REPLAY}=vm.runInNewContext(['inputs/levels.js','inputs/replay.js','reference/engine.js'].map(load).join('\n')+'\n;({play,start,LEVELS,REPLAY})',{structuredClone});
function test(id,value,expected){
 const ok=JSON.stringify(value)===JSON.stringify(expected);
 console.log(JSON.stringify({id,value,expected,ok}));
 if(!ok)process.exitCode=1;
}
// Independent run detector: compare maximal spans in 20 complete rows/columns.
function matches(b){
 const hit=new Set();
 for(let z of [0,25])for(let k=0;k<5;k++)for(let vertical of [true,false]){
  let strip=Array.from({length:5},(_,j)=>z+(vertical?5*j+k:5*k+j));
  for(let first=0,last;first<5;first=last){
   last=first+1;
   while(last<5&&b[strip[first]]===b[strip[last]])last++;
   if(last-first>=3)strip.slice(first,last).forEach(n=>hit.add(n));
  }
 }
 return hit;
}
function options(b){
 let pairs=[];
 for(let i=0;i<50;i++)for(let j=i+1;j<50;j++){
  if(b[i]===b[j]||Math.floor(i/25)!==Math.floor(j/25))continue;
  if(!(i%5===j%5&&j-i<=10||Math.floor(i/5)===Math.floor(j/5)&&j-i<=2))continue;
  let u=b.slice();[u[i],u[j]]=[u[j],u[i]];
  if(matches(u).size)pairs.push([i,j]);
 }
 return pairs;
}
function draw(s,size){
 s.seed=Number((1664525n*BigInt(s.seed)+1013904223n)%4294967296n);
 return Number(BigInt(size)*BigInt(s.seed)/4294967296n);
}
function oracle(s,[a,b]){
 const u=structuredClone(s);u.steps--;
 [u.board[a],u.board[b]]=[u.board[b],u.board[a]];
 let waves=[];
 while(true){
  const cells=matches(u.board);if(!cells.size)break;
  for(let j=0;j<u.gates.length;j++)for(let [i,o] of u.gates)if(cells.has(i))cells.add(o);
  for(let n of cells){if(u.cores[n])u.cores[n]--;u.score+=10}
  waves.push([...cells].sort((x,y)=>x-y));
  for(let z of [0,25])for(let x=0;x<5;x++){
   const column=[0,5,10,15,20].map(i=>i+z+x);
   const values=column.filter(i=>!cells.has(i)).map(i=>u.board[i]);
   while(values.length<5)values.unshift(draw(u,5));
   column.forEach((n,i)=>u.board[n]=values[i]);
  }
  if(waves.length>128)throw Error('cascade limit');
 }
 return [u,waves];
}
let origin=start(LEVELS[0]),one=play(origin,2,12),two=play(one.state,17,22);
test('Q1',[one.waves.map(w=>w.hits),one.state.score,one.state.steps,one.state.seed],[[[7,11,12,13,17]],process.argv.includes('--wrong')?60:50,3,1763940580]);
test('Q2',[origin.score,origin.steps,origin.seed,origin.board.join('')],[0,4,86357,'03012140341030302042334104204343043224023342043142']);
test('Q3',[two.waves[0].hits,two.state.score,two.state.cores[43],two.state.status],[[20,21,22,43],90,0,'won']);
let reverse=play(start(LEVELS[1]),25,26),chain=play(reverse.state,0,2);
test('Q4',[reverse.state.cores[12],reverse.state.score,chain.waves.map(w=>w.hits),chain.state.score],[1,40,[[0,2,5,7,10,12],[5,6,7]],130]);
let dead=LEVELS[2],fresh=start(dead);
test('Q5',[options(dead.board).length,fresh.shuffles,fresh.seed,fresh.steps,fresh.score,options(fresh.board).length>0,matches(fresh.board).size],[0,1,2487020391,2,0,true,0]);
const counts=b=>[b.slice(0,25).sort().join(''),b.slice(25).sort().join('')];
test('Q6',[counts(fresh.board),fresh.cores,fresh.board.join('')],[counts(dead.board),dead.cores,'10201013004242431232434134330144042323014001232121']);
let runs=[],wrong=[],attempts=0;
for(let [i,level] of LEVELS.entries()){
 let s=start(level);
 for(let pair of REPLAY[i]){
  let legal=options(s.board),set=new Set(legal.map(m=>m.join(',')));
  for(let a=0;a<50;a++)for(let b=a;b<50;b++){
   let v=play(s,a,b);attempts++;
   if(Boolean(v)!==set.has(a+','+b)){wrong.push([i,a,b,'legal']);continue}
   if(!v)continue;
   let [u,w]=oracle(s,[a,b]);
   const digest=g=>[g.board,g.seed,g.cores,g.steps,g.score];
   if(JSON.stringify([digest(v.state),v.waves.map(t=>t.hits.slice().sort((x,y)=>x-y))])!==JSON.stringify([digest(u),w]))wrong.push([i,a,b,'resolution']);
  }
  s=play(s,...pair).state;
 }
 runs.push([s.status,s.score,s.steps,s.seed]);
}
test('Q7',runs,[['won',90,2,2665261144],['won',130,1,870357436],['won',40,1,2090047883],['won',280,0,482622373]]);
test('Q8',[attempts,wrong],[11475,[]]);
let loser=[[1,11],[3,13],[0,1],[0,2]].reduce((s,p)=>play(s,...p).state,origin);
test('Q9',[loser.steps,loser.status,play(loser,2,12)],[0,'lost',null]);
