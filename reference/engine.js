// Flat indices 0..24 and 25..49. The engine has no UI or replay dependencies.
const layer=n=>Math.floor(n/25),col=n=>n%5,row=n=>Math.floor(n%25/5);
const pos=n=>'AB'[layer(n)]+(row(n)+1)+'·'+(col(n)+1);
function lines(board){
 const hits=new Set();
 for(let n=0;n<50;n++){
  for(const d of [1,5]){
   if((d===1?col(n):row(n))>2)continue;
   if(board[n]===board[n+d]&&board[n]===board[n+2*d])
    for(let i=0;i<3;i++)hits.add(n+i*d);
  }
 }
 return [...hits].sort((a,b)=>a-b);
}
function swap(board,a,b){
 if(![a,b].every(n=>Number.isInteger(n)&&n>=0&&n<50)||layer(a)!==layer(b)||board[a]===board[b])return null;
 let dx=Math.abs(col(a)-col(b)),dy=Math.abs(row(a)-row(b));
 if(dx*dy||dx+dy>2)return null;
 const next=board.slice();[next[a],next[b]]=[next[b],next[a]];
 return lines(next).length?next:null;
}
function moves(board){
 const list=[];
 for(let a=0;a<50;a++)for(const d of [1,2,5,10])if(swap(board,a,a+d))list.push([a,a+d]);
 return list;
}
function random(s,n){
 s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;
 return Math.floor(n*s.seed/4294967296);
}
function normalize(s){
 if(!Object.values(s.cores).some(x=>x>0)){s.status='won';return}
 if(!s.steps){s.status='lost';return}
 if(moves(s.board).length)return;
 for(let k=0;k<4096;k++){
  const b=s.board.slice();
  for(let off of [0,25])for(let i=24;i>0;i--){
   const j=off+random(s,i+1);[b[off+i],b[j]]=[b[j],b[off+i]];
  }
  if(!lines(b).length&&moves(b).length){s.board=b;s.shuffles++;return}
 }
 s.status='invalid';
}
function start(level){
 const s=structuredClone(level);
 Object.assign(s,{score:0,shuffles:0,status:'playing'});
 normalize(s);return s;
}
function gravity(s,set){
 const falls=[];
 for(const off of [0,25])for(let x=0;x<5;x++){
  let dst=off+x+20;
  for(let src=dst;src>=off;src-=5)if(!set.has(src)){
   s.board[dst]=s.board[src];falls.push([src,dst]);dst-=5;
  }
  for(let i=1;dst>=off;dst-=5,i++){
   s.board[dst]=random(s,5);falls.push([off+x-i*5,dst]);
  }
 }
 return falls;
}
function play(before,a,b){
 if(before.status!=='playing')return null;
 const board=swap(before.board,a,b);if(!board)return null;
 const s=structuredClone(before);s.steps--;s.board=board;
 const waves=[];
 for(let direct=lines(s.board);direct.length;direct=lines(s.board)){
  if(waves.length>=128)throw Error('超过连锁安全上限');
  const hits=new Set(direct),links=[];
  for(const n of hits)for(const [from,to] of s.gates)if(n===from){hits.add(to);links.push([from,to])}
  const pre=structuredClone(s);
  for(let n of hits)if(s.cores[n]>0)s.cores[n]--;
  s.score+=10*hits.size;
  const falls=gravity(s,hits);
  waves.push({pre,direct,links,hits:[...hits],falls,after:structuredClone(s)});
 }
 normalize(s);
 return {state:s,waves};
}
