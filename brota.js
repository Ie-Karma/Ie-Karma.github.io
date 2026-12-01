"use strict";
const cfg = window.BROTA;
const byId = id => document.getElementById(id);
const rail = byId("rail");
const posts = [...new Set((cfg.publicaciones || []).map(link => {
  try {
    const url = new URL(link);
    const match = url.pathname.match(/^\/(?:[\w.]+\/)?(p|reel)\/([\w-]+)\/?$/);
    if (url.protocol === "https:" && ["instagram.com","www.instagram.com"].includes(url.hostname) && match)
      return "https://www.instagram.com/"+match[1]+"/"+match[2]+"/";
  } catch { /* Omite entradas incompletas mientras se edita el archivo. */ }
}).filter(Boolean))];
const fotos = posts.filter(post => window.PORTADAS?.[post]).map(post => ({post, archivo:window.PORTADAS[post]}));
let active = fotos.length ? 0 : -1;
const count = fotos.length;
const repeat = count > 1 ? 7 : 1;
const middleCopy = Math.floor(repeat / 2);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let selected = middleCopy * count;
let target = null;
let step = 0;
let origin = 0;
let frame = 0;
const slides = Array.from({length: count * repeat}, (_, index) => {
  const foto = fotos[index % count];
  const button = document.createElement("button");
  button.className = "slide";
  button.tabIndex = -1;

  button.setAttribute("aria-hidden", "true");
  const img = new Image();
  img.src = foto.archivo;
  img.alt = "";
  img.draggable = false;
  button.append(img);
  button.onclick = () => { if (!suppressClick) go(index); };
  rail.append(button);
  return button;
});
function scrollToIndex(index, instant) {
  rail.scrollTo({left:origin + index * step, behavior:instant || reduced.matches ? "instant" : "smooth"});
}
function go(index) {
  if (count < 2) return;
  target = index;
  scrollToIndex(index, false);
}
function advance(direction) { go((target ?? selected) + direction); }
function draw() {
  frame = 0;
  let position = (rail.scrollLeft - origin) / step;
  if (count > 1 && (position < count || position > slides.length - count - 1)) {
    const shift = (middleCopy - Math.floor(position / count)) * count;
    position += shift;
    if (target !== null) target += shift;
    rail.scrollLeft = origin + position * step;
  }
  selected = Math.max(0, Math.min(slides.length-1, Math.round(position)));
  if (selected === target && Math.abs(position - target) < .02) target = null;
  const index = selected % count;
  if (active !== index || !byId("counter").textContent) {
    active = index;
    byId("counter").textContent = String(index+1).padStart(2,"0") + " / " + String(count).padStart(2,"0");

    rail.setAttribute("aria-label", "Archivo fotográfico. Publicación " + (index+1) + " de " + count + ". Usa las flechas para navegar.");
  }
  const visible = Math.ceil(rail.clientWidth / step / 2) + 1;
  for (let i=Math.max(0,selected-visible); i<=Math.min(slides.length-1,selected+visible); i++) {
    const offset = Math.max(-1,Math.min(1,i-position));
    slides[i].style.setProperty("--lift",String(Math.abs(offset)));
    slides[i].style.setProperty("--lean",String(offset));
  }
}
function layout() {
  if (!count) return;
  step = slides.length > 1 ? (slides[slides.length-1].offsetLeft - slides[0].offsetLeft) / (slides.length-1) : slides[0].offsetWidth;
  origin = slides[0].offsetLeft - (rail.clientWidth - slides[0].offsetWidth)/2;
  selected = middleCopy * count + (target === null ? active : (target % count + count) % count);
  target = null;
  scrollToIndex(selected,true);
  draw();
}
let drag = null;
let suppressClick = false;
rail.addEventListener("pointerdown", e => {
  target = null;
  if (e.pointerType !== "mouse" || e.button !== 0 || count < 2) return;
  drag = {x:e.clientX, id:e.pointerId};
  suppressClick = false;
});
rail.addEventListener("pointermove", e => {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX-drag.x;
  if (!suppressClick && Math.abs(dx)<4) return;
  suppressClick = true;
  rail.setPointerCapture(e.pointerId);
  rail.classList.add("dragging");
  rail.scrollLeft -= dx;
  drag.x = e.clientX;
  draw();
});
function endDrag() {
  if (!drag) return;
  drag=null;
  rail.classList.remove("dragging");
  if (suppressClick) {
    go(selected);
    setTimeout(()=>{suppressClick=false;},0);
  }
}
window.addEventListener("pointerup",endDrag);
window.addEventListener("pointercancel",endDrag);
rail.addEventListener("wheel",()=>{target=null;},{passive:true});
rail.addEventListener("scroll",()=>{if (!frame) frame=requestAnimationFrame(draw);},{passive:true});
byId("prev").onclick=()=>advance(-1);
byId("next").onclick=()=>advance(1);
rail.addEventListener("keydown",e=>{
  if (e.key==="ArrowLeft" || e.key==="ArrowRight") {e.preventDefault();advance(e.key==="ArrowLeft"?-1:1);}
});
document.querySelector(".arrows").hidden=count<2;
if (count) {layout();new ResizeObserver(layout).observe(rail);}
else {rail.hidden=true;document.querySelector(".caption").hidden=true;}

let postIndex = 0;
function loadPost(i) {
  postIndex = i;
  const iframe = document.createElement("iframe");
  iframe.title = "Publicación original de Instagram";
  iframe.src = posts[i] + "embed/";
  byId("embed").replaceChildren(iframe);
  byId("original").href = posts[i];
  byId("priorPost").hidden = byId("nextPost").hidden = posts.length < 2;
}
byId("open-post").hidden = !posts.length;
byId("open-post").onclick = () => {
  const source = fotos[active]?.post?.split("?")[0].replace(/\/?$/, "/");
  loadPost(Math.max(0, posts.indexOf(source)));
  byId("post").showModal();
};
byId("priorPost").onclick = () => loadPost((postIndex + posts.length - 1) % posts.length);
byId("nextPost").onclick = () => loadPost((postIndex + 1) % posts.length);
byId("close").onclick = () => byId("post").close();
byId("post").addEventListener("close", () => byId("embed").replaceChildren());
function contact(tipo, label, href) {
  const a = document.createElement("a");
  a.href = href;
  const kind = document.createElement("small");
  kind.textContent = tipo;
  const value = document.createElement("span");
  value.textContent = label;
  a.append(kind, value);
  byId("channels").append(a);
}
if (cfg.email) contact("Correo",cfg.email, "mailto:" + cfg.email);
if (cfg.instagram) contact("Instagram","@" + new URL(cfg.instagram).pathname.split("/").filter(Boolean)[0], cfg.instagram);
if (cfg.telefono) contact("Teléfono",cfg.telefono, "tel:" + cfg.telefono.replace(/[^+\d]/g, ""));
