'use strict';
/* ===== Motor WebGL2 propio: sombras en cascada, HDR, MSAA, SSAO, bloom, partículas suaves ===== */
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const TAU=Math.PI*2, hyp=Math.hypot;
const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
function RNG(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);

/* matrices columna-mayor */
const M4={
  mul(a,b,o=new Float32Array(16)){for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
  persp(f,as,n,fa){const t=1/Math.tan(f/2),o=new Float32Array(16);o[0]=t/as;o[5]=t;o[10]=(fa+n)/(n-fa);o[11]=-1;o[14]=2*fa*n/(n-fa);return o},
  ortho(w,h,n,f){const o=new Float32Array(16);o[0]=1/w;o[5]=1/h;o[10]=-2/(f-n);o[14]=-(f+n)/(f-n);o[15]=1;return o},
  look(e,t,u){let zx=e[0]-t[0],zy=e[1]-t[1],zz=e[2]-t[2],l=hyp(zx,zy,zz);zx/=l;zy/=l;zz/=l;
    let xx=u[1]*zz-u[2]*zy,xy=u[2]*zx-u[0]*zz,xz=u[0]*zy-u[1]*zx;l=hyp(xx,xy,xz);xx/=l;xy/=l;xz/=l;
    const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
    return new Float32Array([xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*e[0]+xy*e[1]+xz*e[2]),-(yx*e[0]+yy*e[1]+yz*e[2]),-(zx*e[0]+zy*e[1]+zz*e[2]),1])},
  inv(m){const o=new Float32Array(16),a=Array.from(m),r=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
    for(let i=0;i<4;i++){let p=i;for(let j=i+1;j<4;j++)if(Math.abs(a[j*4+i])>Math.abs(a[p*4+i]))p=j;
      if(p!==i)for(let k=0;k<4;k++){let t=a[i*4+k];a[i*4+k]=a[p*4+k];a[p*4+k]=t;t=r[i*4+k];r[i*4+k]=r[p*4+k];r[p*4+k]=t}
      const d=1/a[i*4+i];for(let k=0;k<4;k++){a[i*4+k]*=d;r[i*4+k]*=d}
      for(let j=0;j<4;j++)if(j!==i){const f=a[j*4+i];for(let k=0;k<4;k++){a[j*4+k]-=f*a[i*4+k];r[j*4+k]-=f*r[i*4+k]}}}
    o.set(r);return o},
  id(){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])},
  /* yaw (sobre Y), pitch (X), roll (Z), escala */
  trs(x,y,z,yaw=0,pitch=0,roll=0,s=1,sy=s){const cy=Math.cos(yaw),syw=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll),o=new Float32Array(16);
    o[0]=(cy*cr+syw*sp*sr)*s;o[1]=cp*sr*s;o[2]=(-syw*cr+cy*sp*sr)*s;
    o[4]=(-cy*sr+syw*sp*cr)*sy;o[5]=cp*cr*sy;o[6]=(syw*sr+cy*sp*cr)*sy;
    o[8]=syw*cp*s;o[9]=-sp*s;o[10]=cy*cp*s;o[12]=x;o[13]=y;o[14]=z;o[15]=1;return o}
};

