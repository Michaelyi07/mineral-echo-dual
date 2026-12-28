import http from 'node:http';
import {readFile} from 'node:fs/promises';
const types={js:'text/javascript',css:'text/css',html:'text/html',json:'application/json'};
const allowed=new Set(["inputs/levels.js","inputs/replay.js","reference/index.html","reference/cave.css","reference/engine.js","reference/paint.js","reference/game.js"]);
const server=http.createServer(async(req,res)=>{
 if(req.url==='/'){res.writeHead(302,{Location:'/reference/index.html'});return res.end()}
 const name=req.url.slice(1);
 if(!allowed.has(name)){res.writeHead(404);return res.end()}
 try{
  const data=await readFile(new URL('../'+name,import.meta.url));
  res.writeHead(200,{'Content-Type':types[name.split('.').pop()]+'; charset=utf-8','Cache-Control':'no-store'});
  res.end(data)
 }catch{res.writeHead(404);res.end()}
});
server.requestTimeout=5000;server.headersTimeout=5000;
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/reference/index.html'));
