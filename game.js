'use strict';
/* ===== Simulación: unidades, combate, zonas, apoyo ===== */
const US=0,RU=1,SIDE=[{k:'us',n:'Estados Unidos',s:'EE. UU.',c:[.25,.56,1],h:'#5aa2ff'},{k:'ru',n:'Rusia',s:'Rusia',c:[1,.26,.18],h:'#ff5b45'}];
const MAXU=26,BASE=[[-90,258],[-90,-258]],BH=[Math.PI,0],BR=52;
/* clases: inf, lig, pes, air, est */
const ROLES={arm:{n:'Blindados'},inf:{n:'Infantería'},air:{n:'Aviación'},sup:{n:'Apoyo'}};
const DEF={
 mbt:{n:['M1A2 Abrams','T-90M'],r:'arm',hv:1,cls:'pes',cost:750,hp:1500,sp:11,tr:1.1,sight:115,rad:4.6,w:[{k:'shell',d:{inf:45,lig:210,pes:190,est:170},rg:115,cd:4.2,spl:3},{k:'mg',d:{inf:9,lig:3,air:2},rg:80,cd:.16,mg:1}],ab:['apfs','humo'],desc:'Blindaje pesado. Domina las avenidas.'},
 lt:{n:['M10 Booker','2S25 Sprut-SD'],r:'arm',cls:'lig',cost:450,hp:820,sp:15,tr:1.6,sight:125,rad:4,w:[{k:'shell',d:{inf:60,lig:150,pes:95,est:150},rg:110,cd:3.4,spl:4},{k:'mg',d:{inf:7,lig:2},rg:75,cd:.18,mg:1}],ab:['he','humo'],desc:'Rápido, buen flanqueador.'},
 ifv:{n:['M2A3 Bradley','BMP-3'],r:'arm',cls:'lig',cost:400,hp:760,sp:14.5,tr:1.7,sight:120,rad:4,w:[{k:'auto',d:{inf:16,lig:30,pes:7,air:12,est:12},rg:100,cd:.42,spl:1.4}],ab:['tow','humo'],desc:'Cañón automático y misil contracarro.'},
 rif:{n:['Pelotón de fusileros','Pelotón motorizado'],r:'inf',cls:'inf',cost:200,men:6,hp:360,sp:6.4,sight:105,rad:2.4,w:[{k:'rifle',d:{inf:13,lig:3,pes:.6,air:2},rg:75,cd:.3}],ab:['gren','sprint'],desc:'Conquista y guarnece edificios.'},
 at:{n:['Equipo Javelin','Equipo Kornet'],r:'inf',cls:'inf',cost:300,men:4,hp:250,sp:5.8,sight:110,rad:2.2,w:[{k:'missile',d:{inf:18,lig:260,pes:290,air:120,est:60},rg:120,cd:7.5,spl:2}],ab:['top','sprint'],desc:'Emboscadas contra blindados.'},
 snp:{n:['Tiradores Scout Sniper','Tiradores Snáiper'],r:'inf',cls:'inf',cost:260,men:2,hp:130,sp:6.4,sight:165,rad:1.6,w:[{k:'snipe',d:{inf:75,lig:14,pes:2,air:6},rg:150,cd:3}],ab:['c4','camo'],desc:'Gran visión. Sabotea con explosivos.'},
 ah:{n:['AH-64 Apache','Mi-28N'],r:'air',hv:1,cls:'air',cost:800,hp:720,sp:27,tr:1.8,sight:140,rad:5,w:[{k:'missile',d:{lig:200,pes:220,air:130,est:90},rg:125,cd:5,spl:2},{k:'auto',d:{inf:15,lig:16,pes:3,air:14},rg:90,cd:.3,mg:1}],ab:['salvo','beng'],desc:'Cazacarros. Teme a los antiaéreos.'},
 sc:{n:['OH-58D Kiowa','Ka-60 Kasatka'],r:'air',cls:'air',cost:350,hp:380,sp:33,tr:2.2,sight:185,rad:4,w:[{k:'auto',d:{inf:12,lig:8,air:14},rg:85,cd:.26}],ab:['sens','beng'],desc:'Ojos del ejército. Localiza objetivos.'},
 aa:{n:['Avenger','2K22 Tunguska'],r:'sup',cls:'lig',cost:400,hp:560,sp:14,tr:1.9,sight:150,rad:3.8,w:[{k:'missile',d:{air:210},rg:170,cd:3.2,spl:3,nov:1},{k:'mg',d:{inf:8,lig:4,air:12},rg:95,cd:.16,mg:1}],ab:['rafaga','humo'],desc:'Cierra el cielo a helicópteros.'},
 art:{n:['M109A7 Paladin','2S19 Msta-S'],r:'sup',hv:1,cls:'lig',cost:700,hp:600,sp:9.5,tr:1,sight:80,rad:4.4,w:[{k:'arty',d:{inf:150,lig:130,pes:85,est:190},rg:340,min:60,cd:8.5,spl:11}],ab:['barrera','fumig'],desc:'Fuego indirecto a gran distancia.'},
 rep:{n:['M88A2 Hercules','BREM-1M'],r:'sup',cls:'lig',cost:350,hp:900,sp:12,tr:1.4,sight:80,rad:4.4,w:[],ab:['emer','humo'],desc:'Repara vehículos y helicópteros cercanos.'},
 nest:{n:['Nido de ametralladora','Nido de ametralladora'],stat:1,cls:'lig',cost:0,hp:420,sp:0,sight:90,rad:2.6,w:[{k:'mg',d:{inf:10,lig:3,air:4},rg:85,cd:.15}],ab:[]},
 atn:{n:['Puesto contracarro','Puesto contracarro'],stat:1,cls:'lig',cost:0,hp:450,sp:0,sight:105,rad:2.8,w:[{k:'missile',d:{lig:190,pes:210,air:90},rg:110,cd:7,spl:2}],ab:[]}};
const AB={
 apfs:{n:'Flecha APFSDS',i:'⟫',cd:26,rg:130,t:'u',d:'Proyectil perforante de gran daño contra un vehículo.'},
 he:{n:'Rompedor HE',i:'✹',cd:22,rg:120,t:'p',d:'Explosivo de área contra infantería y edificios.'},
 tow:{n:'Misil TOW / Arkan',i:'➹',cd:28,rg:130,t:'u',d:'Misil guiado contra blindados.'},
 gren:{n:'Lanzagranadas',i:'◉',cd:20,rg:70,t:'p',d:'Granadas de 40 mm sobre un área.'},
 top:{n:'Ataque superior',i:'⤵',cd:32,rg:135,t:'u',d:'Misil que impacta por arriba: ignora el frontal.'},
 c4:{n:'Carga de demolición',i:'▣',cd:45,rg:95,t:'p',d:'Explosivo potente: derriba edificios.'},
 salvo:{n:'Salva Hellfire / Ataka',i:'⫸',cd:34,rg:140,t:'u',d:'Cuatro misiles a un mismo objetivo.'},
 rafaga:{n:'Ráfaga de misiles',i:'⋔',cd:28,rg:185,t:'u',air:1,d:'Tres misiles contra una aeronave.'},
 barrera:{n:'Barrera de fuego',i:'⁂',cd:50,rg:350,t:'p',d:'Seis proyectiles sobre un área amplia.'},
 emer:{n:'Reparación de urgencia',i:'✚',cd:35,t:'s',d:'Repara de golpe a los aliados cercanos.'},
 sens:{n:'Barrido de sensores',i:'◎',cd:40,t:'s',d:'Revela enemigos en 230 m durante 12 s.'},
 humo:{n:'Cortina de humo',i:'☁',cd:38,t:'s',d:'Bloquea la visión y desvía misiles.'},
 fumig:{n:'Proyectil fumígeno',i:'☁',cd:40,rg:340,t:'p',d:'Cortina de humo a distancia.'},
 beng:{n:'Bengalas',i:'✦',cd:24,t:'s',d:'Desvía los misiles durante 5 s.'},
 sprint:{n:'Carrera',i:'»',cd:30,t:'s',d:'Corren al doble durante 8 s.'},
 camo:{n:'Camuflaje',i:'◌',cd:40,t:'s',d:'Invisibles 18 s si no disparan.'}};
const AID={
 uav:{n:'Dron de reconocimiento',c:8,cd:25,r:75,i:'◎',d:'Revela una zona durante 25 s.'},
 fix:{n:'Reparación de campaña',c:14,cd:40,r:28,i:'✚',d:'Repara y cura a tus unidades del área.'},
 prec:{n:'Artillería de precisión',c:16,cd:18,r:12,i:'⌖',d:'Un impacto pesado y exacto.'},
 para:{n:'Paracaidistas',c:22,cd:50,r:14,i:'☂',d:'Lanza dos pelotones donde los necesites.'},
 cas:{n:'Pasada de ataque a tierra',c:26,cd:45,r:34,line:1,i:'✈',d:'Cañón y cohetes contra blindados, en línea.'},
 bar:{n:'Barrera de artillería',c:34,cd:60,r:38,i:'⁂',d:'Dieciocho proyectiles sobre el área.'},
 bun:{n:'Bomba guiada pesada',c:38,cd:70,r:22,i:'⬇',d:'Derriba un edificio con lo que tenga dentro.'},
 carp:{n:'Bombardeo en alfombra',c:62,cd:120,r:85,line:1,i:'▤',d:'Un bombardero arrasa una franja de 170 m.'},
 thb:{n:'Misil termobárico',c:85,cd:180,r:48,i:'☀',d:'La mayor carga disponible. Aviso para todos.'}};