/* ---------- constructor de mallas ---------- */
const VF=12; // pos3 nrm3 uv2 capa,id,flag color
class MB{
  constructor(n=4096){this.f=new Float32Array(n*VF);this.u=new Uint32Array(this.f.buffer);this.n=0;this.ix=new Uint32Array(n*2);this.ni=0;this.m=null;
    this.L=0;this.id=0;this.fl=0;this.c=0xffffffff;this.min=[1e9,1e9,1e9];this.max=[-1e9,-1e9,-1e9];this.us=.25}
  set(L,c,fl=0){this.L=L;if(c!==undefined)this.col(c);this.fl=fl;return this}
  col(h){if(Array.isArray(h)){const q=v=>clamp(v*255|0,0,255);h=(q(h[0])<<16)|(q(h[1])<<8)|q(h[2])}this.c=(0xff000000|((h&255)<<16)|(h&0xff00)|(h>>16&255))>>>0;return this}
  v(x,y,z,nx,ny,nz,u,v){
    if((this.n+1)*VF>this.f.length){const f=new Float32Array(this.f.length*2);f.set(this.f);this.f=f;this.u=new Uint32Array(f.buffer)}
    const m=this.m;if(m){const a=m[0]*x+m[4]*y+m[8]*z+m[12],b=m[1]*x+m[5]*y+m[9]*z+m[13],c=m[2]*x+m[6]*y+m[10]*z+m[14];x=a;y=b;z=c;
      const d=m[0]*nx+m[4]*ny+m[8]*nz,e=m[1]*nx+m[5]*ny+m[9]*nz,g=m[2]*nx+m[6]*ny+m[10]*nz,l=hyp(d,e,g)||1;nx=d/l;ny=e/l;nz=g/l}
    const o=this.n*VF,f=this.f;f[o]=x;f[o+1]=y;f[o+2]=z;f[o+3]=nx;f[o+4]=ny;f[o+5]=nz;f[o+6]=u;f[o+7]=v;f[o+8]=this.L;f[o+9]=this.id;f[o+10]=this.fl;this.u[o+11]=this.c;
    const a=this.min,b=this.max;if(x<a[0])a[0]=x;if(y<a[1])a[1]=y;if(z<a[2])a[2]=z;if(x>b[0])b[0]=x;if(y>b[1])b[1]=y;if(z>b[2])b[2]=z;
    return this.n++}
  tri(a,b,c){if(this.ni+3>this.ix.length){const t=new Uint32Array(this.ix.length*2);t.set(this.ix);this.ix=t}this.ix[this.ni++]=a;this.ix[this.ni++]=b;this.ix[this.ni++]=c}
  /* cuadrilátero con normal explícita o hacia fuera del punto o */
  q(a,b,c,d,n,uv){
    if(!n||n.out){let ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
      if(ux*ux+uy*uy+uz*uz<1e-9){ux=d[0]-a[0];uy=d[1]-a[1];uz=d[2]-a[2]}
      let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=hyp(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
      if(n&&n.out){const o=n.out,cx=(a[0]+b[0]+c[0]+d[0])/4-o[0],cy=(a[1]+b[1]+c[1]+d[1])/4-o[1],cz=(a[2]+b[2]+c[2]+d[2])/4-o[2];if(nx*cx+ny*cy+nz*cz<0){nx=-nx;ny=-ny;nz=-nz}}
      n=[nx,ny,nz]}
    if(!uv){const s=this.us,w=hyp(b[0]-a[0],b[1]-a[1],b[2]-a[2])*s,h=hyp(d[0]-a[0],d[1]-a[1],d[2]-a[2])*s,o=(a[0]*.37+a[2]*.61+a[1]*.2)*s;uv=[o,o,o+w,o+h]}
    const i=this.v(...a,...n,uv[0],uv[1]);this.v(...b,...n,uv[2],uv[1]);this.v(...c,...n,uv[2],uv[3]);this.v(...d,...n,uv[0],uv[3]);this.tri(i,i+1,i+2);this.tri(i,i+2,i+3)}
  /* prisma entre dos rectángulos [x0,x1,z0,z1] */
  pr(b,t,y0,y1,bot=0){const o={out:[(b[0]+b[1]+t[0]+t[1])/4,(y0+y1)/2,(b[2]+b[3]+t[2]+t[3])/4]};
    const B=[[b[0],y0,b[2]],[b[1],y0,b[2]],[b[1],y0,b[3]],[b[0],y0,b[3]]],T=[[t[0],y1,t[2]],[t[1],y1,t[2]],[t[1],y1,t[3]],[t[0],y1,t[3]]];
    for(let i=0;i<4;i++){const j=(i+1)&3;this.q(B[i],B[j],T[j],T[i],o)}
    this.q(T[0],T[1],T[2],T[3],[0,1,0]);if(bot)this.q(B[0],B[1],B[2],B[3],[0,-1,0])}
  box(x,y,z,sx,sy,sz,bot=0){const r=[x-sx/2,x+sx/2,z-sz/2,z+sz/2];this.pr(r,r,y-sy/2,y+sy/2,bot)}
  cyl(a,b,r0,r1=r0,n=10,cap=1){let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=hyp(dx,dy,dz);dx/=l;dy/=l;dz/=l;
    let ux,uy,uz;if(Math.abs(dy)<.9){ux=dz;uy=0;uz=-dx}else{ux=0;uy=-dz;uz=dy}let k=hyp(ux,uy,uz);ux/=k;uy/=k;uz/=k;const vx=dy*uz-dz*uy,vy=dz*ux-dx*uz,vz=dx*uy-dy*ux,sl=(r0-r1)/l;let s=this.n;
    for(let i=0;i<=n;i++){const t=i/n*TAU,c=Math.cos(t),q=Math.sin(t),nx=ux*c+vx*q,ny=uy*c+vy*q,nz=uz*c+vz*q,U=i/n*Math.max(1,Math.round(r0*6.28*this.us));
      this.v(a[0]+nx*r0,a[1]+ny*r0,a[2]+nz*r0,nx+dx*sl,ny+dy*sl,nz+dz*sl,U,0);this.v(b[0]+nx*r1,b[1]+ny*r1,b[2]+nz*r1,nx+dx*sl,ny+dy*sl,nz+dz*sl,U,l*this.us)}
    for(let i=0;i<n;i++){const o=s+i*2;this.tri(o,o+2,o+3);this.tri(o,o+3,o+1)}
    if(cap)for(const[p,r,g]of[[a,r0,-1],[b,r1,1]]){if(r<.01)continue;const c=this.v(...p,dx*g,dy*g,dz*g,0,0),f=this.n;for(let i=0;i<=n;i++){const t=i/n*TAU,C=Math.cos(t)*r,S=Math.sin(t)*r;this.v(p[0]+ux*C+vx*S,p[1]+uy*C+vy*S,p[2]+uz*C+vz*S,dx*g,dy*g,dz*g,C*this.us,S*this.us)}for(let i=0;i<n;i++)this.tri(c,f+i,f+i+1)}}
  /* torno: perfil [[r,y],...] */
  lathe(x,y,z,p,n=16,arc=TAU,a0=0){for(let j=0;j<p.length-1;j++){const[r0,y0]=p[j],[r1,y1]=p[j+1],dl=hyp(r1-r0,y1-y0)||1,nr=(y1-y0)/dl,ny=-(r1-r0)/dl,s=this.n;
      for(let i=0;i<=n;i++){const t=a0+i/n*arc,c=Math.cos(t),q=Math.sin(t),U=i/n*Math.max(1,Math.round(Math.max(r0,r1)*arc*this.us));this.v(x+c*r0,y+y0,z+q*r0,c*nr,ny,q*nr,U,y0*this.us);this.v(x+c*r1,y+y1,z+q*r1,c*nr,ny,q*nr,U,y1*this.us)}
      for(let i=0;i<n;i++){const o=s+i*2;this.tri(o,o+2,o+3);this.tri(o,o+3,o+1)}}}
  /* extrusión de perfil lateral [[z,y],...] convexo entre x0 y x1 */
  ex(p,x0,x1,taper=0){let cy=0,cz=0;for(const[z,y]of p){cz+=z/p.length;cy+=y/p.length}const o={out:[(x0+x1)/2,cy,cz]},n=p.length;
    const P=(i,x)=>{const y=p[i][1],k=taper*(y-cy);return[x===x0?x0+k:x1-k,y,p[i][0]]};
    for(let i=0;i<n;i++){const j=(i+1)%n;this.q(P(i,x0),P(i,x1),P(j,x1),P(j,x0),o)}
    for(const[x,g]of[[x0,-1],[x1,1]]){const s=this.n;for(let i=0;i<n;i++){const a=P(i,x);this.v(...a,g,0,0,a[2]*this.us,a[1]*this.us)}for(let i=1;i<n-1;i++)this.tri(s,s+i,s+i+1)}}
  /* polígono plano convexo hacia arriba */
  poly(pts,y,uvs=this.us){const s=this.n;for(const p of pts){const h=typeof y==='function'?y(p[0],p[1]):y;this.v(p[0],h,p[1],0,1,0,p[0]*uvs,p[1]*uvs)}const X=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);let A=0;for(let i=1;i<pts.length-1;i++)A+=X(pts[0],pts[i],pts[i+1]);const g=Math.sign(A)||1,V=pts.map((_,i)=>i);let gd=0;while(V.length>3&&gd++<400){let ok=0;for(let i=0;i<V.length;i++){const a=V[(i+V.length-1)%V.length],b=V[i],c=V[(i+1)%V.length];if(X(pts[a],pts[b],pts[c])*g<=0)continue;if(V.some(q=>q!==a&&q!==b&&q!==c&&X(pts[a],pts[b],pts[q])*g>0&&X(pts[b],pts[c],pts[q])*g>0&&X(pts[c],pts[a],pts[q])*g>0))continue;this.tri(s+a,s+b,s+c);V.splice(i,1);ok=1;break}if(!ok)break}for(let i=1;i<V.length-1;i++)this.tri(s+V[0],s+V[i],s+V[i+1])}
  /* fuselaje: secciones [z,yc,rx,ry,exp] */
  loft(S,n=14){const s=this.n,N=S.length;for(let j=0;j<N;j++){const[z,yc,rx,ry]=S[j],a=S[Math.max(0,j-1)],b=S[Math.min(N-1,j+1)],dz=(b[0]-a[0])||1,dr=((b[2]+b[3])-(a[2]+a[3]))/2/dz;
      for(let i=0;i<=n;i++){const t=i/n*TAU,c=Math.cos(t),q=Math.sin(t),sg=v=>Math.sign(v)*Math.pow(Math.abs(v),.75);const l=hyp(c,q,dr);this.v(sg(c)*rx,yc+sg(q)*ry,z,c/l,q/l,-dr/l,z*this.us,t*.4)}}
    for(let j=0;j<N-1;j++)for(let i=0;i<n;i++){const o=s+j*(n+1)+i;this.tri(o,o+1,o+n+2);this.tri(o,o+n+2,o+n+1)}}
  build(){return G.mesh(this)}
}

/* ---------- GLSL común ---------- */
const GL_COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DShadow;
#define PI 3.14159265
uniform vec3 uSun;uniform vec3 uSunC;uniform float uTime;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.3;a*=.5;}return s;}
/* boquetes: <0 = pared arrancada */
float hole(vec3 w,vec4 s){float d=max(s.y,step(.02,s.x)*.9);if(d<.28)return 1.;float h=max(0.,w.y-s.w);vec3 o=w;w+=(vec3(h21(floor(o.xy*1.6+o.z)),h21(floor(o.yz*1.9+o.x)),h21(floor(o.zx*1.6)))-.5)*.35;w=mix(w,floor(w*.9)/.9,.5);
 float n=vn(w.xz*.17+w.y*.11)*.55+vn(vec2(w.x-w.z,w.y)*.21+7.)*.5+vn(vec2(w.x+w.z,w.y*1.3)*.7)*.08;
 return n-(mix(-.12,.60,smoothstep(.28,1.,d))+clamp(h/26.,0.,1.)*.16*d-smoothstep(5.,0.,h)*.3);}
vec3 skyC(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(1.02,.74,.52),vec3(.34,.52,.82),1.-exp(-y*4.2));c=mix(c,vec3(.13,.27,.56),smoothstep(.25,1.,y));
 float s=max(dot(d,uSun),0.);c+=vec3(1.,.55,.25)*(pow(s,6.)*.35+pow(s,60.)*.6);return c*.95;}
