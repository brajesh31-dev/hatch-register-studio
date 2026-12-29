import {geometry,createBench} from "./model.mjs";
const $ = id => document.getElementById(id);
const ns = "http://www.w3.org/2000/svg", keys = ["shape","angle","spacing"];
const shapes = ["rectangle","diamond","hexagon","trapezoid"];
const query = location.hash.slice(1);
const bench = createBench({shape:shapes.includes(query)?query:"rectangle",angle:0,spacing:20});
let selected = 0;
function sync() {
  for (const k of keys) $(k).value = String(bench.state[k]);
  draftRead();
}
function draftRead() {
  $("angle-out").textContent = $("angle").value+"°";
  $("spacing-out").textContent = $("spacing").value;
}
function num(n) {
  return Math.abs(n)<1e-7 ? "0.00" : n.toFixed(2);
}
function render(message) {
  const m = geometry(bench.state);
  const group = $("hatches"), options = $("inspect");
  selected = Math.min(selected,Math.max(0,m.lines.length-1));
  group.replaceChildren();
  options.replaceChildren();
  $("outline").setAttribute("points",m.outline.map(p=>p.join(",")).join(" "));
  for (const [i,l] of m.lines.entries()) {
    const line = document.createElementNS(ns,"line");
    for (const [k,v] of Object.entries({x1:l.a[0],y1:l.a[1],x2:l.b[0],y2:l.b[1]})) {
      line.setAttribute(k,String(v));
    }
    line.setAttribute("data-index",String(i));
    line.setAttribute("data-length",String(l.length));
    if (i===selected) line.setAttribute("class","selected");
    group.append(line);
    const o = document.createElement("option");
    o.value = String(i);
    o.textContent = "Line "+(i+1)+" / offset "+num(l.offset);
    options.append(o);
  }
  options.disabled = !m.lines.length;
  options.value = String(selected);
  const l = m.lines[selected];
  $("receipt").textContent = l ?
    "Line "+(selected+1)+" · "+num(l.length)+" units · ("+
    l.a.map(num).join(", ")+") → ("+l.b.map(num).join(", ")+")" :
    "No positive-length hatch.";
  $("count").textContent = m.lines.length;
  $("total").textContent = num(m.total);
  $("area").textContent = num(m.area);
  $("applied").textContent = m.angle+"° / "+m.spacing;
  $("history").textContent = bench.depth;
  $("undo").disabled = !bench.depth;
  $("title-svg").textContent = m.shape+" hatch study, "+m.lines.length+" segments";
  $("status").textContent = message;
}
$("form").addEventListener("input",()=>{
  draftRead();
  $("status").textContent = "Draft changed. Apply plate.";
});
$("form").addEventListener("submit",e=>{
  e.preventDefault();
  const next = Object.fromEntries(keys.map(k=>[k,$(k).value]));
  const changed = bench.apply(next);
  sync();
  render(changed?"Plate engraved.":"No change.");
});
$("undo").addEventListener("click",()=>{
  bench.undo();
  sync();
  render("Previous plate restored.");
});
$("reset").addEventListener("click",()=>{
  bench.reset();
  selected = 0;
  sync();
  render("Opening plate restored.");
});
$("inspect").addEventListener("change",()=>{
  selected = Number($("inspect").value);
  render("Line inspected.");
});
sync();
render("Opening plate.");