AID.nuk={n:'Arma nuclear táctica',c:90,cd:300,r:95,i:'☢',d:'Arrasa 95 m y daña hasta 165 m. Impacta a los 16 s.'};
const AIDK=Object.keys(AID);{const L={cas:2,bar:2,bun:3,carp:3,thb:4,nuk:5};for(const k of AIDK)AID[k].lv=L[k]||1}
/* desarrollo tecnológico: niveles de escalada y mejoras permanentes */
const TECH={
 l2:{n:'Nivel 2: mando aéreo',up:2,lv:1,c:12,t:28,d:'Desbloquea pasada a tierra y barrera de artillería.'},
 l3:{n:'Nivel 3: guerra total',up:3,lv:2,c:22,t:40,d:'Desbloquea bomba guiada y bombardeo en alfombra.'},
 l4:{n:'Nivel 4: armas estratégicas',up:4,lv:3,c:26,t:40,d:'Desbloquea el misil termobárico.'},
 l5:{n:'Nivel 5: programa nuclear',up:5,lv:4,c:34,t:45,d:'Desbloquea el arma nuclear táctica.'},
 reac:{n:'Blindaje reactivo',lv:1,c:10,t:25,i:'⛨',d:'Vehículos y helicópteros reciben un 15 % menos de daño.'},
 opt:{n:'Óptica térmica',lv:1,c:8,t:20,i:'◉',d:'Todas tus unidades ven un 20 % más lejos.'},
 gui:{n:'Munición avanzada',lv:2,c:16,t:35,i:'✦',d:'Un 15 % más de daño.'},
 log:{n:'Puente aéreo',lv:2,c:12,t:30,i:'✈',d:'Refuerzos 3 s antes y puntos devueltos un 25 % más rápido.'},
 abm:{n:'Defensa antimisiles',lv:3,c:22,t:45,i:'⛊',d:'Intercepta un misil termobárico o nuclear. Recarga: 150 s.'}};
const CR=13;

