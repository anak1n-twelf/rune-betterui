// The board's ear: every drawing, cut in random pieces, must give its title once and then the exact drawing once; and
// with the board off nothing may be created. Run: node test/board.js
const Module=require("module"),fs=require("fs"),path=require("path"),load=Module._load;let asked=[],posts=[],on={},store={},made=0,closed=0,linked=0,page=0;
const ui=new Proxy({},{get:(_,k)=>(p,c)=>({k,p,c})});
Module._load=(r,...a)=>r==="@opencode/ui"?ui:r==="./page"?(page++,""):load(r,...a);
globalThis.task={spawn:f=>f()};const link=(k)=>({Connect:f=>{linked++;on[k]=f;return{Disconnect(){linked--}}}});
const saved={status:"ready",items:[]},svc={Server:{EncodeUri:x=>x,Resource:()=>saved,OnEvent:(k)=>link(k==="session.text."?"text":"born"),RequestAsync:async(m,u,b)=>{asked.push(m+" "+u.split("/")[4]);return{ok:true,status:204}}},Sessions:{Get:()=>({messagesVersion:1})},Embeds:{Available:()=>true,Close:()=>closed++,CreateAsync:async()=>{made++;return"e"},PostMessage:(_,m)=>{if(m.type!=="mode"||"saved" in m&&(m.saved||kept.was))posts.push(m);kept.was=m.saved},Message:link("msg")},Theme:{Changed:link("theme")}};
const box=(k,v)=>({Get:()=>store[k]??v,Set:n=>store[k]=n});
const kept=new Set();let slot,cmd;const ctx={GetService:n=>svc[n],CreateSignal:()=>({Fire(){},Version:()=>1}),AddSlot:s=>slot=s,AddCommand:c=>cmd=c};
let photo=false;const timers=[],board=require("../board").mount(ctx,{recent:()=>saved.items,later:(s,f)=>{timers.push(f);return true},t:k=>k,warn(){},isDark:()=>true,overPhoto:()=>photo,on:box("on",false),pace:box("pace",1),tall:box("tall",false),told:box("told",[]),save:(s,c)=>{const k=s+c;kept.has(k)?kept.delete(k):kept.add(k)},saved:(s,c)=>kept.has(s+c)});
const drawings=[];for(const f of fs.readdirSync(path.join(__dirname,"boards")))drawings.push([f,fs.readFileSync(path.join(__dirname,"boards",f),"utf8")]);
(async()=>{const look=()=>slot.render({}, {sessionId:"s"}),open=()=>{const n=look();return !!n&&n.p.h>1};let bad=0,n=0,r=7;const rnd=k=>(r=r*16807%2147483647)%k,ok=(c,...w)=>{n++;if(!c){bad++;console.log("MAL",...w)}};
ok(look()===null&&!made&&!linked&&!page,"apagada gasta algo",made,linked,page);board.turn(true);await 0;await 0;ok(made===1&&linked===4,"no arranca",made,linked);look();on.msg("e",{type:"ready",n:1});look();ok(!open(),"abierta sin dibujo");ok(look().p.opacity<.02,"cerrada se ve una línea");let id=0;
const say=(text,end=true)=>{posts=[];const m="m"+ ++id,ev=(type,o)=>on.text({type,data:{sessionID:"s",assistantMessageID:m,ordinal:0,...o}});for(let i=0;i<text.length;){const k=1+rnd(9);ev("session.text.delta",{delta:text.slice(i,i+k)});look();i+=k}if(end){ev("session.text.ended",{text});look()}return posts};
for(const[f,src]of drawings)for(const nl of["\n","\r\n"]){const s=src.trim().replace(/\r/g,"");if(!s)continue;const w=("Hola.\n\n<!--pizarra\n"+s.replace(/-->/g,"~>")+"\n-->").replace(/\n/g,nl),p=say(w),h=p.filter(m=>m.type==="head"),d=p.filter(m=>m.type==="draw");
  ok(d.length===1&&d[0].script.replace(/\r/g,"")===s,f,"dibujos",d.length);ok(h.length===(/^\s*title/m.test(s)?1:0),f,"títulos",h.length);if(h.length){ok(p.indexOf(h[0])<p.indexOf(d[0]),f,"orden");ok(h[0].script.split("\n").every(l=>/^\s*(title|sub)\b/.test(l))&&h[0].script.split("\n").every(l=>s.includes(l.trim()))&&/^sub/m.test(s)===/^sub/m.test(h[0].script),f,"título",h[0].script);ok(h[0].key===d[0].key,f,"clave")}
  on.msg("e",{type:"inked",key:d[0].key});ok(open(),f,"no abre");ok(look().p.opacity===undefined,f,"abierta y transparente");saved.items=[{text:w,kind:"x"}];saved.items[0]=({content:[{type:"text",text:w}]});posts=[];look();look();ok(!posts.length,f,"repite al guardar")}
let p=say("a\n<!--pizarra\ntitle Uno\ncard a: A\ncard b: B");ok(p.at(-1).type==="draw","sin cierre no dibuja");
p=say("Nada que dibujar -> aquí\n");ok(!p.length,"dibuja sin dibujo");
p=say("<!--pizarra\ntitle Dos\ncard a: A\n-->\ny otro\n<!--pizarra\ntitle Tres\ncard c: C\n-->");ok(p.filter(m=>m.type==="draw").length===2,"dos en un mensaje",p.length);
on.msg("e",{type:"close"});ok(!open(),"no cierra");p=say("<!--pizarra\ntitle Cuatro\ncard a: A\n-->");ok(p[0].fresh===true,"tras cerrar debe empezar limpia");ok(!open(),"abre antes de la tiza");on.msg("e",{type:"inked",key:p[0].key});ok(open(),"no reabre");
on.msg("e",{type:"fail",key:p[0].key,error:"x"});ok(!open(),"queda abierta tras un fallo");
const uno="title Uno\ncard a: A ~> b",dos="title Dos\ncard b: B";p=say("<!--pizarra\n"+uno+"\n-->");p=say("<!--pizarra\n"+dos+"\n-->");saved.items=[{content:[{type:"text",text:"<!--pizarra\n"+dos+"\n-->"}]}];look();ok(board.showing("s",dos)&&!board.showing("s",uno),"cuál está puesta");
posts=[];board.show("s",uno);look();look();ok(posts.length===1&&/Uno/.test(posts[0].script)&&board.showing("s",uno),"volver a un dibujo antiguo",posts.length);
posts=[];on.msg("e",{type:"save"});look();look();ok(kept.size===1&&posts.length===1&&posts[0].saved===true,"guardar",kept.size,posts);on.msg("e",{type:"save"});look();ok(!kept.size&&posts.at(-1).saved===false,"quitar");
board.turn(false);ok(closed===1&&linked===0&&look()===null,"al apagar queda algo",closed,linked);posts=[];board.show("s",uno);await 0;await 0;look();on.msg("e",{type:"ready",n:1});look();ok(board.isOn()&&posts.some(m=>m.type==="draw"&&/Uno/.test(m.script)),"el botón no la enciende");
board.turn(false);look();await 0;asked=[];look();ok(!asked.length&&!store.told.length,"apagada sigue avisando",asked);
board.turn(true);look();look();await 0;look();ok(asked.join()==="PUT s","al encender avisa una vez",asked);
on.born({type:"session.created",data:{sessionID:"n",info:{id:"n"}}});on.born({type:"session.created",data:{sessionID:"h",info:{id:"h",parentID:"s"}}});await 0;await 0;ok(asked.join()==="PUT s,PUT n","chat nuevo sí, subagente no",asked);
board.turn(false);look();await 0;await 0;ok(asked.at(-1)==="DELETE s"&&store.told.join()==="n","al apagar lo quita",asked,store.told);
board.turn(true);for(let i=0;i<9;i++)await 0;look();on.msg("e",{type:"ready",n:1});look();
for(const kind of["system","user","synthetic"]){const was=saved.items,aviso="Instructions updated\n<!--pizarra\ntitle What you learn, like a headline\ncard a: A\n-->",sid="av"+kind;saved.items=[{id:"1",kind,text:JSON.stringify({type:kind,text:aviso})}];posts=[];for(let i=0;i<3;i++)slot.render({},{sessionId:sid});ok(!posts.some(m=>m.type==="draw"),kind,"dibuja un ejemplo que no es del agente");saved.items=[{id:"2",type:kind,text:aviso}];for(let i=0;i<3;i++)slot.render({},{sessionId:sid+"b"});ok(!posts.some(m=>m.type==="draw"),kind,"sin separar");saved.items=was;look()}
// and the same script is drawn when the agent wrote it
posts=[];saved.items=[{id:"9",kind:"assistant",text:JSON.stringify({type:"assistant",content:[{type:"text",text:"<!--pizarra\ntitle Nueva\ncard a: A\n-->"}]})}];slot.render({},{sessionId:"ag"});await 0;on.msg("e",{type:"ready",n:1});slot.render({},{sessionId:"ag"});ok(posts.some(m=>m.type==="draw"&&/Nueva/.test(m.script)),"el del agente sí",posts);
// A page that never answers: the drawing is sent again, then the page is made anew, then the button is free. Nothing spins forever.
{board.turn(false);timers.length=0;saved.items=[];const T={sessionId:"st"},draw=()=>slot.render({},T),settle=async()=>{for(let i=0;i<9;i++)await 0;draw()},fire=async()=>{for(const f of timers.splice(0))f();await settle()};
const src="title Dormida\ncard a: A";board.turn(true);await settle();draw();on.msg("e",{type:"ready",n:1,id:"p1"});posts=[];const m0=made,sent=()=>posts.filter(m=>m.type==="draw").length;
board.show("st",src);draw();draw();ok(sent()===1&&board.waiting("st",src)&&timers.length===1,"un solo envío y un solo vigilante",sent(),timers.length);
await fire();ok(sent()===2&&made===m0,"no lo reenvía",sent(),made-m0);
await fire();ok(made===m0+1,"no rehace la página",made-m0);on.msg("e",{type:"ready",n:1,id:"p2"});draw();ok(sent()===3,"la página nueva no recibe el dibujo",sent());
await fire();ok(!board.waiting("st",src)&&!board.showing("st",src),"sigue girando");ok(!timers.length,"sigue vigilando",timers.length);
board.show("st",src);draw();const k=posts.filter(m=>m.type==="draw").at(-1).key;on.msg("e",{type:"inked",key:k,late:true});ok(draw().p.h>1&&!board.waiting("st",src),"otro intento no abre");const c=sent();await fire();ok(sent()===c,"reenvía uno que ya se ve");
// the browser started the page again by itself: it says a new id and gets the drawing once more; the same id changes nothing
on.msg("e",{type:"ready",n:2,id:"p2"});draw();ok(sent()===c,"un aviso repetido redibuja");on.msg("e",{type:"ready",n:1,id:"p3"});draw();ok(sent()===c+1,"la página reiniciada se queda vacía",sent()-c)}
// over Minimal Pond the board has a slate of its own, warm enough for that shader not to take it for the app's cool greys
{const src=fs.readFileSync(path.join(__dirname,"../board/src/board.html"),"utf8"),a=JSON.parse(/photo:\{a:(\[[^\]]+\])/.exec(src)[1]);ok(a.every(c=>parseInt(c.slice(1,3),16)-parseInt(c.slice(5,7),16)>=8),"pizarra sobre foto demasiado gris",a);
posts=[];photo=true;board.show("ph","title Foto\ncard a: A");slot.render({},{sessionId:"ph"});ok(posts.some(m=>m.type==="draw"&&m.mode==="photo"),"no pide la pizarra sobre foto",posts);photo=false}
console.log(n,"comprobaciones,",bad,"mal");process.exitCode=bad?1:0})();
