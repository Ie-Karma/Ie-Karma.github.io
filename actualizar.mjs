import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import {fileURLToPath} from "node:url";
import {setTimeout as delay} from "node:timers/promises";
const root = path.dirname(fileURLToPath(import.meta.url));
const file = name => path.join(root, name);
const cache = "assets/portadas";
await fs.mkdir(file(cache), {recursive:true});

function normalizar(link) {
  const url = new URL(link);
  const match = url.pathname.match(/^\/(?:[\w.]+\/)?(p|reel)\/([\w-]+)\/?$/);
  if (!["instagram.com","www.instagram.com"].includes(url.hostname) || url.protocol !== "https:" || !match)
    throw Error("Enlace de publicación no válido: " + link);
  return {code:match[2], url:"https://www.instagram.com/"+match[1]+"/"+match[2]+"/"};
}
async function request(url) {
  for (let attempt=0;attempt<3;attempt++) {
    try {
      const response=await fetch(url,{headers:{"User-Agent":"Mozilla/5.0","Accept":"*/*"},signal:AbortSignal.timeout(18000)});
      if (!response.ok) throw Error("HTTP "+response.status);
      return response;
    } catch (error) {
      if(attempt===2) throw error;
      await delay(800*(attempt+1));
    }
  }
}
async function cover(post) {
  const base = cache+"/"+post.code;
  for (const ext of ["webp","jpg","png"]) {
    const name=base+"."+ext;
    try { if ((await fs.stat(file(name))).size>0) return name; }
    catch (e) { if(e.code!=="ENOENT") throw e; }
  }
  const html=await (await request(post.url+"embed/")).text();
  const tag=(html.match(/<img\b[^>]*>/gi)||[]).find(tag=>/class=["'][^"']*\bEmbeddedMediaImage\b/.test(tag));
  let src=tag?.match(/\bsrc=["']([^"']+)["']/i)?.[1]?.replaceAll("&amp;","&");
  if (!src) {
    const encoded=html.match(/"contextJSON"\s*:\s*("(?:\\.|[^"\\])*")/);
    if(encoded) src=JSON.parse(JSON.parse(encoded[1])).gql_data?.shortcode_media?.display_url;
  }
  if (!src) throw Error("Instagram no ha devuelto una portada pública.");
  const url=new URL(src);
  if(url.protocol!=="https:" || !/\.(cdninstagram\.com|fbcdn\.net)$/.test(url.hostname)) throw Error("Origen de imagen inesperado.");
  const bytes=Buffer.from(await (await request(url)).arrayBuffer());
  const ext=bytes.subarray(0,3).equals(Buffer.from([255,216,255]))?"jpg":
    bytes.toString("ascii",8,12)==="WEBP"?"webp":bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?"png":null;
  if (!ext) throw Error("La respuesta no contiene una imagen compatible.");
  const name=base+"."+ext;
  await fs.writeFile(file(name+".tmp"),bytes);
  await fs.rename(file(name+".tmp"),file(name));
  return name;
}
async function actualizar() {
  const context={window:{}};
  vm.runInNewContext(await fs.readFile(file("config.js"),"utf8"),context,{timeout:1000});
  const entries={};
  for (const link of context.window.BROTA.publicaciones) {
    const post=normalizar(link);
    if (!entries[post.url]) {
      try { entries[post.url]=await cover(post); }
      catch(e) {throw Error(post.url+" — "+e.message);}
    }
  }
  const data="window.PORTADAS = "+JSON.stringify(entries,null,2)+";\n";
  await fs.writeFile(file("portadas.js.tmp"),data);
  await fs.rename(file("portadas.js.tmp"),file("portadas.js"));
  console.log(Object.keys(entries).length+" portadas listas.");
}
if(process.argv.includes("--vigilar")) {
  let anterior;
  while(true) {
    try {
      const marca=(await fs.stat(file("config.js"))).mtimeMs;
      if(marca!==anterior) {await actualizar(); anterior=marca;console.log("Puedes recargar la web.");}
      await delay(1000);
    } catch(e) {console.error(e.message);await delay(15000);}
  }
} else {await actualizar();}