const S={};// estado
const Game={
 reset(o){const bs=SC.bases(o.side??0);for(const t of[0,1]){BASE[t]=[...bs[t]];BH[t]=Math.atan2(bs[1-t][0]-bs[t][0],bs[1-t][1]-bs[t][1])}Object.assign(S,{t:0,units:[],proj:[],smoke:[],reveal:[],nukes:[],rad:[],marks:[],strikes:[],fires:[],wrecks:[],deb:[],drops:[],planes:[],id:1,dom:0,over:null,limit:20*60,me:o.side??US,lvl:o.lvl??1,paths:[],feed:[],vis:0,
   P:[0,1].map(t=>({t,rp:6000,pend:0,ap:12,role:'arm',cart:[],cartT:0,drop:[...BASE[t]],aidCd:{},lv:1,tech:{},res:null,abm:0,st:{k:0,l:0,cap:0,aid:0},mul:1}))});
  S.zones=SC.zones.map((z,i)=>({i,n:z.n,lh:z.h,own:-1,hold:0,c:z.c.map(p=>{const q=this.free(p[0],p[1]);return{x:q[0],z:q[1],own:-1,p:[0,0],fort:null,ft:0}})}));for(const z of S.zones){z.x=(z.c[0].x+z.c[1].x)/2;z.z=(z.c[0].z+z.c[1].z)/2}
  for(const b of City.blds)if(b){b.hp=b.max;b.dead=false;b.occ=[];b.dt=0;b.fire=0;b.st=0;G.setBld(b.id,0,0,0)}City.hgt.set(City.hgt0);G.clearDecals();FX.clear();
  for(let t=0;t<2;t++){const f=[Math.sin(BH[t]),Math.cos(BH[t])];[['mbt',0,30],['ifv',-14,26],['rif',12,24],['rif',-26,22]].forEach(([k,x,z])=>{const u=this.spawn(k,t,BASE[t][0]+f[0]*z+f[1]*x,BASE[t][1]+f[1]*z-f[0]*x);S.P[t].rp-=DEF[k].cost})}
  this.vision()},
 free(x,z,veh=true){const g=veh?City.clear:City.blocked;let c=City.cell(x,z);if(c>=0&&!g[c])return[x,z];for(let r=1;r<22;r++)for(let i=0;i<r*8;i++){const a=i/(r*8)*TAU,X=x+Math.cos(a)*r*3,Z=z+Math.sin(a)*r*3;c=City.cell(X,Z);if(c>=0&&!g[c])return[X,Z]}return[x,z]},
 spawn(k,t,x,z,o={}){const d=DEF[k];if(!d.stat&&d.cls!=='air')[x,z]=this.free(x,z,d.cls!=='inf');const u={id:S.id++,k,d,t,x,z,y:gh(x,z),h:BH[t],tu:0,el:0,hp:d.hp,max:d.hp,path:null,pi:0,o:{k:'idle'},tg:null,cd:d.w.map(()=>rnd(1)),ab:d.ab.map(()=>0),v:0,xp:0,rk:0,seen:[0,0],shot:-9,flash:0,scr:0,rec:0,bank:0,inB:0,buff:{},name:d.n[t],roll:0,pit:0,...o};u.seen[t]=1e9;
  if(d.men){u.men=[];for(let i=0;i<d.men;i++)u.men.push({x:x+rnd(-2,2),z:z+rnd(-2,2),h:u.h,ph:rnd(6),v:0,ox:((i%3)-1)*2,oz:-(i/3|0)*2.2+rnd(-.4,.4)})}if(d.cls==='air')u.y+=o.y??38;S.units.push(u);return u},
 mdl(u){return u.d.stat?Models[u.k]:Models[SIDE[u.t].k+'_'+u.k]},
 say(t,txt,c='',x,z){if(t===S.me||t<0)UI.feed(txt,c,x,z)},

 /* ---- rutas: A* sobre rejilla de 3 m ---- */
 astar(x0,z0,x1,z1,veh){const W=MAP.gw,H=MAP.gh,g=veh?City.clear:City.blocked,N=W*H;if(!this.gs){this.gs=new Float32Array(N);this.pr=new Int32Array(N);this.st=new Uint32Array(N);this.stamp=0;this.hp=new Float32Array(N*2);this.hn=new Int32Array(N*2)}
  const a=this.free(x0,z0,veh),b=this.free(clamp(x1,MAP.x0+5,MAP.x0+MAP.w-5),clamp(z1,MAP.z0+5,MAP.z0+MAP.h-5),veh),s=City.cell(...a),e=City.cell(...b);if(s<0||e<0)return null;if(s===e)return[b];
  const gs=this.gs,pr=this.pr,st=this.st,k=++this.stamp,hp=this.hp,hn=this.hn;let n=0;const ex=e%W,ey=e/W|0,h=c=>{const dx=Math.abs(c%W-ex),dy=Math.abs((c/W|0)-ey);return(dx+dy-.586*Math.min(dx,dy))*1.001};
  const push=(f,c)=>{let i=n++;while(i>0){const p=(i-1)>>1;if(hp[p]<=f)break;hp[i]=hp[p];hn[i]=hn[p];i=p}hp[i]=f;hn[i]=c};
  const pop=()=>{const r=hn[0],f=hp[--n],c=hn[n];let i=0;for(;;){let q=i*2+1;if(q>=n)break;if(q+1<n&&hp[q+1]<hp[q])q++;if(hp[q]>=f)break;hp[i]=hp[q];hn[i]=hn[q];i=q}hp[i]=f;hn[i]=c;return r};
  gs[s]=0;st[s]=k*2;pr[s]=-1;push(h(s),s);let best=s,bh=h(s),it=0;while(n&&it++<60000){const c=pop();if(st[c]===k*2+1)continue;st[c]=k*2+1;if(c===e){best=c;break}const hh=h(c);if(hh<bh){bh=hh;best=c}const cx=c%W,cy=c/W|0;
    for(let i=0;i<8;i++){const dx=[1,-1,0,0,1,1,-1,-1][i],dy=[0,0,1,-1,1,-1,1,-1][i],X=cx+dx,Y=cy+dy;if(X<0||Y<0||X>=W||Y>=H)continue;const q=Y*W+X;if(g[q]||st[q]===k*2+1)continue;if(i>3&&(g[cy*W+X]||g[Y*W+cx]))continue;const co=gs[c]+(i>3?1.414:1)*(veh&&City.cover[q]?1.6:1);if(st[q]!==k*2||co<gs[q]){gs[q]=co;st[q]=k*2;pr[q]=c;push(co+h(q),q)}}}
  const r=[];for(let c=best;c>=0;c=pr[c])r.push([MAP.x0+(c%W+.5)*MAP.C,MAP.z0+((c/W|0)+.5)*MAP.C]);r.reverse();if(best===e)r[r.length-1]=b;
  const o=[];let i=0;while(i<r.length-1){let j=Math.min(r.length-1,i+28);while(j>i+1&&!this.walk(r[i],r[j],g,veh))j--;o.push(r[j]);i=j}return o.length?o:[b]},
 research(t,k){const P=S.P[t],T=TECH[k];if(P.res||P.tech[k]||P.lv<T.lv||T.up&&P.lv>=T.up||P.ap<T.c)return false;P.ap-=T.c;P.res={k,t:T.t,T:T.t};return true},
 raze(us,x,z,b){for(const u of us){if(u.dead||u.d.stat)continue;if(!u.d.w.some(w=>w.d.est)){if(us.length===1)this.say(u.t,`${u.name}: sin armas para demoler`,'bad');continue}if(u.inB)this.leave(u);u.o={k:'raze',x,z,b};u.tg=null;u.rt=0}},
 aimAt(u,o){const b=o.b;if(!b)return{ground:1,d:{cls:'est'},x:o.x,z:o.z,y:gh(o.x,o.z),v:0,h:0,inB:0};const n=60;let x=b.x,z=b.z;for(let i=1;i<=n;i++){const X=lerp(u.x,b.x,i/n),Z=lerp(u.z,b.z,i/n),c=City.cell(X,Z);if(c>=0&&City.bid[c]===b.id){x=X;z=Z;break}}return{ground:1,d:{cls:'est'},x,z,y:b.y+rnd(2,Math.max(4,(b.top-b.y)*.75)),v:0,h:0,inB:b.id,b}},
 walk(a,b,g,veh){const d=hyp(b[0]-a[0],b[1]-a[1]),n=Math.ceil(d/1.4);for(let i=1;i<n;i++){const c=City.cell(lerp(a[0],b[0],i/n),lerp(a[1],b[1],i/n));if(c<0||g[c])return false;if(veh&&City.cover[c]&&i%3===0&&d>25)return false}return true},
 go(u,x,z){u.rev=false;if(u.d.stat)return;if(u.d.cls==='air'){u.path=[[clamp(x,MAP.x0,MAP.x0+MAP.w),clamp(z,MAP.z0,MAP.z0+MAP.h)]];u.pi=0;return}u.want=[x,z];if(!u.q){u.q=1;S.paths.push(u)}},
 stop(u){u.path=null;u.want=null},

 /* ---- órdenes ---- */
 order(us,k,x,z,tg){us=us.filter(u=>!u.dead&&!u.d.stat);if(!us.length)return;for(const u of us)if(u.inB&&!(k==='enter'&&tg.id===u.inB)&&k!=='attack'&&k!=='hold')this.leave(u);
  if(k==='move'||k==='amove'){const cx=us.reduce((a,u)=>a+u.x,0)/us.length,cz=us.reduce((a,u)=>a+u.z,0)/us.length,a=Math.atan2(x-cx,z-cz),w=Math.ceil(Math.sqrt(us.length*1.6)),c=Math.cos(a),s=Math.sin(a);const so=us.slice().sort((p,q)=>(p.d.cls==='inf')-(q.d.cls==='inf')||q.d.hp-p.d.hp);
   so.forEach((u,i)=>{const col=(i%w)-(Math.min(w,us.length)-1)/2,row=i/w|0,sp=u.d.cls==='air'?14:10,ox=col*sp,oz=-row*sp;u.o={k,x:x+ox*c+oz*s,z:z-ox*s+oz*c};u.tg=null;this.go(u,u.o.x,u.o.z)})}
  else if(k==='attack')for(const u of us){u.o={k,u:tg};u.tg=tg;u.rt=0}
  else if(k==='enter')for(const u of us){if(u.d.cls!=='inf'){this.order([u],'move',x,z);continue}u.o={k,b:tg};const e=this.door(tg,u.x,u.z);u.o.x=e[0];u.o.z=e[1];this.go(u,...e)}
  else if(k==='follow')for(const u of us)if(u!==tg){u.o={k,u:tg};u.rt=0}else;
  else if(k==='hold')for(const u of us){u.o={k:'hold'};this.stop(u)}},
 door(b,x,z){let best=null,m=1e9;const n=b.P.length;for(let i=0;i<n;i++){const p=b.P[i],q=b.P[(i+1)%n];for(const t of[.2,.5,.8]){const X=lerp(p[0],q[0],t),Z=lerp(p[1],q[1],t),k=1+4/Math.max(4,hyp(X-b.x,Z-b.z)),A=b.x+(X-b.x)*k,B=b.z+(Z-b.z)*k,c=City.cell(A,B);if(c<0||City.blocked[c])continue;const d=hyp(A-x,B-z);if(d<m){m=d;best=[A,B]}}}return best||this.free(b.x,b.z,false)},
 enter(u,b){if(b.dead||b.nog||b.occ.filter(q=>!q.dead).length>=2||b.occ.some(q=>q.t!==u.t)){u.o={k:'idle'};return}b.occ.push(u);u.inB=b.id;u.x=b.x;u.z=b.z;u.y=b.y+Math.min(12,(b.top-b.y)*.6);this.stop(u);u.o={k:'hold'}},
 leave(u){const b=City.blds[u.inB];if(!b)return;b.occ=b.occ.filter(q=>q!==u);u.inB=0;const e=this.door(b,u.o.x??u.x,u.o.z??u.z);u.x=e[0];u.z=e[1];u.y=gh(u.x,u.z);for(const m of u.men){m.x=u.x+rnd(-1,1);m.z=u.z+rnd(-1,1)}},

 /* ---- visión ---- */
 los(a,b){const dx=b.x-a.x,dz=b.z-a.z,d=hyp(dx,dz),ya=a.y+(a.inB?1:a.d?.cls==='air'?0:a.k==='nest'?2:2.8),yb=b.y+(b.d?.cls==='air'?0:2.4),n=Math.ceil(d/2.6);const ia=a.inB||0,ib=b.inB||b.bid||0;
  for(let i=1;i<n;i++){const t=i/n,x=a.x+dx*t,z=a.z+dz*t,c=City.cell(x,z);if(c<0)continue;const h=City.hgt[c];if(h>-50){const id=City.bid[c];if(id&&(id===ia||id===ib))continue;if(lerp(ya,yb,t)<h)return false}}
  for(const s of S.smoke){if(s.t<1)continue;const t=clamp(((s.x-a.x)*dx+(s.z-a.z)*dz)/(d*d||1),0,1);if(hyp(a.x+dx*t-s.x,a.z+dz*t-s.z)<s.r&&lerp(ya,yb,t)<s.y+9)return false}return true},
 vision(){const T=S.t;for(const u of S.units){if(u.dead)continue;const e=1-u.t;if(T-u.shot<1.5&&u.d.cls!=='air')u.hot=1;else u.hot=0;
   for(const r of S.reveal)if(r.team===e&&hyp(r.x-u.x,r.z-u.z)<r.r)u.seen[e]=T+.7;if(u.seen[e]>T+.35)continue;const hid=u.buff.camo>T;
   for(const v of S.units){if(v.dead||v.t===u.t)continue;let r=(v.d.sight+(v.inB?20:0))*(S.P[v.t].tech.opt?1.2:1);if(u.d.cls==='air')r*=1.25;if(u.inB&&!u.hot)r*=.4;const c=City.cell(u.x,u.z);if(u.d.cls==='inf'&&c>=0&&City.cover[c]&&!u.hot)r*=.55;if(hid)r=14;if(u.hot)r*=1.2;const dx=u.x-v.x,dz=u.z-v.z;if(dx*dx+dz*dz<r*r&&this.los(v,u)){u.seen[e]=T+1.1;break}}}
  // niebla en rejilla
  const F=G.fow,W=96,H=76,cw=MAP.w/W,ch=MAP.h/H;if(!this.ft)this.ft=new Float32Array(W*H);const f=this.ft;f.fill(0);const see=[];for(const u of S.units)if(!u.dead&&u.t===S.me)see.push([u.x,u.z,u.d.sight]);for(const r of S.reveal)if(r.team===S.me)see.push([r.x,r.z,r.r]);for(const z of S.zones)if(z.own===S.me)see.push([z.x,z.z,60]);see.push([...BASE[S.me],85]);
  for(const[x,z,r]of see){const i0=Math.max(0,((x-r-MAP.x0)/cw)|0),i1=Math.min(W-1,((x+r-MAP.x0)/cw)|0),j0=Math.max(0,((z-r-MAP.z0)/ch)|0),j1=Math.min(H-1,((z+r-MAP.z0)/ch)|0);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=hyp(MAP.x0+(i+.5)*cw-x,MAP.z0+(j+.5)*ch-z);const v=1-sstep(r*.78,r,d);if(v>f[j*W+i])f[j*W+i]=v}}
  for(let i=0;i<F.length;i++)F[i]=UI.spect?255:lerp(F[i],f[i]*255,.35);G.fowDirty=true},
 sees(t,u){return u.ground||u.t===t||u.seen[t]>S.t},

 /* ---- daño ---- */
 hurt(u,d,src,from,ign){if(u.ground||u.dead||S.over)return;const P=S.P[u.t];d*=.78;if(P.tech.reac&&u.d.cls!=='inf')d*=.85;if(src&&src.t>=0&&S.P[src.t].tech.gui)d*=1.15;if(u.d.cls==='inf'){if(u.inB)d*=.32;else{const c=City.cell(u.x,u.z);if(c>=0&&City.cover[c])d*=.6}}else if(from&&u.d.cls!=='air'&&!u.d.stat&&!ign){const a=Math.abs(angDiff(u.h,Math.atan2(from.x-u.x,from.z-u.z)));d*=a<.9?.72:a<2.2?1:1.6}
  d*=(1-u.rk*.07);u.hp-=d;u.hit=S.t;if(src){src.xp+=d/u.max*u.d.cost;const r=src.xp>1500?3:src.xp>800?2:src.xp>350?1:0;if(src.id&&r>src.rk){src.rk=r;src.hp=Math.min(src.max,src.hp+src.max*.25);if(src.t===S.me){this.say(src.t,`${src.name} asciende`,'good',src.x,src.z)}}S.P[src.t].ap+=d/u.max*u.d.cost*.0135*S.P[src.t].mul}
  if(u.t===S.me&&!u.d.stat&&S.t-(u.hT||-99)>25){u.hT=S.t;VO.say('hit',u)}if(u.t===S.me&&S.t-(P.alT||-99)>14){P.alT=S.t;P.al=[u.x,u.z];this.say(u.t,`${u.name}: ¡bajo fuego!`,'bad',u.x,u.z);AU.beep('alert')}
  if(u.hp<=0)this.kill(u,src)},
 kill(u,src){u.dead=true;u.hp=0;const P=S.P[u.t];P.pend+=u.d.cost;P.st.l++;if(u.inB){const b=City.blds[u.inB];b.occ=b.occ.filter(q=>q!==u)}if(src&&src.t!==u.t){S.P[src.t].st.k++;S.P[src.t].ap+=u.d.cost*.004}const vis=this.sees(S.me,u);
  if(u.d.cls==='inf'){if(!u.inB)for(const m of u.men)if(m.al!==false)S.deb.push({k:'man',t:0,life:9,x:m.x,y:gh(m.x,m.z),z:m.z,h:m.h,team:u.t})}
  else if(u.d.cls==='air'){S.wrecks.push({u,t:0,air:1,vx:Math.sin(u.h)*u.v*.6,vz:Math.cos(u.h)*u.v*.6,vy:0,sp:rnd(3,5)*(Math.random()<.5?-1:1)});FX.boom(u.x,u.y,u.z,5)}
  else{FX.boom(u.x,u.y+1.5,u.z,u.d.cls==='pes'?9:6.5);S.wrecks.push({u,t:0,ty:u.d.stat?0:rnd(3,7),tv:rnd(-2,2)});G.decal(u.x,u.z,7,7,rnd(6),.6,.1);S.fires.push({x:u.x,y:u.y+1.6,z:u.z,s:1.2,t:28})}
  if(u.t===S.me&&!u.d.stat)this.say(u.t,`Hemos perdido: ${u.name}`,'bad',u.x,u.z);else if(vis&&!u.d.stat){this.say(-1,`Destruido: ${u.name}`,'good',u.x,u.z);if(src&&src.id&&src.t===S.me)VO.say('kill',src)}},
 bldHurt(b,d){if(!b||b.dead||b.max>1e8||!d)return;b.hp-=d*1.25;const k=1-b.hp/b.max;G.setBld(b.id,undefined,clamp(k,0,1));
  const sg=k>.72?3:k>.5?2:k>.3?1:0;if(sg>(b.st||0)&&b.hp>0){b.st=sg;AU.play('crumble',b.x,b.z);for(let i=0;i<14;i++){const a=rnd(TAU),r=b.r*.7,y=lerp(b.y+3,b.top,rnd(.3,1));FX.chunk(b.x+Math.cos(a)*r,y,b.z+Math.sin(a)*r,rnd(3,8),rnd(0,6));if(i<9)FX.dust(b.x+Math.cos(a)*r,y,b.z+Math.sin(a)*r,rnd(4,8),Math.cos(a)*3,-1.5,Math.sin(a)*3)}}if(k>.45&&!b.fire){b.fire=1;S.fires.push({x:b.x+rnd(-4,4),y:b.y+(b.top-b.y)*.8,z:b.z+rnd(-4,4),s:2.2,t:70,b})}if(b.hp<=0){b.dead=true;b.dt=.001;AU.play('collapse',b.x,b.z);
   for(const u of b.occ.slice()){this.leave(u);this.hurt(u,u.max*.72);}b.occ=[];for(let i=0;i<34;i++){const a=rnd(TAU),r=rnd(b.r);FX.dust(b.x+Math.cos(a)*r,b.y+rnd(4),b.z+Math.sin(a)*r,rnd(6,12),Math.cos(a)*rnd(3,9),rnd(1,5),Math.sin(a)*rnd(3,9))}for(let i=0;i<20;i++)FX.chunk(b.x+rnd(-8,8),rnd(b.y+4,b.top),b.z+rnd(-8,8),rnd(3,10),rnd(2,10));if(FX.near(b.x,b.z))G.shake=Math.min(1,G.shake+.35);if(b.name)this.say(-1,`${b.name}: destruido`,'bad',b.x,b.z);G.decal(b.x,b.z,b.r*1.8,b.r*1.8,0,.12,.9);
   for(let i=0;i<City.bid.length;i++)if(City.bid[i]===b.id)City.hgt[i]=b.y+5;Scene.addRubble(b)}},
 blast(x,y,z,r,D,src,team,sz,o={}){FX.boom(x,y,z,sz??r*.8,o);for(const u of S.units){if(u.dead)continue;if(!o.ff&&u.t===team&&src)continue;const cy=u.d.cls==='air'?Math.abs(u.y-y):0;if(cy>10)continue;const d=Math.max(0,hyp(u.x-x,u.z-z)-u.d.rad*.7);if(d<r){const k=(1-d/r*.75)*(o.ff&&u.t===team?.5:1);const v=D[u.d.cls];if(v)this.hurt(u,v*k,src,null,true)}}
  if(D.est&&y<gh(x,z)+40){const c=City.cell(x,z);const hit=new Set();for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const q=City.cell(x+i*r*.4,z+j*r*.4);if(q>=0&&City.bid[q])hit.add(City.bid[q])}for(const id of hit){const b=City.blds[id];if(y<b.top+3)this.bldHurt(b,D.est*(c>=0&&City.bid[c]===id?1:.4))}}
  if(r>3&&y<gh(x,z)+3){G.decal(x,z,r*.75,r*.75,rnd(6),.55,.35);Scene.hitProps(x,z,r)}},

 /* ---- disparo ---- */
 muzzle(u,i=0){const M=this.mdl(u),w=u.d.w[i];if(u.inB){const b=City.blds[u.inB],a=u.tu+u.h,n=Math.max(4,b.r*.62);return{x:b.x+Math.sin(a)*n,y:u.y,z:b.z+Math.cos(a)*n}}if(u.men){const m=u.men[Math.random()*u.men.length|0];return{x:m.x+Math.sin(m.h)*.9,y:gh(m.x,m.z)+2,z:m.z+Math.cos(m.h)*.9}}
  if(u.d.cls==='air'){const s=(u.mzi=(u.mzi||0)+1)%2?1:-1,c=Math.cos(u.h),q=Math.sin(u.h);return w&&w.k==='auto'?{x:u.x+q*4.5,y:u.y-1.2,z:u.z+c*4.5}:{x:u.x+c*s*2+q*1.4,y:u.y-.7,z:u.z-q*s*2+c*1.4}}
  const a=u.h+(u.tu||0),s=M.s,l=((w?.mg)?1.4:(M.mz||1)+(M.g?.[2]||0))*s,ty=(M.t[1]+(M.g?.[1]||.9)+(w?.mg?.5:0))*s,el=u.el||0;let ox=0;if(M.mzs&&!w?.mg)ox=M.mzs[(u.mzi=(u.mzi||0)+1)%M.mzs.length][0]*s;const tx=u.x+Math.sin(u.h)*M.t[2]*s,tz=u.z+Math.cos(u.h)*M.t[2]*s;return{x:tx+Math.sin(a)*l*Math.cos(el)+Math.cos(a)*ox,y:u.y+ty+Math.sin(el)*l,z:tz+Math.cos(a)*l*Math.cos(el)-Math.sin(a)*ox}},
 fire(u,i,tg){const w=u.d.w[i],m=this.muzzle(u,i),ty=tg.y+(tg.d.cls==='air'?0:1.5),dm=1+u.rk*.12;u.shot=S.t;delete u.buff.camo;if(S.over)return;const d=hyp(tg.x-u.x,tg.z-u.z),vis=this.sees(S.me,u);
  if(w.k==='mg'||w.k==='rifle'||w.k==='auto'||w.k==='snipe'){const a=w.k==='auto',hit=Math.random()<clamp(1.05-d/w.rg*.45,.3,1)*(tg.v>6?.8:1);const sp=hit?.6:3.4;const n=u.men?Math.ceil(u.hp/u.max*u.d.men):1,p={x:tg.x+rnd(-sp,sp),y:ty+rnd(-sp,sp)*.3,z:tg.z+rnd(-sp,sp)};
    if(vis){const big=a?1:0;FX.tracer(m,p,a?.16:.07,u.t?[1.5,3,1.2]:[3.4,1.5,.6]);FX.flash(m.x,m.y,m.z,a?2:1.1,.05);if(Math.random()<.5)FX.spark(p.x,p.y,p.z,2);if(a&&tg.d.cls!=='air')FX.puff(p.x,p.y,p.z,1);AU.play(w.k,u.x,u.z)}
    if(hit){this.hurt(tg,(w.d[tg.d.cls]||0)*dm*(w.k==='rifle'?n/u.d.men:1),u,u)}else if(tg.inB)this.bldHurt(City.blds[tg.inB],a?5:0);if(tg.inB&&hit&&w.d.est)this.bldHurt(City.blds[tg.inB],w.d.est);u.rec=Math.max(u.rec,a?.25:0)}
  else if(w.k==='shell'){this.shell(u,m,tg,w.d,w.spl,dm);u.rec=1}
  else if(w.k==='missile')this.missile(u,m,tg,w.d,w.spl,dm);
  else if(w.k==='arty'){this.arty(u,m,tg.x+rnd(-7,7)+(tg.vx||0),tg.z+rnd(-7,7),w.d,w.spl,dm);u.rec=1}},
 shell(u,m,tg,D,spl,dm=1,o={}){const d=hyp(tg.x-m.x,tg.z-m.z),v=230,hit=Math.random()<(tg.v>7?.78:.93)||o.sure,e=hit?.5:4;const lead=d/v;FX.flash(m.x,m.y,m.z,7,.09,[4,2.4,1.1]);FX.muzzle(m,u);AU.play('cannon',u.x,u.z);const tx=tg.x+Math.sin(tg.h||0)*(tg.v||0)*lead+rnd(-e,e),tz=tg.z+Math.cos(tg.h||0)*(tg.v||0)*lead+rnd(-e,e);S.proj.push({k:'shell',x:m.x,y:m.y,z:m.z,tx,ty:(tg.d&&tg.inB?tg.y:tg.y+1.4),tz,v,D,spl,dm,u,tg:hit&&tg.id?tg:null,vb:tg.inB,o})},
 missile(u,m,tg,D,spl,dm=1,o={}){FX.flash(m.x,m.y,m.z,4,.12);FX.puff(m.x,m.y,m.z,3);AU.play('missile',u.x,u.z);const a=Math.atan2(tg.x-m.x,tg.z-m.z);S.proj.push({k:'mis',x:m.x,y:m.y,z:m.z,h:a+rnd(-.2,.2),p:o.top?-1.1:u.men?-.25:0,v:40,vm:tg.d.cls==='air'?135:95,tg,D,spl,dm,u,t:0,o,top:o.top})},
 arty(u,m,tx,tz,D,spl,dm=1,o={}){const ty=gh(tx,tz),d=hyp(tx-m.x,tz-m.z),T=o.T||(2.2+d/170);FX.flash(m.x,m.y,m.z,9,.1,[4,2.4,1.1]);FX.muzzle(m,u);AU.play('arty',u.x,u.z);S.proj.push({k:'arc',x:m.x,y:m.y,z:m.z,x0:m.x,y0:m.y,z0:m.z,tx,ty,tz,T,t:0,H:30+d*.32,D,spl,dm,u,team:u.t,o})},
 incoming(x,z,D,spl,team,src,o={}){S.proj.push({k:'fall',x:x-26,y:gh(x,z)+190,z:z+14,tx:x,ty:gh(x,z),tz:z,v:170,D,spl,dm:1,u:src,team,o})},
 ability(u,i,x,z,tg){const k=u.d.ab[i],a=AB[k];if(!a||u.dead||u.ab[i]>0)return false;const T=S.t;if(a.t!=='s'){const px=tg?tg.x:x,pz=tg?tg.z:z,d=hyp(px-u.x,pz-u.z);if(a.t==='u'&&(!tg||tg.dead))return false;if(a.air&&tg.d.cls!=='air')return false;if(!a.air&&a.t==='u'&&tg.d.cls==='air'&&k!=='salvo'&&k!=='tow')return false;if(d>a.rg||(a.t==='u'&&!this.los(u,tg))){u.o={k:'cast',i,x:px,z:pz,u:tg};this.go(u,px,pz);return true}u.tu=u.inB||u.men?0:angDiff(u.h,Math.atan2(px-u.x,pz-u.z));if(u.men||u.d.cls==='air')u.h=Math.atan2(px-u.x,pz-u.z)}
  u.ab[i]=a.cd;u.shot=k==='camo'||a.t==='s'?u.shot:T;const m=a.t==='s'?null:this.muzzle(u,0),V={d:{cls:'x'},x,z,y:gh(x??0,z??0),v:0};const bc=x!==undefined?City.cell(x,z):-1;if(bc>=0&&City.bid[bc]){V.inB=City.bid[bc];V.y+=4}
  switch(k){case'apfs':this.shell(u,m,tg,{inf:20,lig:430,pes:470,est:60},1.5,1,{sure:1});u.rec=1.4;break;case'he':this.shell(u,m,V,{inf:210,lig:130,pes:50,est:420},9,1,{sure:1});u.rec=1.2;break;case'tow':this.missile(u,m,tg,{inf:40,lig:380,pes:400,air:300,est:90},2.5);break;
   case'gren':for(let j=0;j<5;j++)this.later(j*.22,()=>this.arty(u,this.muzzle(u,0),x+rnd(-5,5),z+rnd(-5,5),{inf:75,lig:55,pes:18,est:60},6,1,{T:1.3,sm:1}));break;
   case'top':this.missile(u,m,tg,{inf:30,lig:480,pes:620,est:80},2.5,1,{top:1});break;case'c4':this.arty(u,m,x,z,{inf:190,lig:240,pes:200,est:1700},11,1,{T:1.8});break;
   case'salvo':for(let j=0;j<4;j++)this.later(j*.35,()=>!u.dead&&!tg.dead&&this.missile(u,this.muzzle(u,0),tg,{inf:30,lig:170,pes:200,air:90,est:110},2.5));break;
   case'rafaga':for(let j=0;j<3;j++)this.later(j*.3,()=>!u.dead&&!tg.dead&&this.missile(u,this.muzzle(u,0),tg,{air:200},3));break;
   case'barrera':for(let j=0;j<6;j++)this.later(j*.55,()=>!u.dead&&(u.rec=1,this.arty(u,this.muzzle(u,0),x+rnd(-20,20),z+rnd(-20,20),{inf:160,lig:140,pes:100,est:220},12)));break;
   case'fumig':this.arty(u,m,x,z,{},0,1,{smoke:1});break;case'emer':for(const v of S.units)if(!v.dead&&v.t===u.t&&v.d.cls!=='inf'&&hyp(v.x-u.x,v.z-u.z)<34){v.hp=Math.min(v.max,v.hp+v.max*.4);FX.heal(v)}break;
   case'sens':S.reveal.push({x:u.x,z:u.z,r:230,t:12,team:u.t,u});FX.ring(u.x,u.y-20,u.z,120,[.4,.9,1.2]);break;
   case'humo':this.smoke(u.x+Math.sin(u.h+u.tu)*7,u.z+Math.cos(u.h+u.tu)*7,16);u.buff.jam=T+5;break;case'beng':u.buff.jam=T+5;for(let j=0;j<10;j++)this.later(j*.12,()=>FX.flare(u));break;case'sprint':u.buff.sprint=T+8;break;case'camo':u.buff.camo=T+18;break}
  if(u.t===S.me)AU.beep('ability');return true},
 smoke(x,z,r){S.smoke.push({x,z,y:gh(x,z),r,t:15});for(let i=0;i<26;i++){const a=rnd(TAU),q=rnd(r);FX.screen(x+Math.cos(a)*q,gh(x,z)+rnd(1,5),z+Math.sin(a)*q,rnd(6,9))}AU.play('puff',x,z)},
 later(t,f){S.strikes.push({t,f})},

 /* ---- refuerzos ---- */
 price(t,k){const P=S.P[t],d=DEF[k];return d.r===P.role?d.cost:Math.round(d.cost*1.4/10)*10},
 army(t){let n=S.P[t].cart.length;for(const u of S.units)if(u.t===t&&!u.dead&&!u.d.stat)n++;for(const d of S.drops)if(d.t===t)n++;return n},
 canBuy(t,k){const P=S.P[t],d=DEF[k];return this.army(t)<MAXU&&!(d.hv&&d.r!==P.role)&&P.rp>=this.price(t,k)&&P.cart.length<8},
 buy(t,k){if(!this.canBuy(t,k))return false;const P=S.P[t],c=this.price(t,k);P.rp-=c;P.cart.push({k,c});P.cartT=4;return true},
 unbuy(t,i){const P=S.P[t],q=P.cart.splice(i,1)[0];if(q)P.rp+=q.c},
 inBase(t,x,z){if(hyp(x-BASE[t][0],z-BASE[t][1])<BR)return true;return S.zones.some(q=>q.own===t&&q.hold>10&&hyp(x-q.x,z-q.z)<34)},
 dispatch(t){const P=S.P[t];if(!P.cart.length)return;const L=P.cart.splice(0),x=P.drop[0],z=P.drop[1];if(t===S.me)this.say(t,`Transporte en camino: ${P.tech.log?7:10} s`,'',x,z);const dir=t?1:-1,F=P.tech.log?3:0;S.planes.push({m:SIDE[t].k+'_cargo',x,z:z-dir*600,y:95,h:t?0:Math.PI,v:F?88:60,t:0,life:20});
  L.forEach((q,i)=>{const tx=x+((i%4)-1.5)*13+rnd(-2,2),tz=z+((i/4|0)-.5)*13;if(DEF[q.k].cls==='air')this.later(9-F+i*.5,()=>{const u=this.spawn(q.k,t,tx,z-dir*70,{y:38});this.order([u],'move',tx,tz);this.arrive(u)});else this.later(9.2-F+i*.28,()=>S.drops.push({k:q.k,t,x:tx,z:tz,y:92,team:t}))})},
 arrive(u){if(u.t===S.me){VO.say('ready',u)}if(u.t===S.me)this.say(u.t,`${u.name} listo`,'good',u.x,u.z)},

 /* ---- apoyo táctico ---- */
 aid(t,k,x,z,a=0){const P=S.P[t],A=AID[k];if(P.ap<A.c||P.lv<A.lv||P.aidCd[k]>0||S.over)return false;P.ap-=A.c;P.aidCd[k]=A.cd;P.st.aid++;const src={t,xp:0,rk:0,max:1,hp:1,d:{},x,z,men:1};const foe=t!==S.me;if(foe&&!['uav','fix','para'].includes(k))this.say(-1,`¡Alerta! ${A.n} enemigo`,'bad',x,z);if(!foe)this.say(t,`${A.n}: en camino`,'',x,z);
  const T=t?1:-1,d=[Math.sin(a),Math.cos(a)];const mark=(tt)=>S.marks.push({x,z,r:A.r,t:tt,max:tt,team:t,a,line:A.line});
  switch(k){case'uav':S.reveal.push({x,z,r:A.r*1.35,t:25,team:t});break;
   case'fix':for(let i=0;i<8;i++)this.later(i*.8,()=>{for(const u of S.units)if(!u.dead&&u.t===t&&hyp(u.x-x,u.z-z)<A.r){u.hp=Math.min(u.max,u.hp+u.max*.075);FX.heal(u)}});break;
   case'prec':mark(3.4);this.later(2.4,()=>this.incoming(x,z,{inf:320,lig:560,pes:480,est:700,air:0},A.r,t,src));break;
   case'para':mark(6);S.planes.push({m:SIDE[t].k+'_cargo',x,z:z+T*-420*-1,y:100,h:t?0:Math.PI,v:70,t:0,life:14});S.planes.at(-1).z=z-(t?1:-1)*420;for(let i=0;i<2;i++)this.later(6+i*.4,()=>{const q=this.free(x+(i?7:-7),z,false);S.drops.push({k:'rif',t,x:q[0],z:q[1],y:85,team:t})});break;
   case'cas':{mark(4.2);S.planes.push({m:SIDE[t].k+'_cas',x:x-d[0]*420,z:z-d[1]*420,y:62,h:a,v:115,t:0,life:9,dive:1,jet:1});AU.later(1500,()=>AU.play('jet',x,z));for(let i=0;i<22;i++)this.later(2.7+i*.055,()=>{const q=(i/22-.5)*A.r*2,X=x+d[0]*q+rnd(-4,4),Z=z+d[1]*q+rnd(-4,4);this.blast(X,gh(X,Z)+.3,Z,5,{inf:70,lig:120,pes:105,est:35},src,t,2.6,{ff:1});FX.tracer({x:X-d[0]*70,y:46,z:Z-d[1]*70},{x:X,y:gh(X,Z),z:Z},.22,[3.4,1.8,.7]);if(i%7===0)AU.play('brrt',x,z)});for(let i=0;i<6;i++)this.later(3.3+i*.09,()=>{const q=(i/6-.5)*A.r*1.8,X=x+d[0]*q+rnd(-6,6),Z=z+d[1]*q+rnd(-6,6);this.blast(X,gh(X,Z)+.3,Z,8,{inf:90,lig:150,pes:140,est:120},src,t,6,{ff:1})});break}
   case'bar':mark(12);for(let i=0;i<18;i++)this.later(3+i*.48+rnd(.2),()=>{const g=rnd(TAU),r=Math.sqrt(rnd())*A.r;this.incoming(x+Math.cos(g)*r,z+Math.sin(g)*r,{inf:170,lig:190,pes:140,est:260},12,t,src,{ff:1})});break;
   case'bun':mark(5);S.planes.push({m:SIDE[t].k+'_cas',x,z:z-(t?1:-1)*480,y:110,h:t?0:Math.PI,v:110,t:0,life:9,jet:1});this.later(3.2,()=>{const c=City.cell(x,z),top=c>=0&&City.hgt[c]>0?City.hgt[c]:gh(x,z);S.proj.push({k:'bomb',x:x-6,y:top+130,z,tx:x,ty:Math.min(top,gh(x,z)+8),tz:z,v:75,D:{inf:420,lig:620,pes:560,est:6000},spl:A.r,dm:1,u:src,team:t,o:{ff:1}})});break;
   case'carp':{mark(9);S.planes.push({m:SIDE[t].k+'_bomb',x:x-d[0]*620,z:z-d[1]*620,y:125,h:a,v:88,t:0,life:15,jet:1});AU.later(2500,()=>AU.play('jet',x,z));for(let i=0;i<24;i++)this.later(6+i*.085,()=>{const q=(i/23-.5)*A.r*2,X=x+d[0]*q+rnd(-9,9),Z=z+d[1]*q+rnd(-9,9);S.proj.push({k:'bomb',x:X-d[0]*30,y:112,z:Z-d[1]*30,tx:X,ty:gh(X,Z),tz:Z,v:70,D:{inf:260,lig:330,pes:290,est:620},spl:14,dm:1,u:src,team:t,o:{ff:1}})});break}
   case'thb':mark(8);AU.beep('siren');this.later(6.2,()=>!this.abm(t,x,z)&&S.proj.push({k:'bomb',big:1,x:x+80,y:300,z:z-60,tx:x,ty:gh(x,z)+2,tz:z,v:190,D:{inf:900,lig:1300,pes:1250,air:500,est:7000},spl:A.r,dm:1,u:src,team:t,o:{ff:1,mega:1}}));break;
   case'nuk':mark(16);S.marks.at(-1).nuke=1;AU.beep('siren');for(const s of[4,8,12])this.later(s,()=>AU.beep('siren'));VO.say(foe?'nukeIn':'nukeOut');this.later(13.6,()=>{if(!this.abm(t,x,z))S.proj.push({k:'bomb',big:1,x:x+140,y:640,z:z-90,tx:x,ty:gh(x,z)+6,tz:z,v:200,D:{},spl:1,dm:1,u:src,team:t,o:{nuke:1}})});break}
  return true},

 abm(t,x,z){const D=S.P[1-t];if(!D.tech.abm||D.abm>0)return false;D.abm=150;FX.boom(x+20,150,z-12,16);FX.light(x,150,z,260,[1,.85,.6],16,.8);AU.play('bomb',x,z);this.say(-1,`${SIDE[1-t].s} intercepta el misil`,1-t===S.me?'good':'bad',x,z);return true},
 nuke(p){const x=p.tx,z=p.tz;S.nukes.push({x,z,t:0,r:0,src:p.u});S.rad.push({x,z,r:62,t:55});G.flash=[7,6.4,5.6];G.shake=1.7;if(UI.playing)Cam.look(x,z);FX.light(x,30,z,520,[1,.82,.6],60,4);AU.play('nuke',x,z);G.decal(x,z,95,95,rnd(6),.95,.5);G.decal(x,z,60,60,rnd(6),.9,.6)},
 nukeStep(n,dt){const r0=n.r;n.t+=dt;n.r=Math.min(170,n.r+dt*(n.r<60?150:62));if(r0<170){for(const u of S.units){if(u.dead)continue;const d=hyp(u.x-n.x,u.z-n.z);if(d>r0&&d<=n.r){const m=d<78?9000:d<110?lerp(1500,500,(d-78)/32):lerp(380,60,(d-110)/60);this.hurt(u,m,u.t===n.src.t?null:n.src,null,true)}}
   for(const b of City.blds)if(b&&!b.dead){const d=hyp(b.x-n.x,b.z-n.z);if(d>r0&&d<=n.r)this.bldHurt(b,d<98?1e6:b.max*lerp(.75,.2,(d-98)/72))}if(r0<135)Scene.hitProps(n.x,n.z,Math.max(6,n.r*1.05))}FX.mush(n,dt);return n.t<40},
 /* ---- bucle ---- */
 step(dt){S.t+=dt;const T=S.t;if(!S.over){
  for(const P of S.P){const lose=Math.max(0,P.t?S.dom:-S.dom);P.inc=(6+1.5*S.zones.filter(z=>z.own===P.t).length)*(1+lose*.9)*P.mul*(P.tech.log?1.25:1);if(P.rp<9000)P.rp+=P.inc*dt;const c=Math.min(P.pend,dt*30*P.mul*(1+lose*.6)*(P.tech.log?1.25:1));P.pend-=c;P.rp+=c;P.ap+=dt*.12*P.mul;P.abm=Math.max(0,P.abm-dt);if(P.res){P.res.t-=dt;if(P.res.t<=0){const k=P.res.k,T=TECH[k];P.res=null;P.tech[k]=1;if(T.up)P.lv=T.up;this.say(P.t,`Desarrollo completado: ${T.n}`,'good');if(P.t===S.me){AU.beep('cap');VO.say('tech')}else if(T.up>=4)this.say(-1,`Inteligencia: ${SIDE[P.t].s} alcanza el nivel ${T.up}`,'bad')}}for(const k in P.aidCd)P.aidCd[k]=Math.max(0,P.aidCd[k]-dt);if(P.cart.length){P.cartT-=dt;if(P.cartT<=0)this.dispatch(P.t)}}
  this.capture(dt)}
  for(let i=S.strikes.length-1;i>=0;i--){const s=S.strikes[i];s.t-=dt;if(s.t<=0){S.strikes.splice(i,1);s.f()}}
  for(const L of[S.smoke,S.reveal,S.marks]){for(let i=L.length-1;i>=0;i--){L[i].t-=dt;if(L[i].u&&!L[i].u.dead){L[i].x=L[i].u.x;L[i].z=L[i].u.z}if(L[i].t<=0)L.splice(i,1)}}
  S.nukes=S.nukes.filter(n=>this.nukeStep(n,dt));for(let i=S.rad.length-1;i>=0;i--){const r=S.rad[i];r.t-=dt;if(r.t<=0){S.rad.splice(i,1);continue}for(const u of S.units)if(!u.dead&&u.d.cls!=='air'&&hyp(u.x-r.x,u.z-r.z)<r.r)this.hurt(u,u.max*dt*(u.d.cls==='inf'?.05:.016),null,null,true)}
  for(let n=0;n<3&&S.paths.length;n++){const u=S.paths.shift();u.q=0;if(u.dead||!u.want||u.inB)continue;u.path=this.astar(u.x,u.z,u.want[0],u.want[1],u.d.cls!=='inf');u.pi=0;u.stk=0}
  S.vis-=dt;if(S.vis<=0){S.vis=.22;this.vision()}
  for(const u of S.units)if(!u.dead)this.unit(u,dt);this.separate(dt);S.units=S.units.filter(u=>!u.dead);
  this.projs(dt);
  for(let i=S.drops.length-1;i>=0;i--){const d=S.drops[i],g=gh(d.x,d.z);d.y-=dt*(d.y>g+45?32:15);if(d.y<=g){S.drops.splice(i,1);FX.dust(d.x,g+.5,d.z,5,0,1,0);const u=this.spawn(d.k,d.t,d.x,d.z);this.arrive(u);const P=S.P[d.t];if(d.t!==S.me&&this.onDrop)this.onDrop(u)}}
  for(let i=S.planes.length-1;i>=0;i--){const p=S.planes[i];p.t+=dt;p.x+=Math.sin(p.h)*p.v*dt;p.z+=Math.cos(p.h)*p.v*dt;if(p.dive)p.y=38+Math.min(60,Math.abs(p.t-3.6)**2*4);if(p.t>p.life)S.planes.splice(i,1)}
  for(const b of City.blds)if(b&&b.dt&&b.dt<1){b.dt=Math.min(1,b.dt+dt/2.6);G.setBld(b.id,b.dt)}
  for(let i=S.fires.length-1;i>=0;i--){const f=S.fires[i];f.t-=dt;if(f.t<=0||(f.b&&f.b.dead&&f.y>f.b.y+6&&(f.y=f.b.y+4,false))){S.fires.splice(i,1);continue}f.c=(f.c||0)-dt;if(f.c<=0){f.c=.16;FX.fire(f.x,f.y,f.z,f.s*clamp(f.t/8,.3,1))}}},
 capture(dt){for(const z of S.zones){let all=z.c[0].own;for(const c of z.c){const n=[0,0];for(const u of S.units)if(!u.dead&&u.d.cls!=='air'&&!u.d.stat&&!u.inB&&hyp(u.x-c.x,u.z-c.z)<CR)n[u.t]++;c.n=n;for(let t=0;t<2;t++){if(n[t]&&!n[1-t]){const r=dt*.11*Math.min(3,n[t])**.6;if(c.p[1-t]>0){c.p[1-t]=Math.max(0,c.p[1-t]-r*1.4);if(c.p[1-t]<=0&&c.own===1-t){c.own=-1;if(c.fort&&!c.fort.dead){c.fort.hp=0;this.kill(c.fort)}c.fort=null;c.ft=0;this.say(1-t,`Perdemos un perímetro en ${z.n}`,'bad',c.x,c.z)}}else if(c.p[t]<1){c.p[t]=Math.min(1,c.p[t]+r);if(c.p[t]>=1&&c.own!==t){c.own=t;S.P[t].ap+=4*S.P[t].mul}}}
      else if(!n[0]&&!n[1]&&c.own!==t&&c.p[t]>0)c.p[t]=Math.max(0,c.p[t]-dt*.03);else if(!n[0]&&!n[1]&&c.own===t)c.p[t]=Math.min(1,c.p[t]+dt*.05)}
     if(c.own>=0){c.ft+=dt;if(c.fort&&c.fort.dead){c.fort=null;c.ft=Math.min(c.ft,-25)}if(!c.fort&&c.ft>30){const q=this.free(c.x+(c.x<z.x?-6:6),c.z+(c.own?6:-6));c.fort=this.spawn('nest',c.own,...q,{h:BH[c.own]});}else if(c.fort&&c.fort.k==='nest'&&c.ft>85){const f=c.fort;f.dead=true;c.fort=this.spawn('atn',c.own,f.x,f.z,{h:f.h})}}if(c.own!==all)all=-1}
    if(all!==z.own){const o=z.own;z.own=all;z.hold=0;if(all>=0){S.P[all].ap+=8*S.P[all].mul;S.P[all].st.cap++;this.say(-1,all===S.me?`${z.n} es nuestra`:`${SIDE[all].s} toma ${z.n}`,all===S.me?'good':'bad',z.x,z.z);AU.beep(all===S.me?'cap':'lost');VO.say(all===S.me?'cap':'lost')}else if(o===S.me)this.say(S.me,`${z.n} deja de estar bajo control`,'bad',z.x,z.z)}if(z.own>=0)z.hold+=dt}
  const a=S.zones.filter(z=>z.own===US).length,b=S.zones.filter(z=>z.own===RU).length;S.dom=clamp(S.dom+(a-b)*dt*.0007,-1,1);S.rate=a-b;
  if(S.dom>=1||S.dom<=-1||S.t>=S.limit){S.over={w:S.dom>0?US:S.dom<0?RU:-1,time:S.t>=S.limit};UI.end()}},
 score(u,w,tg,d){const v=w.d[tg.d.cls]||0;if(v<=0)return 0;let s=v/w.cd/Math.max(40,tg.hp)*(1.5-d/w.rg*.6);if(tg.d.cls==='pes'&&v>100)s*=1.4;if(tg===u.tg)s*=1.35;return s},
 pick(u){const w=u.d.w[0];if(!w)return null;let b=null,m=0;for(const e of S.units){if(e.dead||e.t===u.t||!this.sees(u.t,e))continue;const d=hyp(e.x-u.x,e.z-u.z);let s=0;for(const q of u.d.w)if(d<q.rg&&d>(q.min||0))s=Math.max(s,this.score(u,q,e,d));if(s>m&&(w.k==='arty'||this.los(u,e))){m=s;b=e}}return b},
 unit(u,dt){const d=u.d,T=S.t,air=d.cls==='air',inf=d.cls==='inf';for(let i=0;i<u.ab.length;i++)u.ab[i]=Math.max(0,u.ab[i]-dt);for(let i=0;i<u.cd.length;i++)u.cd[i]-=dt;u.rec=Math.max(0,u.rec-dt*2.4);u.flash=Math.max(0,u.flash-dt*2);
  if(u.k==='rep'){for(const v of S.units)if(v!==u&&!v.dead&&v.t===u.t&&v.d.cls!=='inf'&&v.hp<v.max&&hyp(v.x-u.x,v.z-u.z)<24){v.hp=Math.min(v.max,v.hp+dt*v.max*.022);if(v.t===S.me)S.P[u.t].ap+=dt*.03;if(Math.random()<dt*6)FX.spark(v.x+rnd(-1.5,1.5),v.y+rnd(1,3),v.z+rnd(-1.5,1.5),1)}}
  if(!d.stat&&T-(u.hit||-99)>8&&hyp(u.x-BASE[u.t][0],u.z-BASE[u.t][1])<BR+10)u.hp=Math.min(u.max,u.hp+dt*u.max*.02);if(inf&&T-(u.hit||-99)>12)u.hp=Math.min(u.max,u.hp+dt*u.max*.008);
  // orden actual
  const o=u.o;let mv=true;if(o.k==='attack'){const e=o.u;if(e.dead||!this.sees(u.t,e)&&(o.lost=(o.lost||0)+dt)>4){u.o={k:'idle'};this.stop(u);u.tg=null}else{if(this.sees(u.t,e))o.lost=0;u.tg=e;const D=hyp(e.x-u.x,e.z-u.z),w=d.w.find(w=>w.d[e.d.cls]);const ok=w&&D<w.rg*.93&&D>=(w.min||0)&&(w.k==='arty'||this.los(u,e));if(ok)this.stop(u);else if((u.rt=(u.rt||0)-dt)<=0){u.rt=1.4;this.go(u,e.x,e.z)}}}
  else if(o.k==='follow'){if(o.u.dead)u.o={k:'idle'};else if((u.rt=(u.rt||0)-dt)<=0){u.rt=1.2;if(hyp(o.u.x-u.x,o.u.z-u.z)>16)this.go(u,o.u.x,o.u.z);else this.stop(u)}}
  else if(o.k==='cast'){const a=AB[d.ab[o.i]];if(o.u&&(o.u.dead||!this.sees(u.t,o.u))){u.o={k:'idle'};this.stop(u)}else{const x=o.u?o.u.x:o.x,z=o.u?o.u.z:o.z;if(hyp(x-u.x,z-u.z)<a.rg*.95&&(!o.u||this.los(u,o.u))){this.stop(u);u.o={k:'idle'};this.ability(u,o.i,x,z,o.u)}}}
  else if(o.k==='raze'){if(o.b&&o.b.dead){u.o={k:'idle'};this.stop(u);u.tg=null}else{const w=d.w.find(w=>w.d.est),D=hyp(o.x-u.x,o.z-u.z);if(!o.v||(o.vt=(o.vt||0)-dt)<=0){o.vt=.8;o.v=this.aimAt(u,o);o.ok=D<w.rg*.92&&D>=(w.min||0)&&(w.k==='arty'||this.los(u,o.v))}if(o.ok){this.stop(u);u.tg=o.v;u.lk=true}else{u.tg=null;if((u.rt=(u.rt||0)-dt)<=0){u.rt=2;this.go(u,o.x,o.z)}}}}
  else if(o.k==='enter'&&!u.q&&hyp(o.x-u.x,o.z-u.z)<5){this.enter(u,o.b);return}
  else if((o.k==='move'||o.k==='amove')&&!u.path&&!u.q&&!u.want)u.o={k:'idle'};
  // objetivo
  u.pt=(u.pt||rnd(.4))-dt;if(u.pt<=0){u.pt=.35;if(o.k!=='attack'&&o.k!=='raze'){u.tg=this.pick(u);if(!u.tg&&o.k==='idle'&&T-(u.hit||-9)<1&&false)0}u.alt=null;if(u.tg&&d.w.length>1){const D=hyp(u.tg.x-u.x,u.tg.z-u.z);if(!(d.w[1].d[u.tg.d.cls]&&D<d.w[1].rg))for(const e of S.units)if(!e.dead&&e.t!==u.t&&d.w[1].d[e.d.cls]>4&&this.sees(u.t,e)&&hyp(e.x-u.x,e.z-u.z)<d.w[1].rg&&this.los(u,e)){u.alt=e;break}}u.lk=u.tg?u.tg.ground||this.los(u,u.tg):false}
  const tg=u.tg&&!u.tg.dead?u.tg:null;let aim=null,halt=false;if(tg){const D=hyp(tg.x-u.x,tg.z-u.z),A=Math.atan2(tg.x-u.x,tg.z-u.z);aim=A;const w0=d.w[0];if((o.k==='amove')&&D<w0.rg*.9&&u.lk&&w0.d[tg.d.cls])halt=true;
    d.w.forEach((w,i)=>{if(u.cd[i]>0)return;let e=tg,q=D;if(i&&u.alt&&!u.alt.dead){e=u.alt;q=hyp(e.x-u.x,e.z-u.z)}if(!w.d[e.d.cls]||q>w.rg||q<(w.min||0)||!this.sees(u.t,e))return;if(w.k!=='arty'&&e===tg&&!u.lk)return;const al=air?Math.abs(angDiff(u.h,A))<.45:inf||(i&&w.mg)||Math.abs(angDiff(u.h+u.tu,A))<.1;if(!al)return;if(w.k==='arty'&&u.v>.5)return;if((w.k==='missile'&&inf||w.k==='snipe')&&u.v>1)return;u.cd[i]=w.cd*rnd(.9,1.1)*(1-u.rk*.05);this.fire(u,i,e)})}
  // torreta
  if(!inf&&!air){const want=aim===null?0:angDiff(u.h,aim);const k=angDiff(u.tu,want),r=dt*(d.stat?3:1.5);u.tu+=clamp(k,-r,r);const M=this.mdl(u);u.el=lerp(u.el,tg?(M.el&&u.k==='art'?.62:clamp(Math.atan2((tg.y-u.y),hyp(tg.x-u.x,tg.z-u.z)),-.08,1.1)):(M.el&&u.k==='rep'?.35:0),dt*3)}
  if(u.inB){if(aim!==null)u.h=aim;return}if(d.stat)return;
  // movimiento
  let sp=d.sp*(u.buff.sprint>T?2:1),dv=0,wh=null;const p=halt?null:u.path&&u.path[u.pi];if(p){const dx=p[0]-u.x,dz=p[1]-u.z,D=hyp(dx,dz),last=u.pi===u.path.length-1;wh=Math.atan2(dx,dz);if(D<(last?1.2:inf?1.5:4)||(last&&D<4&&u.stk>.8)){u.pi++;if(u.pi>=u.path.length){u.path=null;u.want=null}}dv=last?Math.min(sp,Math.max(1.5,D*(air?.9:1.6))):sp;
    // atasco
    u.stk=(u.stk||0)+dt;if(hyp(u.x-(u.sx||0),u.z-(u.sz||0))>1.2){u.sx=u.x;u.sz=u.z;u.stk=0}if(u.stk>2.5&&!air&&u.want){u.stk=0;u.tries=(u.tries||0)+1;if(u.tries>3){u.tries=0;this.stop(u)}else this.go(u,...u.want)}}
  if(air){const f=aim!==null?aim:wh;if(f!==null){const k=angDiff(u.h,f);u.h+=clamp(k,-d.tr*dt,d.tr*dt)}const vx=wh===null?0:Math.sin(wh)*dv,vz=wh===null?0:Math.cos(wh)*dv;u.ax=lerp(u.ax||0,vx,dt*1.3);u.az=lerp(u.az||0,vz,dt*1.3);u.x+=u.ax*dt;u.z+=u.az*dt;u.v=hyp(u.ax,u.az);const c=Math.cos(u.h),s=Math.sin(u.h);u.pit=lerp(u.pit,(u.ax*s+u.az*c)*.011,dt*3);u.roll=lerp(u.roll,-(u.ax*c-u.az*s)*.011,dt*3);{const L=12,c1=City.cell(u.x,u.z),c2=City.cell(u.x+(u.ax||0)*1.2,u.z+(u.az||0)*1.2);u.rf=Math.max(36,(c1>=0?City.hgt[c1]:0)-gh(u.x,u.z)+L,(c2>=0?City.hgt[c2]:0)-gh(u.x,u.z)+L)}u.y=lerp(u.y,gh(u.x,u.z)+u.rf+Math.sin(T*.8+u.id)*.8,dt*1.2);return}
  if(inf){u.v=lerp(u.v,p?dv:0,dt*6);if(wh!==null){const k=angDiff(u.h,wh);u.h+=clamp(k,-5*dt,5*dt)}else if(aim!==null)u.h+=clamp(angDiff(u.h,aim),-4*dt,4*dt);this.move(u,Math.sin(wh??u.h)*u.v*dt,Math.cos(wh??u.h)*u.v*dt,City.blocked);u.y=gh(u.x,u.z);const al=Math.ceil(u.hp/u.max*d.men),c=Math.cos(u.h),s=Math.sin(u.h);
    u.men.forEach((m,i)=>{if(i>=al){if(m.al!==false){m.al=false;S.deb.push({k:'man',t:0,life:9,x:m.x,y:gh(m.x,m.z),z:m.z,h:m.h,team:u.t})}return}if(m.al===false)m.al=true;let tx=u.x+m.ox*c+m.oz*s,tz=u.z-m.ox*s+m.oz*c;const cl=City.cell(tx,tz);if(cl>=0&&City.blocked[cl]){tx=u.x;tz=u.z}const dx=tx-m.x,dz=tz-m.z,D=hyp(dx,dz),v=D<.25?0:Math.min(sp*1.35,D*3);m.v=v;if(v){m.x+=dx/D*v*dt;m.z+=dz/D*v*dt;m.ph+=dt*v*1.7;m.h+=clamp(angDiff(m.h,Math.atan2(dx,dz)),-9*dt,9*dt)}else if(aim!==null)m.h+=clamp(angDiff(m.h,Math.atan2(tg.x-m.x,tg.z-m.z)),-6*dt,6*dt)});return}
  if(wh!==null){let k=angDiff(u.h,wh);let rv=1;if(Math.abs(k)>2.3&&u.path&&u.pi===u.path.length-1&&hyp(p[0]-u.x,p[1]-u.z)<24){rv=-1;k=angDiff(u.h,wh+Math.PI)}const r=d.tr*dt*(1.3-.3*Math.min(1,Math.abs(u.v)/8));u.h+=clamp(k,-r,r);dv*=Math.max(0,Math.cos(clamp(k*1.5,-1.57,1.57)))*rv}else if(aim!==null&&d.cls==='pes'&&u.v<.5&&o.k!=='hold'){const k=angDiff(u.h,aim);if(Math.abs(k)>.5)u.h+=clamp(k,-.4*dt,.4*dt)}
  u.v+=clamp(dv-u.v,-dt*14,dt*6.5);this.move(u,Math.sin(u.h)*u.v*dt,Math.cos(u.h)*u.v*dt,City.clear);u.scr+=u.v*dt*.5;
  const e=2.6,gy=gh(u.x,u.z),s=Math.sin(u.h),c=Math.cos(u.h);u.y=lerp(u.y,gy+.03,dt*12);u.pit=lerp(u.pit,Math.atan2(gh(u.x-s*e,u.z-c*e)-gh(u.x+s*e,u.z+c*e),2*e)-clamp(dv-u.v,-6,6)*.004,dt*7);u.roll=lerp(u.roll,Math.atan2(gh(u.x+c*e,u.z-s*e)-gh(u.x-c*e,u.z+s*e),2*e),dt*7);
  if(Math.abs(u.v)>2){u.dc=(u.dc||0)+Math.abs(u.v)*dt;if(u.dc>3.2){u.dc=0;if(this.sees(S.me,u)){FX.trail(u.x-s*4,gy+.4,u.z-c*4);const q=City.cell(u.x,u.z);for(const k of[-1.75,1.75])G.decal(u.x+c*k-s*1.5,u.z-s*k-c*1.5,.42,2.1,-u.h,City.cover[q]?.02:.07,City.cover[q]?.5:.05,1)}Scene.crush(u.x,u.z,2.9)}}},
 move(u,dx,dz,g){const f=(x,z)=>{const c=City.cell(x,z);return c>=0&&!g[c]};if(f(u.x+dx,u.z+dz)){u.x+=dx;u.z+=dz}else if(f(u.x+dx,u.z))u.x+=dx;else if(f(u.x,u.z+dz))u.z+=dz;else{const c=City.cell(u.x,u.z);if(c<0||g[c]){const q=this.free(u.x,u.z,g===City.clear);u.x=lerp(u.x,q[0],.15);u.z=lerp(u.z,q[1],.15)}else u.v*=.5}},
 separate(){const U=S.units;for(let i=0;i<U.length;i++){const a=U[i];if(a.inB||a.dead)continue;for(let j=i+1;j<U.length;j++){const b=U[j];if(b.inB||b.dead||(a.d.cls==='air')!==(b.d.cls==='air'))continue;const dx=b.x-a.x,dz=b.z-a.z,r=(a.d.rad+b.d.rad)*(a.d.cls==='air'?1.3:a.d.cls==='inf'||b.d.cls==='inf'?.75:.92),D=dx*dx+dz*dz;if(D<r*r){const d=Math.sqrt(D)||.01,k=(r-d)*.18,nx=dx/d||1,nz=dz/d;const wa=a.d.stat?0:b.d.stat?1:b.d.hp/(a.d.hp+b.d.hp),wb=1-wa;const mv=(u,s)=>{if(u.d.stat)return;if(u.d.cls==='air'){u.x+=nx*s;u.z+=nz*s}else this.move(u,nx*s,nz*s,u.d.cls==='inf'?City.blocked:City.clear)};mv(a,-k*wa);mv(b,k*wb);
      if(a.t===b.t&&!a.path&&b.path&&!a.d.stat&&a.o.k==='idle')mv(a,-k*.6)}}}},
 projs(dt){for(let i=S.proj.length-1;i>=0;i--){const p=S.proj[i];let hit=false;p.t=(p.t||0)+dt;
   if(p.k==='shell'||p.k==='fall'||p.k==='bomb'){const dx=p.tx-p.x,dy=p.ty-p.y,dz=p.tz-p.z,D=hyp(dx,dy,dz),s=p.v*dt;if(p.k==='bomb')p.v+=dt*50;if(D<=s){p.x=p.tx;p.y=p.ty;p.z=p.tz;hit=true}else{p.dx=dx/D;p.dy=dy/D;p.dz=dz/D;p.x+=p.dx*s;p.y+=p.dy*s;p.z+=p.dz*s;if(p.k==='shell'){const c=City.cell(p.x,p.z);if(c>=0&&City.hgt[c]>p.y&&City.bid[c]!==(p.tg?.inB||p.vb||0)&&City.bid[c]!==(p.u.inB||0)&&D>4)hit='wall'}}if(p.big)FX.puff(p.x,p.y,p.z,3)}
   else if(p.k==='mis'){const t=p.tg;if(t.buff&&t.buff.jam>S.t&&!p.jam){p.jam=1;if(Math.random()<.85){p.lost=1;p.lx=t.x+rnd(-14,14);p.lz=t.z+rnd(-14,14)}}const tx=p.lost?p.lx:t.x,tz=p.lost?p.lz:t.z,ty=p.lost?gh(tx,tz):t.y+(t.d.cls==='air'?0:1.4);const dx=tx-p.x,dz=tz-p.z,h=hyp(dx,dz),dy=ty-p.y;p.v=Math.min(p.vm,p.v+dt*130);p.h+=clamp(angDiff(p.h,Math.atan2(dx,dz)),-5*dt,5*dt);let wp=-Math.atan2(dy,h);if(p.top&&h>35&&p.t<4)wp=Math.min(wp,-.42);p.p+=clamp(wp-p.p,-4*dt,4*dt);const c=Math.cos(p.p);p.x+=Math.sin(p.h)*c*p.v*dt;p.z+=Math.cos(p.h)*c*p.v*dt;p.y+=-Math.sin(p.p)*p.v*dt;p.dx=Math.sin(p.h)*c;p.dy=-Math.sin(p.p);p.dz=Math.cos(p.h)*c;FX.smk(p.x,p.y,p.z);if(hyp(dx,dy,dz)<Math.max(3,p.v*dt*1.3)){hit=true;p.x=tx;p.y=ty;p.z=tz}else if(p.y<gh(p.x,p.z)||p.t>7)hit='wall'}
   else if(p.k==='arc'){const k=Math.min(1,p.t/p.T),nx=lerp(p.x0,p.tx,k),nz=lerp(p.z0,p.tz,k),ny=lerp(p.y0,p.ty,k)+p.H*4*k*(1-k)*(p.o.sm?.25:1);const D=hyp(nx-p.x,ny-p.y,nz-p.z)||1;p.dx=(nx-p.x)/D;p.dy=(ny-p.y)/D;p.dz=(nz-p.z)/D;p.x=nx;p.y=ny;p.z=nz;const c=City.cell(nx,nz);if(k>=1||(k>.5&&c>=0&&City.hgt[c]>ny))hit=true}
   if(hit){S.proj.splice(i,1);this.impact(p,hit)}}},
 impact(p,h){const dl=p.dm||1,D={};for(const k in p.D)D[k]=p.D[k]*dl;const te=p.team??p.u.t;if(p.o?.nuke){this.nuke(p);return}if(p.o?.smoke){this.smoke(p.tx,p.tz,20);return}
  if(p.k==='shell'||p.k==='mis'){const t=p.tg;AU.play('hit',p.x,p.z);if(h==='wall'){this.blast(p.x,p.y,p.z,Math.max(3,p.spl),{inf:(D.inf||0)*.5,est:D.est||60},p.u,te,3.2);return}if(t&&!t.dead&&!p.lost&&hyp(t.x-p.x,t.z-p.z)<7){this.hurt(t,D[t.d.cls]||0,p.u,p.top?null:p.u,p.top);if(t.inB)this.bldHurt(City.blds[t.inB],D.est||80);t.flash=.0;if(t.d.cls==='pes')FX.spark(p.x,p.y,p.z,14)}
   const e={...D};if(p.spl>5)this.blast(p.x,p.y,p.z,p.spl,e,p.u,te,p.spl*.8);else{FX.boom(p.x,p.y,p.z,3.4);for(const u of S.units)if(u!==t&&!u.dead&&u.t!==te&&hyp(u.x-p.x,u.z-p.z)<p.spl+u.d.rad*.4)this.hurt(u,(D[u.d.cls]||0)*.4,p.u);if(!t){const c=City.cell(p.x,p.z);if(c>=0&&City.bid[c])this.bldHurt(City.blds[City.bid[c]],D.est||0)}G.decal(p.x,p.z,2.6,2.6,rnd(6),.4,.15)}}
  else{this.blast(p.x,p.y+.2,p.z,p.spl,D,p.u,te,p.o?.mega?34:p.k==='bomb'?p.spl*.75:p.o?.sm?3.2:p.spl*.72,p.o||{});AU.play(p.o?.mega?'mega':p.k==='bomb'?'bomb':'boom',p.x,p.z)}}
};
