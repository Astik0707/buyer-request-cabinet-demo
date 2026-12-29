import http from 'node:http';
import {readFile} from 'node:fs/promises';
const args=process.argv.slice(2);
const arg=(name, fallback)=>{const index=args.indexOf(name);return index<0?fallback:args[index+1];};
const host=arg('--host','127.0.0.1'),port=Number(arg('--port','3000'));
const files=new Map([['/','index.html'],['/index.html','index.html'],['/styles.css','styles.css'],['/app.js','app.js'],['/model.js','model.js'],['/order.json','order.json'],['/invoice-demo.pdf','invoice-demo.pdf']]);
const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'application/javascript; charset=utf-8',json:'application/json; charset=utf-8',pdf:'application/pdf'};
http.createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  const name=files.get(path);
  if(!name){res.writeHead(404);res.end('Not found');return;}
  try{const bytes=await readFile(new URL(name,import.meta.url));res.writeHead(200,{'Content-Type':mime[name.split('.').pop()],'Cache-Control':'no-store'});res.end(bytes);}
  catch{res.writeHead(500);res.end('Preview error');}
}).listen(port,host,()=>console.log(`Preview: http://${host}:${port}/`));