`;
const VS_UBER=GL_COMMON+`
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in vec3 aM;layout(location=4)in vec4 aC;
#ifdef INST
layout(location=5)in vec4 i0;layout(location=6)in vec4 i1;layout(location=7)in vec4 i2;layout(location=8)in vec4 iP;layout(location=9)in vec4 iC;
#else
uniform sampler2D uBld;
#endif
uniform mat4 uVP;
out vec3 vW;out vec3 vN;out vec2 vU;flat out vec3 vM;out vec4 vC;flat out vec4 vS;
void main(){vec3 p=aP,n=aN;vec2 u=aU;vS=vec4(0);vM=aM;vC=vec4(pow(aC.rgb,vec3(2.2)),aC.a);
#ifdef INST
 p=vec3(dot(i0,vec4(aP,1)),dot(i1,vec4(aP,1)),dot(i2,vec4(aP,1)));n=normalize(vec3(dot(i0.xyz,aN),dot(i1.xyz,aN),dot(i2.xyz,aN)));
 if(aM.z==6.)u.x+=iP.x;vC.a=aP.y;
 vS=vec4(0,iP.y,iP.z,-20.);
 if(aM.z!=1.&&aM.y>.5)vC.rgb*=iC.rgb;
 if(aM.z==1.){vC.rgb*=iC.rgb;float k=max(0.,aP.y-2.);p.x+=sin(uTime*1.3+i0.w*.3+aP.y*.4)*.018*k;p.z+=cos(uTime*1.1+i2.w*.3+aP.x)*.018*k;}
#else
 if(aM.y>.5){int id=int(aM.y+.5);vec4 s=texelFetch(uBld,ivec2(id&63,id>>6),0);vS=s;
  if(s.x>0.){float hh=max(0.,p.y-s.w);float r=h21(floor(p.xz*1.7)+aM.y);float keep=1.2+r*6.;float dn=smoothstep(0.,1.,s.x*1.25-r*.25);
   p.y-=max(0.,hh-min(hh,keep))*dn;p.xz+=(vec2(h21(p.zx),h21(p.xz+3.))-.5)*2.6*dn*step(.5,hh);}}
 if(aM.z==9.){float w=u.x;p.y+=sin(uTime*2.4-w*7.)*.5*w;p.z+=cos(uTime*2.9-w*8.+u.y)*1.1*w;}
#endif
 vW=p;vN=n;vU=u;gl_Position=uVP*vec4(p,1);}`;
const FS_SHADOW=GL_COMMON+`uniform sampler2DArray tA;in vec2 vU;flat in vec3 vM;in vec3 vW;flat in vec4 vS;
void main(){if(vS.w>-19.&&vS.y+vS.x>.1&&hole(vW,vS)<0.)discard;if(vM.z==1.||vM.z==8.){if(texture(tA,vec3(vU,vM.x)).a<.5)discard;}}`;
const FS_UBER=GL_COMMON+`
uniform sampler2DArray tA,tN;uniform sampler2D tSplat,tDecal,tFow;uniform sampler2DShadow tS0,tS1;uniform mat4 uS0,uS1;uniform vec3 uEye;uniform vec4 uMap;
uniform vec4 uLP[10];uniform vec3 uLC[10];uniform int uNL;uniform vec4 uFoc;uniform float uFogD;uniform float uStudio;
in vec3 vW;in vec3 vN;in vec2 vU;flat in vec3 vM;in vec4 vC;flat in vec4 vS;out vec4 o;
float shad(sampler2DShadow t,mat4 m,vec3 p,float px,out float in1){vec4 q=m*vec4(p,1);vec3 c=q.xyz*.5+.5;vec2 e=abs(q.xy);in1=step(max(e.x,e.y),.96)*step(c.z,1.);
 float s=0.;float r=h21(gl_FragCoord.xy)*6.28;mat2 R=mat2(cos(r),sin(r),-sin(r),cos(r));
 s+=texture(t,vec3(c.xy+R*vec2(.9,.2)*px,c.z));s+=texture(t,vec3(c.xy+R*vec2(-.3,.8)*px,c.z));s+=texture(t,vec3(c.xy+R*vec2(-.8,-.4)*px,c.z));s+=texture(t,vec3(c.xy+R*vec2(.3,-.9)*px,c.z));s+=texture(t,c);return s*.2;}
vec3 ggx(vec3 n,vec3 v,vec3 l,vec3 f0,float r,vec3 dif){vec3 h=normalize(v+l);float nl=max(dot(n,l),0.),nv=max(dot(n,v),.05),nh=max(dot(n,h),0.),a=r*r,a2=a*a;float d=nh*nh*(a2-1.)+1.;float D=a2/(PI*d*d);
 float k=(r+1.)*(r+1.)/8.;float gg=1./((nv*(1.-k)+k)*(nl*(1.-k)+k));vec3 F=f0+(1.-f0)*pow(1.-max(dot(h,v),0.),5.);return(dif/PI+min(D,40.)*gg*F*.25)*nl;}
