const $=id=>document.getElementById(id),boards=[$('a'),$('b')];
const inks=['#31ead2','#ffa931','#ff5880','#b378ff','#559aff'];
function polygon(g,v,c){
 g.beginPath();v.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.fillStyle=c;g.fill();
}
function box(g,x,y,w,h,r,c,edge,stroke=1){
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill();
 if(edge){g.strokeStyle=edge;g.lineWidth=stroke;g.stroke()}
}
function cavern(){
 const el=$('cave'),w=el.width=innerWidth,h=el.height=innerHeight,g=el.getContext('2d');
 let k=7523;const rand=()=> (k=k*16807%2147483647)/2147483647;
 const fog=g.createRadialGradient(w/2,h*.45,10,w/2,h*.45,w*.8);
 fog.addColorStop(0,'#253756');fog.addColorStop(.55,'#121d39');fog.addColorStop(1,'#080b1c');
 g.fillStyle=fog;g.fillRect(0,0,w,h);
 for(let side=0;side<2;side++){
  g.save();if(side){g.translate(w,0);g.scale(-1,1)}
  for(let i=0;i<16;i++){
   let y=rand()*h,x=rand()*w*.17;
   polygon(g,[[0,y-h*.4],[x,y-h*.13],[x*.8,y+h*.08],[0,y+h*.27]],['#10182d','#0b1227','#111a33'][i%3]);
   polygon(g,[[0,y-h*.4],[x,y-h*.13],[x*.8,y+h*.08]],'#232d49aa');
  }
  for(let j=0;j<10;j++){
   g.save();g.translate(rand()*w*.13,h+20);g.rotate(rand()*.77-.22);
   let r=14+rand()*40,l=h*(.08+rand()*.34);
   polygon(g,[[-r,0],[-r,-l],[0,-l-r*2],[r,-l],[r,0]],side?'#403561':'#1e4758');
   polygon(g,[[0,0],[-r,0],[-r,-l],[0,-l+r]],side?'#17172f':'#0b2338');
   polygon(g,[[0,-l+r],[-r,-l],[0,-l-r*2]],side?'#65589a':'#347080');g.restore();
  }
  g.restore();
 }
 for(let i=0;i<w/3;i++){
  g.fillStyle=i%2?'#acc8ff68':'#ffd48872';g.fillRect(rand()*w,rand()*h,rand()*2+1,1.5);
 }
}
const faces=[
 [[0,-34],[27,0],[0,34],[-27,0]],
 [[-20,-26],[20,-26],[28,-16],[28,17],[19,26],[-19,26],[-28,17],[-28,-16]],
 [[0,-33],[30,16],[22,26],[-22,26],[-30,16]],
 [[0,-32],[27,-16],[27,16],[0,32],[-27,16],[-27,-16]],
 Array.from({length:12},(_,i)=>[Math.sin(i*Math.PI/6)*28,-Math.cos(i*Math.PI/6)*28])
];
const gems=faces.map((v,i)=>{
 const el=document.createElement('canvas');el.width=el.height=192;
 const g=el.getContext('2d');g.scale(2,2);g.translate(48,48);
 const hue=[170,36,346,265,215][i];
 g.shadowColor=inks[i]+'88';g.shadowBlur=20;polygon(g,v,inks[i]);g.shadowBlur=0;
 const mid=v.map(([x,y])=>[x*.59-2,y*.53-3]);
 v.forEach(([x,y],a)=>{
  let b=(a+1)%v.length;
  const lum=54-y*.79-x*.39;
  polygon(g,[v[a],v[b],mid[b]],'hsl('+hue+' 91% '+lum+'%)');
  polygon(g,[mid[a],mid[b],v[a]],'hsl('+(hue+8)+' 96% '+(lum-10)+'%)');
 });
 let f=g.createLinearGradient(-12,-20,9,20);
 f.addColorStop(0,'hsl('+hue+' 100% 86%)');f.addColorStop(.47,inks[i]);f.addColorStop(1,'hsl('+(hue+9)+' 95% 43%)');
 polygon(g,mid,f);g.strokeStyle='#ffffff88';g.lineWidth=.8;g.stroke();
 polygon(g,[[-12,-10],[-9,-17],[-8,-11],[-2,-9],[-8,-8],[-10,-3],[-11,-8],[-16,-9]],'#ffffffef');
 return el;
});
function label(g,x,y,t,c,width){
 box(g,x-width/2,y-10,width,20,6,'#0b152b',c,1.6);
 g.textAlign='center';g.textBaseline='middle';g.font='bold 15px Arial';g.fillStyle=c;g.fillText(t,x,y+1);
}
function draw(s,anim=null){
 boards.forEach((el,l)=>{
  const g=el.getContext('2d');if(el.width!==1000)el.width=el.height=1000;
  g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,500,500);
  const color=l?'#473865':'#224452';
  for(let i=0;i<25;i++){
   const n=i+l*25,x=col(n)*100,y=row(n)*100;
   const focused=cursor===n&&document.activeElement===el&&el.matches(':focus-visible');
   const border=chosen===n?'#ffdf7e':hint.includes(n)?'#f6fbff':focused?'#ade3fd':color;
   box(g,x+3,y+3,94,94,14,chosen===n?'#514438':i%2?'#101a32':'#0a1227',border,border===color?1.5:4);
   if(s.cores[n])box(g,x+8,y+8,84,84,12,'#ffa83219','#ffce64',3);
  }
  const wave=anim?.wave,fall=anim?.fall||0;
  for(let i=0;i<25;i++){
   const n=l*25+i,x=col(n)*100+50,y=row(n)*100+50;
   let yy=y,r=94;
   if(anim?.phase==='fall'){
    const from=wave.falls.find(item=>item[1]===n)[0];
    yy=y+(from-n)*20*(1-fall)**2;
   }else if(wave?.hits.includes(n)){
    r*=1-anim.t*.9;
    box(g,x-43,y-43,86,86,14,'#fff2ad55','#ffedb9',2);
    for(let j=0;j<9;j++){
     const a=j*6.28/9;g.fillStyle=inks[s.board[n]];
     g.fillRect(x+Math.sin(a)*38*anim.t,y+Math.cos(a)*38*anim.t,5,5);
    }
   }
   g.drawImage(gems[s.board[n]],x-r/2,yy-r/2,r,r);
  }
  for(let i=0;i<25;i++){
   let n=l*25+i,x=col(n)*100,y=row(n)*100;
   if(s.cores[n])label(g,x+78,y+16,'×'+s.cores[n],'#ffdc88',36);
   s.gates.forEach(([a,b],j)=>{
    if(n===a||n===b)label(g,x+50,y+86,(n===a?'IN ':'OUT ')+(j+1),j?'#ffb4ec':'#75fbef',n===a?52:62);
   });
  }
 });
 const fx=$('fx'),rect=fx.getBoundingClientRect();
 if(fx.width!==Math.round(rect.width*2)||fx.height!==Math.round(rect.height*2)){fx.width=Math.round(rect.width*2);fx.height=Math.round(rect.height*2)}
 const g=fx.getContext('2d');g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,fx.width,fx.height);
 if(anim?.phase==='clear')for(let [a,b] of anim.wave.links){
  const point=n=>{const r=boards[layer(n)].getBoundingClientRect();return [r.left-rect.left+(col(n)+.5)*r.width/5,r.top-rect.top+(row(n)+.5)*r.height/5]};
  let [x,y]=point(a),[u,v]=point(b),t=anim.t;
  g.save();g.shadowColor='#75fbef';g.shadowBlur=14;g.strokeStyle='#fff';g.lineWidth=3;
  g.beginPath();g.moveTo(x,y);g.lineTo(x+(u-x)*t,y+(v-y)*t);g.stroke();g.restore();
 }
}