void main(){
 vec2 u=vU;float L=vM.x,fl=vM.z;if(fl==5.)u=vW.xz*.16;vec3 n=normalize(vN);vec3 V=normalize(uEye-vW);
 float hl=1.;bool bld=vS.w>-19.&&vM.y>.5;if(bld){hl=hole(vW,vS);if(hl<0.)discard;if(uFoc.w>0.&&vW.y>uFoc.y+4.){vec3 fd=uFoc.xyz-uEye;float fl2=length(fd);fd/=fl2;float ft=dot(vW-uEye,fd);if(ft<fl2-6.){float dd=length(vW-uEye-fd*max(ft,0.));float rr=uFoc.w*mix(.75,1.1,clamp(ft/fl2,0.,1.));float al=smoothstep(rr*.84,rr,dd);if(al<fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*.96+.02)discard;}}}
 vec4 a=texture(tA,vec3(u,L));vec4 nr=texture(tN,vec3(u,L));bool ins=bld&&vS.y+vS.x>.28&&fl!=8.&&dot(n,V)<0.;if(ins)n=-n;float camD=length(uEye-vW);
 vec2 mp=(vW.xz-uMap.xy)/uMap.zw;float wet=0.;
 if(fl==1.||fl==8.){float ed=(a.a-.5)/max(fwidth(a.a),.001)+.5;if(ed<.35)discard;if(fl==1.){vec3 gn=normalize(cross(dFdx(vW),dFdy(vW)));if(abs(dot(gn,V))<.2)discard;}}
 vec4 dec=vec4(0);
 if(fl==4.||fl==5.){dec=texture(tDecal,mp);
  if(fl==4.){vec4 s=texture(tSplat,mp);
   float big=fbm(vW.xz*.035);a.rgb*=.8+.42*big;a.rgb*=mix(1.,.8,smoothstep(.60,.62,vn(vW.xz*vec2(.11,.09)+31.))*.6);nr.b=mix(nr.b,.55,smoothstep(.55,.75,big)*.5);if(s.r+s.g+s.b<.3){float gr=vn(vW.xz*9.)*.6+vn(vW.xz*23.)*.4;a.rgb*=mix(1.,.72+.56*gr,smoothstep(150.,40.,camD));float oil=smoothstep(.66,.86,vn(vW.xz*.7+3.)*.7+vn(vW.xz*2.1)*.3);a.rgb*=1.-.45*oil;nr.b*=1.-.35*oil;wet=smoothstep(.60,.68,fbm(vW.xz*.06+40.)*.8+vn(vW.xz*.5)*.2)*(1.-min(1.,s.r+s.g));}
   vec2 w=vW.xz;
   if(s.r>.01){vec4 g=texture(tA,vec3(w*.16,2.)),g2=texture(tA,vec3(w*.043,2.));float k=smoothstep(.38,.62,s.r+(g.g-.4)*.5);vec3 gc=mix(g.rgb,g2.rgb,.45)*mix(vec3(1.25,1.02,.62),vec3(.8,1.,.75),smoothstep(.3,.65,fbm(w*.05+9.)));a=mix(a,vec4(gc*.95,1),k);nr=mix(nr,vec4(texture(tN,vec3(w*.16,2.)).rg,.95,0.),k);}
   if(s.g>.01){vec4 g=texture(tA,vec3(w*.14,3.));float k=smoothstep(.36,.64,s.g+(g.r-.5)*.3);a=mix(a,vec4(g.rgb,1),k);nr=mix(nr,vec4(texture(tN,vec3(w*.14,3.)).rg,.95,0.),k);}
   if(s.b>.01){vec4 g=texture(tA,vec3(w*.17,1.));float k=smoothstep(.45,.55,s.b);a=mix(a,vec4(g.rgb,1),k);nr=mix(nr,texture(tN,vec3(w*.17,1.)),k);}}
  a.rgb=mix(a.rgb,vec3(.33,.27,.21)*(.6+.6*vn(vW.xz*3.)),clamp(dec.g*1.1*vn(vW.xz*1.7+4.)+dec.g*.25,0.,1.));
  a.rgb*=1.-.9*smoothstep(0.,1.,dec.r*(.75+.5*vn(vW.xz*2.3)));nr.b=mix(nr.b,.95,max(dec.r,dec.g));}
 if(vS.x>.05){vec4 rb=texture(tA,vec3((abs(n.y)>.6?vW.xz:vec2(vW.x+vW.z,vW.y))*.12,17.));a=mix(a,vec4(rb.rgb,1),smoothstep(.05,.5,vS.x)*.85);nr=mix(nr,texture(tN,vec3(vW.xz*.12,17.)),smoothstep(.05,.5,vS.x));}
 if(wet>0.){a.rgb*=1.-.5*wet;nr.rgb=mix(nr.rgb,vec3(.5,.5,.09),wet);}
 vec3 al=a.rgb*vC.rgb;float rg=nr.b,mt=nr.a,em=wet;
 /* desgaste: chorretones, hollín, polvo y grano fino */
 if(bld&&fl==0.){vec2 q=abs(vN.y)>.6?vW.xz:vec2(vW.x*.8+vW.z*.6+vW.x*vN.z*.3,vW.y);float h=vW.y-vS.w;float st=vn(vec2(q.x*2.4,q.y*.16+vM.y))*.65+vn(vec2(q.x*6.,q.y*.5))*.35;
  al*=1.-.2*smoothstep(.5,.9,st)*step(abs(vN.y),.6);al=mix(al,al*vec3(.62,.57,.52),smoothstep(6.,.4,h)*.45*vn(q*1.3+5.));if(abs(vN.y)>.6)al*=.72+.5*fbm(vW.xz*.09+vM.y);al*=mix(1.,.86+.28*(vn(q*8.)*.6+vn(q*21.)*.4),smoothstep(170.,45.,camD));rg=clamp(rg+.12*(st-.5),.05,1.);}
 if(!bld&&(L==13.||L==14.)&&uStudio<.5){float k=vn(vW.xz*0.+vU*9.)*.6+vn(vU*27.)*.4;al=mix(al,vec3(.34,.27,.19),smoothstep(1.5,.1,vC.a)*.5*smoothstep(.25,.7,k));al*=.86+.28*k;rg=mix(rg,.5+.4*k,.6);}
 if(ins){float ff=fract((vW.y-vS.w-4.6)/3.5);al=mix(vec3(.30,.26,.22),vec3(.46,.42,.37),step(.9,ff)+step(ff,.05))*(.55+.7*vn(vec2(vW.x+vW.z,vW.y)*1.4));rg=.95;mt=0.;}vec3 emc=vec3(0);
 /* mapa de normales por derivadas */
 {vec3 dp1=dFdx(vW),dp2=dFdy(vW);vec2 d1=dFdx(vU),d2=dFdy(vU);if(fl==4.||fl==5.){d1=dp1.xz;d2=dp2.xz;}vec3 p2=cross(dp2,n),p1=cross(n,dp1);vec3 T=p2*d1.x+p1*d2.x,B=p2*d1.y+p1*d2.y;float im=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));
  vec2 t=nr.rg*2.-1.;if(fl!=1.&&fl!=2.)n=normalize(n+(T*im*t.x+B*im*t.y)*1.25);
  /* ventanas con profundidad real: el marco tapa el cristal según el ángulo */
  if(bld&&!ins&&(L>=5.&&L<=9.||L==25.)&&fl==0.&&vS.x<.05&&a.a<.5&&camD<210.){vec3 vd=-V;float dn=max(.18,-dot(vd,normalize(vN)));vec2 sh=vec2(dot(vd,normalize(T))*.161,dot(vd,normalize(B))*.143)/dn*.34;vec4 a2=textureGrad(tA,vec3(u+sh,L),d1,d2);if(a2.a>.5){a=vec4(a2.rgb,1);al=a2.rgb*vC.rgb*.42;rg=.9;}}}
 bool fac=!ins&&(L>=5.&&L<=9.||L==25.)&&fl==0.;
 if(fac&&vS.x<.05){float g=1.-a.a;if(g>.02){vec2 c=floor(u*2.);float r=h21(c+vM.y*.37);float lit=step(.86,r);
   vec2 wf=fract(u*2.);float cur=smoothstep(.10,.0,abs(abs(wf.x-.5)-.13)-.02)*step(.35,h21(c+1.7));al=mix(al,mix(vec3(.02,.026,.032),vec3(.30,.28,.25),cur*.6),g);rg=mix(rg,.08,g);n=normalize(mix(n,normalize(vN+vec3(r-.5,h21(c.yx+3.)-.5,.5-r)*.03),g));
   emc=vec3(1.,.62,.28)*lit*g*(.35+1.1*h21(c+7.))*(1.-smoothstep(.15,.4,vS.y))*(1.-.45*cur);mt=mix(mt,.0,g);if(g>.5)em=1.;}}
 if(fl==3.){rg=.06;em=1.;}
 if(fl==7.)emc=vC.rgb*3.2;
 float bn=bld?vS.y*.62:vS.y;if(bn>0.){float b=fbm(vW.xz*.45+vW.y*.5+vM.y);float k=smoothstep(1.05-bn*.95,1.3-bn*.95,b+.28);al=mix(al,vec3(.018,.016,.015),k*.93);rg=mix(rg,.95,k);mt*=1.-k;}
 if(bld&&hl<.17&&vS.y+vS.x>.28){float k=smoothstep(.17,.02,hl);al=mix(al,vec3(.05,.042,.036),k*.85);rg=.95;emc=mix(emc,vec3(.8,.2,.035)*smoothstep(.05,0.,hl)*smoothstep(.62,.85,vn(vW.xz*1.1+uTime*.4))*(1.-step(.02,vS.x)),k);}
 if(fl==2.){vec2 w=vW.xz;float t=uTime;vec2 g=vec2(vn(w*.9+t*.7)-vn(w*.9+vec2(1.3,0)+t*.7),vn(w*.9-t*.6)-vn(w*.9+vec2(0,1.3)-t*.6))+.6*vec2(vn(w*2.7-t)-vn(w*2.7+vec2(.7,0)-t),vn(w*2.7+t)-vn(w*2.7+vec2(0,.7)+t));n=normalize(vec3(g.x*.16,1,g.y*.16));al=vec3(.018,.05,.05);rg=.07;em=1.;}
 vec3 f0=mix(vec3(em>.5?.05:.035),al,mt);vec3 dif=al*(1.-mt);
 /* sombras */
 float i0,i1;float sh=1.;vec3 wp=vW+normalize(vN)*.12;float d=length(uEye-vW);
 if(uStudio<.5){float s0=shad(tS0,uS0,wp,1.3/2048.,i0);if(i0>.5)sh=s0;else{float s1=shad(tS1,uS1,wp+normalize(vN)*.35,1.1/2048.,i1);sh=mix(1.,s1,i1);}}
 float cl=.72+.28*smoothstep(.35,.6,fbm(vW.xz*.004+uTime*.006));
 vec3 c=ggx(n,V,uSun,f0,max(rg,.05),dif)*uSunC*sh*(uStudio>.5?1.:cl);
 if(fl==1.)c+=dif*uSunC*sh*.22*pow(max(dot(-V,uSun),0.),2.)+dif*uSunC*.05;
 float up=n.y*.5+.5;vec3 amb=mix(vec3(.40,.30,.22)*.62,vec3(.52,.57,.67)*.98,up);
 float hAO=fl==4.||fl==5.?1.:mix(.55,1.,clamp((vW.y-vS.w)*.12,0.,1.));if(vM.y<.5||uStudio>.5)hAO=1.;
 c+=dif*amb*hAO;
 vec3 R=reflect(-V,n);float fr=pow(1.-max(dot(n,V),0.),5.);vec3 F=f0+(max(vec3(1.-rg),f0)-f0)*fr;vec3 rs=R.y>0.?skyC(R):mix(vec3(.30,.24,.2),skyC(vec3(R.x,.0,R.z)),.25);
 c+=rs*F*mix(1.,.25,rg)*mix(.45,1.,sh);
 for(int i=0;i<uNL;i++){vec3 l=uLP[i].xyz-vW;float dd=length(l);float at=max(0.,1.-dd/uLP[i].w);if(at>0.){l/=dd;c+=(dif*max(dot(n,l),0.)+f0*pow(max(dot(n,normalize(l+V)),0.),24.))*uLC[i]*at*at/(1.+dd*dd*.012);}}
 c+=emc;
 if(vS.z>0.)c+=vec3(.55,.75,1.)*vS.z*(.25+.6*pow(1.-max(dot(normalize(vN),V),0.),2.));
 if(uStudio<.5){float f=texture(tFow,mp).r;if(mp.x<0.||mp.y<0.||mp.x>1.||mp.y>1.)f=.55;float g=dot(c,vec3(.3,.6,.1));c=mix(mix(vec3(g),c,.62)*vec3(.55,.6,.72),c,f);
  float fg=1.-exp(-max(0.,d-60.)*uFogD*exp(-max(vW.y,0.)*.012));vec3 vd=-V;vec3 fc=skyC(normalize(vec3(vd.x,max(.03,vd.y),vd.z)))*.8;c=mix(c,fc,clamp(fg,0.,1.));}
 o=vec4(max(c,0.),1);}`;
const VS_FS=`#version 300 es
out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,1,1);}`;
const FS_SKY=GL_COMMON+`in vec2 v;out vec4 o;uniform mat4 uIVP;uniform vec3 uEye;
void main(){vec4 p=uIVP*vec4(v*2.-1.,1,1);vec3 d=normalize(p.xyz/p.w-uEye);vec3 c=skyC(d);
 if(d.y>.01){vec2 q=d.xz/(d.y+.12);float f=fbm(q*1.1+uTime*.004),g=fbm(q*2.7+5.);float m=smoothstep(.48,.78,f*.75+g*.3);vec3 cc=mix(vec3(.62,.55,.58),vec3(1.35,1.02,.78),smoothstep(.2,.8,1.-f+max(dot(d,uSun),0.)*.4));c=mix(c,cc,m*smoothstep(.01,.2,d.y)*.8);}
 float s=dot(d,uSun);c+=vec3(1.,.8,.5)*18.*smoothstep(.9994,.9997,s);
 float az=atan(d.x,-d.z);float mt=.035+.045*fbm(vec2(az*5.,1.))+.02*fbm(vec2(az*19.,4.));mt*=smoothstep(1.9,.6,abs(az+.3));if(d.y<mt)c=mix(c,vec3(.44,.47,.60)+.25*smoothstep(.05,.075,d.y)*fbm(vec2(az*60.,d.y*90.)),.75);
 o=vec4(c,1);}`;
const FS_AO=GL_COMMON+`in vec2 v;out vec4 o;uniform sampler2D tD;uniform mat4 uIP;uniform vec2 uPx;uniform float uPS;
vec3 P(vec2 u){float z=texture(tD,u).r;vec4 q=uIP*vec4(vec3(u,z)*2.-1.,1);return q.xyz/q.w;}
void main(){vec3 p=P(v);if(-p.z>420.){o=vec4(1);return;}vec3 n=normalize(cross(dFdx(p),dFdy(p)));float r=h21(gl_FragCoord.xy)*6.28,s=0.;float R=clamp(uPS*3.2/-p.z,uPx.y*3.,.09);
 for(int i=0;i<12;i++){float f=(float(i)+.5)/12.;float a=r+float(i)*2.4;vec2 q=v+vec2(cos(a)*uPx.x/uPx.y,sin(a))*R*f;vec3 d=P(q)-p;float l=length(d);s+=max(0.,dot(n,d)/l-.12)*smoothstep(4.5,1.,l);}
 o=vec4(vec3(clamp(1.-s/12.*2.3,0.,1.)),1);}`;
const FS_BLUR=GL_COMMON+`in vec2 v;out vec4 o;uniform sampler2D t;uniform vec2 uPx;void main(){float s=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++)s+=texture(t,v+(vec2(x,y)+.5)*uPx).r;o=vec4(vec3(s/16.),1);}`;
const FS_DOWN=GL_COMMON+`in vec2 v;out vec4 o;uniform sampler2D t;uniform vec2 uPx;uniform float uTh;
void main(){vec3 c=vec3(0);c+=texture(t,v+uPx*vec2(-1,-1)).rgb;c+=texture(t,v+uPx*vec2(1,-1)).rgb;c+=texture(t,v+uPx*vec2(-1,1)).rgb;c+=texture(t,v+uPx*vec2(1,1)).rgb;c*=.25;c=min(c,vec3(40.));if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-uTh)/max(l,.001);}o=vec4(c,1);}`;
const FS_FINAL=GL_COMMON+`in vec2 v;out vec4 o;uniform sampler2D t,tB;uniform vec2 uPx;uniform float uShake;uniform vec3 uFlash;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 q=v-.5;float ca=dot(q,q)*.0016+uShake*.002;vec3 c=vec3(texture(t,v+q*ca).r,texture(t,v).g,texture(t,v-q*ca).b);
 vec3 bl=(texture(t,v+vec2(uPx.x,0)).rgb+texture(t,v-vec2(uPx.x,0)).rgb+texture(t,v+vec2(0,uPx.y)).rgb+texture(t,v-vec2(0,uPx.y)).rgb)*.25;c=max(c+(c-min(bl,c*2.))*.22,0.);
 c+=texture(tB,v).rgb*.55;c+=uFlash;c=aces(c*.92);c=pow(c,vec3(1./2.2));
 float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.08);c=mix(c*vec3(.95,.985,1.06),c*vec3(1.04,1.,.95),smoothstep(.15,.75,l));
 c*=1.-dot(q,q)*.42;c+=(h21(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.016;o=vec4(c,1);}`;
const VS_PART=GL_COMMON+`layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;layout(location=2)in vec4 a2;layout(location=3)in vec4 a3;
uniform mat4 uVP;uniform vec3 uR,uU,uEye;out vec2 q;out vec4 c;flat out vec4 k;out vec3 w;
void main(){vec2 s=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);q=s;c=a1;k=vec4(a2.w,a3.xyz);vec3 p=a0.xyz;
 if(a2.w==2.){vec3 d=a2.xyz;vec3 sd=normalize(cross(d,p-uEye));p+=d*s.y+sd*s.x*a0.w;}
 else if(a2.w==4.)p+=vec3(s.x,0,s.y)*a0.w;
 else{float r=a3.x,C=cos(r),S=sin(r);vec2 t=vec2(s.x*C-s.y*S,s.x*S+s.y*C);p+=(uR*t.x+uU*t.y)*a0.w;}
 w=p;gl_Position=uVP*vec4(p,1);}`;
const FS_PART=GL_COMMON+`in vec2 q;in vec4 c;flat in vec4 k;in vec3 w;out vec4 o;uniform sampler2D tD,tNo;uniform vec2 uRes;uniform vec2 uNF;uniform vec3 uR,uU;
float lin(float z){return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}
void main(){float zd=lin(texture(tD,gl_FragCoord.xy/uRes).r),z=lin(gl_FragCoord.z);if(z>zd)discard;float r=length(q);vec4 r4;
 if(k.x==2.){float a=(1.-abs(q.x));a*=a*smoothstep(-1.,.6,q.y);r4=vec4(c.rgb*c.a*a,0.);}
 else if(k.x==4.){float a=smoothstep(.7,.92,r)*smoothstep(1.,.94,r);r4=vec4(c.rgb*a*c.a,a*c.a*.4);}
 else if(k.x==3.){float a=max(0.,1.-r);a=a*a*(1.+4.*pow(a,4.));r4=vec4(c.rgb*c.a*a,0.);}
 else{if(r>1.)discard;vec2 u=q*.23+k.zw;float n1=texture(tNo,u).r,n2=texture(tNo,u*2.7+.3).g;float d=n1*.75+n2*.35;float m=smoothstep(1.,.15,r+(.5-d)*.95)*smoothstep(1.,.62,r);float soft=clamp((zd-z)*.35,0.,1.);
  if(k.x==0.){float C=cos(k.y),S=sin(k.y);vec2 t=vec2(q.x*C-q.y*S,q.x*S+q.y*C);float hz=sqrt(max(0.,1.-r*r));vec3 nn=normalize(uR*t.x+uU*t.y+cross(uR,uU)*hz+(d-.5)*.8);float li=.42+.62*max(0.,dot(nn,uSun)*.7+.3)+.18*nn.y;float a=m*c.a*soft;r4=vec4(c.rgb*li*(uSunC*.2+vec3(.32,.36,.42))*a,a);}
  else{float a=m*c.a*soft;float ht=smoothstep(.3,1.,m*d*1.5);r4=vec4(mix(c.rgb*vec3(1.,.5,.35),c.rgb*vec3(1.4,1.2,.9),ht)*a*(.5+1.6*ht),a*.35);}}
 o=r4;}`;
const VS_RIB=GL_COMMON+`layout(location=0)in vec3 p;layout(location=1)in vec4 a;uniform mat4 uVP;out vec4 c;void main(){c=a;gl_Position=uVP*vec4(p,1);}`;
const FS_RIB=GL_COMMON+`in vec4 c;out vec4 o;uniform sampler2D tD;uniform vec2 uRes;uniform vec2 uNF;float lin(float z){return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}
void main(){float zd=lin(texture(tD,gl_FragCoord.xy/uRes).r),z=lin(gl_FragCoord.z);float k=z>zd+.6?.0:1.;o=vec4(c.rgb*c.a*1.6,c.a*.6)*k;}`;
const VS_DEC=`#version 300 es
uniform vec4 uQ;uniform float uA;out vec2 q;void main(){vec2 s=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);q=s;float c=cos(uA),n=sin(uA);vec2 t=s*uQ.zw;t=vec2(t.x*c-t.y*n,t.x*n+t.y*c);gl_Position=vec4(uQ.xy+t,0,1);}`;
const FS_DEC=GL_COMMON+`in vec2 q;out vec4 o;uniform vec4 uC;uniform float uK;void main(){float r=length(q);float a;if(uK<.5){float n=fbm(q*4.+uC.a*50.);a=smoothstep(1.,.25,r+(n-.5)*1.1);}else a=(1.-smoothstep(.6,1.,abs(q.x)))*smoothstep(1.,.8,abs(q.y));o=vec4(uC.rgb*a,1);}`;

/* ---------- renderizador ---------- */
const G={
  q:{scale:1,ms:4,ao:true,sh:2048,part:1,bloom:true},lights:[],flash:[0,0,0],shake:0,chunks:[],statics:[],dyn:new Map(),studio:0,time:0,nearF:[1.5,1600],
  init(cv){this.cv=cv;const gl=this.gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
    if(!gl)throw Error('Este navegador no ofrece WebGL 2.');if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))throw Error('La GPU no admite render HDR.');
    this.lf=gl.getExtension('OES_texture_float_linear');this.an=gl.getExtension('EXT_texture_filter_anisotropic');
    const P=(v,f,d='')=>this.prog(v,f,d);
    this.pS=P(VS_UBER,FS_UBER);this.pI=P(VS_UBER,FS_UBER,'#define INST\n');this.zS=P(VS_UBER,FS_SHADOW);this.zI=P(VS_UBER,FS_SHADOW,'#define INST\n');
    this.pSky=P(VS_FS,FS_SKY);this.pAO=P(VS_FS,FS_AO);this.pBl=P(VS_FS,FS_BLUR);this.pDn=P(VS_FS,FS_DOWN);this.pFn=P(VS_FS,FS_FINAL);this.pPt=P(VS_PART,FS_PART);this.pRb=P(VS_RIB,FS_RIB);this.pDc=P(VS_DEC,FS_DEC);
    this.sun=[-.62,.56,.55];const l=hyp(...this.sun);this.setSun=(s,c)=>{const l=hyp(...s);this.sun=s.map(v=>v/l);this.sunC0=c;this.sunC=[...c]};this.sun=this.sun.map(v=>v/l);this.sunC0=[5.6,4.35,3.0];this.sunC=[...this.sunC0];
    this.sh=[0,1].map(()=>this.depthT(2048,2048,true));this.shM=[M4.id(),M4.id()];
    this.empty=gl.createVertexArray();this.frame=0;
    // partículas
    this.pb=gl.createBuffer();this.pv=gl.createVertexArray();gl.bindVertexArray(this.pv);gl.bindBuffer(gl.ARRAY_BUFFER,this.pb);for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(i,1)}
    this.rb=gl.createBuffer();this.rv=gl.createVertexArray();gl.bindVertexArray(this.rv);gl.bindBuffer(gl.ARRAY_BUFFER,this.rb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);
    this.rib=new Float32Array(7*60000);this.nr=0;
    // estado de edificios
    this.bst=new Float32Array(64*64*4);this.tB=this.tex(gl.RGBA32F,64,64,gl.RGBA,gl.FLOAT,this.bst,gl.NEAREST);this.bDirty=false;
    // niebla de guerra
    this.fowW=96;this.fowH=76;this.fow=new Uint8Array(96*76).fill(255);this.tF=this.tex(gl.R8,96,76,gl.RED,gl.UNSIGNED_BYTE,this.fow,gl.LINEAR);
    // calcomanías persistentes
    this.tDc=this.tex(gl.RGBA8,2048,2048,gl.RGBA,gl.UNSIGNED_BYTE,null,gl.LINEAR);this.fDc=this.fbo(this.tDc);this.clearDecals();
    // ruido de partículas
    const N=256,d=new Uint8Array(N*N*4),a=Noise.fbm(N,5,11),b=Noise.fbm(N,9,23);for(let i=0;i<N*N;i++){d[i*4]=a[i]*255;d[i*4+1]=b[i]*255;d[i*4+3]=255}this.tNo=this.tex(gl.RGBA8,N,N,gl.RGBA,gl.UNSIGNED_BYTE,d,gl.LINEAR,true,true);
  },
  prog(v,f,d){const gl=this.gl,p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s.replace('#version 300 es\n','#version 300 es\n'+d));gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h)+'\n'+s.slice(0,80));gl.attachShader(p,h)}
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);let tu=0;gl.useProgram(p);
    for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),nm=a.name.replace('[0]','');u[nm]=gl.getUniformLocation(p,a.name);if([gl.SAMPLER_2D,gl.SAMPLER_2D_ARRAY,gl.SAMPLER_2D_SHADOW].includes(a.type)){gl.uniform1i(u[nm],tu);u['$'+nm]=tu++}}
    return{p,u}},
  tex(i,w,h,f,t,d,fl,mip,rep){const gl=this.gl,x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,t,d);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:fl);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,fl);
    const r=rep?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,r);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,r);if(mip)gl.generateMipmap(gl.TEXTURE_2D);return x},
  fbo(c,d){const gl=this.gl,f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);if(c)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,c,0);if(d)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,d,0);return f},
  depthT(w,h,cmp){const gl=this.gl,t=this.tex(gl.DEPTH_COMPONENT24,w,h,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null,cmp?gl.LINEAR:gl.NEAREST);if(cmp){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)}const f=this.fbo(null,t);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);return{t,f,w}},
  resize(w,h){w=Math.max(64,w|0);h=Math.max(64,h|0);if(this.W===w&&this.H===h&&this.msN===this.q.ms)return;const gl=this.gl;this.W=w;this.H=h;this.msN=this.q.ms;this.cv.width=w;this.cv.height=h;
    if(this.R){const r=this.R;for(const t of[r.c,r.d,r.a,r.b,...r.bl.map(x=>x.t)])gl.deleteTexture(t);for(const f of[r.ms,r.fc,r.fd,r.fa,r.fb,...r.bl.map(x=>x.f)])gl.deleteFramebuffer(f);gl.deleteRenderbuffer(r.rc);gl.deleteRenderbuffer(r.rd)}
    const r=this.R={},hf=gl.HALF_FLOAT;r.ms=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,r.ms);r.rc=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r.rc);const s=Math.min(this.q.ms,gl.getParameter(gl.MAX_SAMPLES));
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.RGBA16F,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,r.rc);r.rd=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r.rd);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r.rd);
    r.c=this.tex(gl.RGBA16F,w,h,gl.RGBA,hf,null,gl.LINEAR);r.d=this.tex(gl.DEPTH_COMPONENT24,w,h,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null,gl.NEAREST);r.fc=this.fbo(r.c);r.fd=this.fbo(null,r.d);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    const w2=w>>1,h2=h>>1;r.a=this.tex(gl.RGBA8,w2,h2,gl.RGBA,gl.UNSIGNED_BYTE,null,gl.LINEAR);r.b=this.tex(gl.RGBA8,w2,h2,gl.RGBA,gl.UNSIGNED_BYTE,null,gl.LINEAR);r.fa=this.fbo(r.a);r.fb=this.fbo(r.b);r.bl=[];
    let a=w2,b=h2;for(let i=0;i<5&&a>4&&b>4;i++){const t=this.tex(gl.RGBA16F,a,b,gl.RGBA,hf,null,gl.LINEAR);r.bl.push({t,f:this.fbo(t),w:a,h:b});a>>=1;b>>=1}},
  attribs(vb){const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,vb);const S=VF*4;[[0,3,0],[1,3,12],[2,2,24],[3,3,32]].forEach(([i,n,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,S,o)});gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,S,44)},
  mesh(b){const gl=this.gl,m={n:b.ni,min:b.min,max:b.max};m.vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bufferData(gl.ARRAY_BUFFER,b.f.subarray(0,b.n*VF),gl.STATIC_DRAW);m.ib=gl.createBuffer();
    m.va=gl.createVertexArray();gl.bindVertexArray(m.va);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,b.ix.subarray(0,b.ni),gl.STATIC_DRAW);this.attribs(m.vb);gl.bindVertexArray(null);return m},
  inst(m,cap,dyn){const gl=this.gl,s={m,cap,n:0,d:new Float32Array(cap*20),dirty:true,dyn};s.b=gl.createBuffer();s.va=gl.createVertexArray();gl.bindVertexArray(s.va);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);this.attribs(m.vb);gl.bindBuffer(gl.ARRAY_BUFFER,s.b);gl.bufferData(gl.ARRAY_BUFFER,s.d.byteLength,gl.DYNAMIC_DRAW);
    for(let i=0;i<5;i++){gl.enableVertexAttribArray(5+i);gl.vertexAttribPointer(5+i,4,gl.FLOAT,false,80,i*16);gl.vertexAttribDivisor(5+i,1)}gl.bindVertexArray(null);return s},
  put(s,i,m,sc=0,burn=0,fl=0,r=1,g=1,b=1){const d=s.d,o=i*20;d[o]=m[0];d[o+1]=m[4];d[o+2]=m[8];d[o+3]=m[12];d[o+4]=m[1];d[o+5]=m[5];d[o+6]=m[9];d[o+7]=m[13];d[o+8]=m[2];d[o+9]=m[6];d[o+10]=m[10];d[o+11]=m[14];d[o+12]=sc;d[o+13]=burn;d[o+14]=fl;d[o+15]=0;d[o+16]=r;d[o+17]=g;d[o+18]=b;d[o+19]=1;s.dirty=true},
  addStatic(m,cap){const s=this.inst(m,cap);this.statics.push(s);return s},
  /* encola una instancia dinámica para este fotograma */
  add(m,mat,sc,burn,fl,r,g,b){let s=this.dyn.get(m);if(!s)this.dyn.set(m,s=this.inst(m,64,true));if(s.n>=s.cap){const t=this.inst(m,s.cap*2,true);t.d.set(s.d);t.n=s.n;this.dyn.set(m,t);s=t}this.put(s,s.n++,mat,sc,burn,fl,r,g,b)},
  ribbon(x0,y0,z0,x1,y1,z1,x2,y2,z2,c){const r=this.rib;let o=this.nr*7;if(o+21>r.length)return;const p=(x,y,z)=>{r[o++]=x;r[o++]=y;r[o++]=z;r[o++]=c[0];r[o++]=c[1];r[o++]=c[2];r[o++]=c[3]};p(x0,y0,z0);p(x1,y1,z1);p(x2,y2,z2);this.nr+=3},
  setBld(id,c,d,h,base){const o=id*4,b=this.bst;if(c!==undefined)b[o]=c;if(d!==undefined)b[o+1]=d;if(h!==undefined)b[o+2]=h;if(base!==undefined)b[o+3]=base;this.bDirty=true},
  clearDecals(){const gl=this.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,this.fDc);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)},decQ:[],
  /* k: 0 mancha, 1 rodada. r=quemado g=tierra */
  decal(x,z,w,h,ang,r,g,k=0){if(this.decQ.length<200)this.decQ.push([x,z,w,h,ang,r,g,k])},
  flushDecals(){if(!this.decQ.length)return;const gl=this.gl,p=this.pDc,M=this.map;gl.bindFramebuffer(gl.FRAMEBUFFER,this.fDc);gl.viewport(0,0,2048,2048);gl.useProgram(p.p);gl.bindVertexArray(this.empty);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    for(const[x,z,w,h,a,r,g,k]of this.decQ){gl.uniform4f(p.u.uQ,(x-M[0])/M[2]*2-1,(z-M[1])/M[3]*2-1,w/M[2]*2,h/M[3]*2);gl.uniform1f(p.u.uA,a);gl.uniform4f(p.u.uC,r,g,0,(x*.013+z*.017)%1);gl.uniform1f(p.u.uK,k);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
    gl.disable(gl.BLEND);this.decQ.length=0},
  bind(p,n,t,k){const gl=this.gl,u=p.u['$'+n];if(u===undefined)return;gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(k||gl.TEXTURE_2D,t)},
  common(p){const gl=this.gl,u=p.u;gl.useProgram(p.p);if(u.uSun)gl.uniform3fv(u.uSun,this.sun);if(u.uSunC)gl.uniform3fv(u.uSunC,this.sunC);if(u.uTime)gl.uniform1f(u.uTime,this.time)},
  planes(m){const p=[];for(const[i,s]of[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]])p.push([m[3]+s*m[i],m[7]+s*m[4+i],m[11]+s*m[8+i],m[15]+s*m[12+i]]);return p},
  vis(P,m){for(const p of P){if(p[0]*(p[0]>0?m.max[0]:m.min[0])+p[1]*(p[1]>0?m.max[1]:m.min[1])+p[2]*(p[2]>0?m.max[2]:m.min[2])+p[3]<0)return false}return true},
  geometry(vp,pS,pI,shadow,setup){const gl=this.gl,P=this.planes(vp);
    if(!this.studio){setup(pS);gl.uniformMatrix4fv(pS.u.uVP,false,vp);for(const c of this.chunks){if(shadow&&c.noSh)continue;if(!this.vis(P,c))continue;gl.bindVertexArray(c.va);gl.drawElements(gl.TRIANGLES,c.n,gl.UNSIGNED_INT,0)}}
    setup(pI);gl.uniformMatrix4fv(pI.u.uVP,false,vp);
    const D=s=>{if(!s.n)return;if(s.dirty){gl.bindBuffer(gl.ARRAY_BUFFER,s.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,s.d.subarray(0,s.n*20));s.dirty=false}gl.bindVertexArray(s.va);gl.drawElementsInstanced(gl.TRIANGLES,s.m.n,gl.UNSIGNED_INT,0,s.n)};
    if(!this.studio)for(const s of this.statics)D(s);for(const s of this.dyn.values())D(s)},
  /* cam:{e:ojo,t:objetivo,fov}, P: Float32Array de partículas, np */
  render(cam,P,np,out){const gl=this.gl,W=this.W,H=this.H,r=this.R,asp=W/H;this.frame++;const st=this.studio;
    const V=M4.look(cam.e,cam.t,[0,1,0]),Pm=M4.persp(cam.fov,asp,this.nearF[0],this.nearF[1]),VP=M4.mul(Pm,V);this.VP=VP;this.IVP=M4.inv(VP);
    if(this.bDirty){gl.bindTexture(gl.TEXTURE_2D,this.tB);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,64,64,gl.RGBA,gl.FLOAT,this.bst);this.bDirty=false}
    if(this.fowDirty){gl.bindTexture(gl.TEXTURE_2D,this.tF);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,96,76,gl.RED,gl.UNSIGNED_BYTE,this.fow);this.fowDirty=false}
    this.flushDecals();gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
    // sombras
    if(!st){const dist=hyp(cam.e[0]-cam.t[0],cam.e[1]-cam.t[1],cam.e[2]-cam.t[2]);
      for(let i=0;i<2;i++){if(i&&this.frame%4!==1&&this.frame>4)continue;const R=i?clamp(dist*3.4,260,620):clamp(dist*.95,45,230),S=this.sun;const f=i?.35:.12,cx=cam.t[0]+(cam.t[0]-cam.e[0])*f,cz=cam.t[2]+(cam.t[2]-cam.e[2])*f,cy=cam.t[1];
        const D=700,LV=M4.look([S[0]*D,S[1]*D,S[2]*D],[0,0,0],[0,1,0]);let lx=LV[0]*cx+LV[4]*cy+LV[8]*cz,ly=LV[1]*cx+LV[5]*cy+LV[9]*cz;const tx=2*R/2048;lx=Math.round(lx/tx)*tx;ly=Math.round(ly/tx)*tx;LV[12]=-lx;LV[13]=-ly;
        const m=M4.mul(M4.ortho(R,R,1,1700),LV);this.shM[i]=m;const s=this.sh[i];gl.bindFramebuffer(gl.FRAMEBUFFER,s.f);gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2.2,4);
        this.geometry(m,this.zS,this.zI,true,p=>{this.common(p);this.bind(p,'tA',this.tA,gl.TEXTURE_2D_ARRAY);this.bind(p,'uBld',this.tB)});gl.disable(gl.POLYGON_OFFSET_FILL)}}
    // escena
    gl.bindFramebuffer(gl.FRAMEBUFFER,r.ms);gl.viewport(0,0,W,H);gl.clearColor(...(st?[.22,.215,.2,1]:[.5,.5,.5,1]));gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const L=this.lights.filter(l=>l.i>0).sort((a,b)=>b.i*b.r-a.i*a.r).slice(0,10),lp=new Float32Array(40),lc=new Float32Array(30);L.forEach((l,i)=>{lp.set([l.x,l.y,l.z,l.r],i*4);lc.set([l.c[0]*l.i,l.c[1]*l.i,l.c[2]*l.i],i*3)});
    const setup=p=>{this.common(p);const u=p.u;this.bind(p,'tA',this.tA,gl.TEXTURE_2D_ARRAY);this.bind(p,'tN',this.tN,gl.TEXTURE_2D_ARRAY);this.bind(p,'uBld',this.tB);this.bind(p,'tSplat',this.tSp);this.bind(p,'tDecal',this.tDc);this.bind(p,'tFow',this.tF);this.bind(p,'tS0',this.sh[0].t);this.bind(p,'tS1',this.sh[1].t);
      gl.uniformMatrix4fv(u.uS0,false,this.shM[0]);gl.uniformMatrix4fv(u.uS1,false,this.shM[1]);gl.uniform3fv(u.uEye,cam.e);gl.uniform4fv(u.uMap,this.map);gl.uniform4fv(u.uLP,lp);gl.uniform3fv(u.uLC,lc);if(u.uFoc)gl.uniform4f(u.uFoc,cam.t[0],cam.t[1],cam.t[2],st?0:cam.foc||0);gl.uniform1i(u.uNL,st?0:L.length);gl.uniform1f(u.uFogD,.00085);gl.uniform1f(u.uStudio,st)};
    this.geometry(VP,this.pS,this.pI,false,setup);
    if(!st){const p=this.pSky;this.common(p);gl.depthFunc(gl.LEQUAL);gl.uniformMatrix4fv(p.u.uIVP,false,this.IVP);gl.uniform3fv(p.u.uEye,cam.e);gl.bindVertexArray(this.empty);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS)}
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,r.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,r.fc);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,r.fd);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
    gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.bindVertexArray(this.empty);
    const FS=()=>gl.drawArrays(gl.TRIANGLES,0,3);
    if(this.q.ao){let p=this.pAO;this.common(p);gl.bindFramebuffer(gl.FRAMEBUFFER,r.fa);gl.viewport(0,0,W>>1,H>>1);this.bind(p,'tD',r.d);gl.uniformMatrix4fv(p.u.uIP,false,M4.inv(Pm));gl.uniform2f(p.u.uPx,1/W,1/H);gl.uniform1f(p.u.uPS,.5/Math.tan(cam.fov/2));FS();
      p=this.pBl;this.common(p);gl.bindFramebuffer(gl.FRAMEBUFFER,r.fb);this.bind(p,'t',r.a);gl.uniform2f(p.u.uPx,2/W,2/H);FS();
      p=this.pDn;this.common(p);gl.bindFramebuffer(gl.FRAMEBUFFER,r.fc);gl.viewport(0,0,W,H);gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.SRC_COLOR);this.bind(p,'t',r.b);gl.uniform2f(p.u.uPx,0,0);gl.uniform1f(p.u.uTh,0);FS();gl.disable(gl.BLEND)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,r.fc);gl.viewport(0,0,W,H);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    if(this.nr){const p=this.pRb;this.common(p);gl.uniformMatrix4fv(p.u.uVP,false,VP);this.bind(p,'tD',r.d);gl.uniform2f(p.u.uRes,W,H);gl.uniform2fv(p.u.uNF,this.nearF);gl.bindVertexArray(this.rv);gl.bindBuffer(gl.ARRAY_BUFFER,this.rb);gl.bufferData(gl.ARRAY_BUFFER,this.rib.subarray(0,this.nr*7),gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,this.nr)}
    if(np){const p=this.pPt;this.common(p);gl.uniformMatrix4fv(p.u.uVP,false,VP);gl.uniform3f(p.u.uR,V[0],V[4],V[8]);gl.uniform3f(p.u.uU,V[1],V[5],V[9]);gl.uniform3fv(p.u.uEye,cam.e);this.bind(p,'tD',r.d);this.bind(p,'tNo',this.tNo);gl.uniform2f(p.u.uRes,W,H);gl.uniform2fv(p.u.uNF,this.nearF);gl.bindVertexArray(this.pv);gl.bindBuffer(gl.ARRAY_BUFFER,this.pb);gl.bufferData(gl.ARRAY_BUFFER,P.subarray(0,np*16),gl.STREAM_DRAW);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,np)}
    gl.disable(gl.BLEND);gl.bindVertexArray(this.empty);
    {const p=this.pDn;this.common(p);let src=r.c,sw=W,sh=H;r.bl.forEach((b,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);this.bind(p,'t',src);gl.uniform2f(p.u.uPx,.5/sw,.5/sh);gl.uniform1f(p.u.uTh,i?0:1.15);FS();src=b.t;sw=b.w;sh=b.h});
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.uniform1f(p.u.uTh,0);for(let i=r.bl.length-2;i>=0;i--){const b=r.bl[i],s=r.bl[i+1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);this.bind(p,'t',s.t);gl.uniform2f(p.u.uPx,1/s.w,1/s.h);FS()}gl.disable(gl.BLEND)}
    {const p=this.pFn;this.common(p);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);this.bind(p,'t',r.c);this.bind(p,'tB',r.bl[0].t);gl.uniform2f(p.u.uPx,1/W,1/H);gl.uniform1f(p.u.uShake,this.shake);gl.uniform3fv(p.u.uFlash,this.flash);FS()}
    gl.depthMask(true);for(const s of this.dyn.values())s.n=0;this.nr=0},
  project(x,y,z){const m=this.VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=.1)return null;return[(m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5,.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5,w]},
  ray(sx,sy){const m=this.IVP,x=sx*2-1,y=1-sy*2,f=z=>{const w=m[3]*x+m[7]*y+m[11]*z+m[15];return[(m[0]*x+m[4]*y+m[8]*z+m[12])/w,(m[1]*x+m[5]*y+m[9]*z+m[13])/w,(m[2]*x+m[6]*y+m[10]*z+m[14])/w]};const a=f(-1),b=f(1),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hyp(...d);return{o:a,d:d.map(v=>v/l)}}
};
/* ruido de valor repetible */
const Noise={
  grid(n,s){const r=RNG(s),g=new Float32Array(n*n);for(let i=0;i<g.length;i++)g[i]=r();return g},
  layer(N,c,s,out,amp){const g=this.grid(c,s),k=c/N;for(let y=0;y<N;y++){const fy=y*k,iy=fy|0;let ty=fy-iy;ty=ty*ty*(3-2*ty);const r0=iy%c*c,r1=(iy+1)%c*c;for(let x=0;x<N;x++){const fx=x*k,ix=fx|0;let tx=fx-ix;tx=tx*tx*(3-2*tx);const a=ix%c,b=(ix+1)%c;out[y*N+x]+=amp*lerp(lerp(g[r0+a],g[r0+b],tx),lerp(g[r1+a],g[r1+b],tx),ty)}}},
  fbm(N,c,s,o=5){const out=new Float32Array(N*N);let a=.5,t=0;for(let i=0;i<o&&c<N;i++){this.layer(N,c,s+i*7,out,a);t+=a;a*=.5;c*=2}for(let i=0;i<out.length;i++)out[i]/=t;let mn=1,mx=0;for(const v of out){if(v<mn)mn=v;if(v>mx)mx=v}for(let i=0;i<out.length;i++)out[i]=(out[i]-mn)/(mx-mn);return out}
};
