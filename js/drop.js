// 방울: 화면의 선 위에 사는 물방울. 라이브러리 없이 WebGL 셰이더 하나로 그린다.
//  - 모양: 공 + 물방울 진동(2 · 3 · 4차). 진동 빠르기 비율은 실제 물방울(레일리)과 같게 1 : 1.94 : 3
//  - 빛: 앞면에서 한 번 꺾인 빛이 바로 뒤 화면에 닿는 곳의 색을 읽는다 → 뒤의 글자가 휘고 커져 보임
//  - 멈추면 그리기도 멈춘다(배터리). 가끔 한 번씩만 깨어난다
const FRAG = `
precision highp float;
uniform vec2 uC; uniform float uR;
uniform mat2 uMi; uniform vec3 uS;           // 세로 z 배율, 가장 작은 배율, 몸 크기
uniform vec4 uM34;                           // 3 · 4차 진동
uniform vec4 uSat[10]; uniform int uN; uniform float uK;
uniform float uG;                            // 발판 높이(방울 기준)
uniform vec4 uRip0, uRip1; uniform vec2 uRipT;
uniform sampler2D uTex; uniform vec4 uUv;
uniform vec4 uEye; uniform vec4 uEyeA; uniform vec4 uEyeB; // 자리·크기·뜬 정도 / 휜 정도·방향·걱정·간격 / 반짝임·늘어남
uniform vec3 uField; uniform float uLine, uDark, uShade, uWarm;
const float uDeep=.42;

float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float ripple(vec3 n,vec4 r,float t){
  if(r.w<.0005) return 0.;
  float a=acos(clamp(dot(n,r.xyz),-1.,1.)), f=t*2.1+.25;
  return r.w*sin(a*12.-t*25.)*(1.-smoothstep(f-.35,f,a))*exp(-a*.7);
}
float map(vec3 p){
  vec3 q=vec3(uMi*p.xy,p.z*uS.x);
  float l=length(q); vec3 n=q/max(l,1e-4);
  vec2 a=vec2(n.x*n.x-n.y*n.y,2.*n.x*n.y);
  vec2 b=vec2(a.x*n.x-a.y*n.y,a.x*n.y+a.y*n.x);
  vec2 c=vec2(a.x*a.x-a.y*a.y,2.*a.x*a.y);
  float w=1.+dot(uM34.xy,b)+dot(uM34.zw,c)+ripple(n,uRip0,uRipT.x)+ripple(n,uRip1,uRipT.y);
  float d=(l-w*uS.z)*uS.y;
  for(int i=0;i<10;i++){ if(i>=uN) break; d=smin(d,length(p-uSat[i].xyz)-uSat[i].w,uK); }
  return smax(d,uG-p.y,.16);
}
vec3 normal(vec3 p){
  vec2 e=vec2(.006,-.006);
  return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));
}
vec3 back(vec2 p){ return texture2D(uTex,uUv.xy+p*uUv.zw).rgb; }
float eyes(vec2 p,out vec2 hl){
  p-=uEye.xy; p/=uEye.z; p.y/=uEyeB.y; p.x*=uEyeB.y;
  float s=sign(p.x), x=abs(p.x)-uEyeA.w; hl=vec2(x*s,p.y);
  vec2 q=vec2(x,p.y);
  float o=max(uEye.w,.06);
  vec2 r=vec2(.098,.150*o+.012);
  float e=(length(q/r)-1.)*min(r.x,r.y)*(o<.5?1.:1.15);
  e=max(e,(q.y-.085*o-q.x*-.55)*.88-mix(.25,0.,uEyeA.z));     // 걱정: 눈꺼풀이 바깥으로 처짐
  float cv=mix(3.3,5.0,step(0.,uEyeA.y)), ay=(q.y+uEyeA.y*(q.x*q.x*cv-.035))/sqrt(1.+pow(2.*cv*q.x,2.));
  float arc=length(vec2(max(abs(q.x)-.105,0.),ay))-.030;        // 웃음 · 잠: 휜 선
  return mix(e,arc,uEyeA.x)*uEye.z;
}
#ifdef DOT
// 도트 방울 ('픽셀' 디자인): 모양과 출렁임은 똑같고, 도트 한 칸마다 정해진 색 몇 가지로만 칠함
uniform vec3 uInk, uPlain;
bool inside(vec2 p){ return p.y>uG && map(vec3(p,0.))<0.; }
void main(){
  vec2 p=(gl_FragCoord.xy-uC)/uR; float px=1./uR;
  if(!inside(p)){ // 바깥 한 칸은 외곽선 (바닥은 앉은 선이 대신함)
    bool ol=p.y>uG && (inside(p+vec2(px,0.))||inside(p-vec2(px,0.))||inside(p+vec2(0.,px))||inside(p-vec2(0.,px)));
    gl_FragColor=ol?vec4(uInk,1.):vec4(0.); return;
  }
  float t=0., d; for(int i=0;i<40;i++){ d=map(vec3(p,1.45-t)); if(d<.004) break; t+=d*.82; }
  vec3 P=vec3(p,1.45-t), N=normal(P); N.z=max(N.z,.02); N=normalize(N);
  vec3 lt=mix(uField,vec3(1.),.52), sh=mix(uField,uInk,.24), dp=mix(uField,uInk,.50), col=uField;
  float len=length(N.xy); vec2 nd=N.xy/max(len,1e-3);
  float q2=min(1.-N.z*N.z,1.); vec2 fl=-N.xy*(1.02+1.05*q2*q2)*uDeep*2.4; fl.y*=.50; if(uG>-4.) fl.y=max(fl.y,uG-uLine);
  if(distance(back(fl),uPlain)>.34) col=dp;                                   // 뒤집혀 비친 글자와 선
  float a=dot(nd,normalize(vec2(.62,-.78)));
  if(len>.80 && a<.35) col=mix(col,sh,.8);                                     // 빛 쪽 가장자리는 짙게
  if(a>.55 && len>.68 && len<.90) col=lt;                                      // 빛이 모이는 아래쪽 초승달
  vec2 h=vec2(dot(N.xy-vec2(-.40,.56),vec2(.82,.57)),dot(N.xy-vec2(-.40,.56),vec2(-.57,.82)));
  if(abs(h.x)<.24 && abs(h.y)<.11) col=vec3(1.);                               // 창문 빛
  if(length(N.xy-vec2(-.74,.20))<max(.07,px*.8)) col=vec3(1.);
  vec3 r2=refract(vec3(0.,0.,-1.),N,1./1.26); vec2 hl, pe=P.xy-r2.xy/r2.z*max(P.z-.30,0.);
  if(eyes(pe,hl)<px*.25){ col=uInk; if(uEye.w>.5 && uEyeA.x<.5 && hl.x<0. && hl.x>-.085-uEyeB.x*.03 && hl.y>.012) col=vec3(1.); }
  gl_FragColor=vec4(col,1.);
}
#elif defined(LOOK)
// 디자인에 맞춘 방울: 모양과 출렁임은 똑같고 그리는 재료만 다름. 1 오린 색종이 · 2 펜 삽화 · 3 노선도의 역
uniform vec3 uInk, uPaper; uniform float uCss;           // uCss: 화면 1px의 크기
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y); }
float flat2(vec2 p){ return map(vec3(p,0.)); }
float cut(float d,float px){ return 1.-smoothstep(-.6*px,.6*px,d); }
float quad(vec2 p,vec2 c,vec2 b,float a,float r){ p-=c; p=vec2(p.x*cos(a)+p.y*sin(a),p.y*cos(a)-p.x*sin(a)); p.x+=p.y*.22; vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
#if LOOK==1
// 가위로 오린 모양: 둥근 선이 살짝 각짐
float snip(vec2 p,float k,float s){ float a=atan(p.y,p.x); return flat2(p/k)*k+.016*k*abs(sin(a*4.5+s)); }
void main(){
  vec2 p=(gl_FragCoord.xy-uC)/uR; float px=1./uR, up=smoothstep(uG-px,uG+px,p.y);
  vec2 o=uEye.xy; // 겹친 종이는 눈처럼 조금 늦게 따라와서 어긋남
  vec2 s0=vec2(.055,-.075), c1=vec2(.05,-.07)+o*.55, c2=vec2(.13,-.19)+o*1.05;
  float d0=snip(p,1.,.4), d1=max(snip(p-c1,.80,1.7),d0+.07), d2=max(snip(p-c2,.52,2.9),d1+.07);
  float gr=(noise(gl_FragCoord.xy*.45*uCss*uR)-.5)*.05+(noise(gl_FragCoord.xy*.09*uCss*uR+7.)-.5)*.04;
  float sh=(1.-smoothstep(-.03,.10,snip(p-s0,1.,.4)))*.34*up;
  vec3 a=uField, b=mix(uField,uPaper,.40), c=mix(uField,uPaper,.70), col=a;
  #define SHADE(d) col*=1.-.30*(1.-smoothstep(-.02,.085,d))
  col=mix(col,mix(a,vec3(1.),.35),(1.-smoothstep(0.,1.6*uCss,abs(d0+1.*uCss)))*step(0.,dot(p,vec2(-.5,.8)))*.7);
  SHADE(max(snip(p-c1-s0*.8,.80,1.7),d0+.03)); col=mix(col,b,cut(d1,px));
  if(d1<0.){ SHADE(max(snip(p-c2-s0*.7,.52,2.9),d1+.03)); col=mix(col,c,cut(d2,px)); }
  float h=min(quad(p,vec2(-.36,.50)+o*.3,vec2(.25,.115),.55,.03),length(p-vec2(-.69,.16)-o*.3)-.065);
  float hs=min(quad(p-s0*.5,vec2(-.36,.50)+o*.3,vec2(.25,.115),.55,.03),length(p-s0*.5-vec2(-.69,.16)-o*.3)-.065);
  col*=1.-.24*(1.-smoothstep(-.01,.05,hs)); col=mix(col,uPaper,cut(h,px));
  vec2 hl; float es=eyes(p-s0*.42,hl); col*=1.-.26*(1.-smoothstep(-.01,.05,es));
  float e=eyes(p,hl); vec3 ink=uInk; if(uEyeA.x<.5){ float g=length((hl-vec2(-.030,.055*uEye.w))/vec2(1.,1.1))-.036; ink=mix(ink,uPaper,cut(g*uEye.z,px)*step(.5,uEye.w)); }
  col=mix(col,ink,cut(e,px)); col+=gr;
  float al=cut(d0,px)*up; vec4 bg=vec4(vec3(0.),sh);
  gl_FragColor=mix(bg,vec4(clamp(col,0.,1.),1.),al);
}
#elif LOOK==2
void main(){
  vec2 p=(gl_FragCoord.xy-uC)/uR; float px=1./uR, up=smoothstep(uG-px,uG+px,p.y);
  float wob=(noise(p*7.+3.)-.5)*.022, d0=flat2(p)+wob*.5;
  vec2 lt=normalize(vec2(-.55,.8)); float a=dot(normalize(p+1e-4),lt), w=(1.15-.55*a)*uCss*min(1.5,.75+.012/uCss); // 빛 반대쪽 선이 굵음
  float body=cut(d0,px)*up; if(body<=0.&&d0>px*2.){ gl_FragColor=vec4(0.); return; }
  float t=0.,d; for(int i=0;i<36;i++){ d=map(vec3(p,1.45-t)); if(d<.004) break; t+=d*.82; }
  vec3 N=normal(vec3(p,1.45-t)); N.z=max(N.z,.02); N=normalize(N); float len=length(N.xy); vec2 nd=N.xy/max(len,1e-3);
  // 물방울은 공과 반대: 빛 드는 위쪽 안이 어둡고, 빛이 지나가 모이는 아래쪽이 밝음
  float side=dot(nd,lt), tone=.92*smoothstep(.42,1.02,len)*smoothstep(-.55,.75,side)+.42*smoothstep(.90,.99,len);
  tone+=.34*smoothstep(.55,.72,len)*(1.-smoothstep(.72,.90,len))*smoothstep(.15,-.35,side)*smoothstep(-1.,-.55,side);
  float P=max(2.7*uCss,.045), aa=px/P*1.2;
  float l1=d0+w, l2=dot(p,vec2(.80,.60))+dot(N.xy,vec2(.80,.60))*.12+wob;             // 둘레를 따라 도는 결 + 짙은 데만 엇갈린 빗금
  float f1=abs(fract(l1/P)-.5)*2., f2=abs(fract(l2/P)-.5)*2.;
  float k=(1.-smoothstep(tone-aa,tone+aa,f1))*smoothstep(.02,.10,tone); float t2=(tone-.50)*1.3; k=max(k,(1.-smoothstep(t2-aa,t2+aa,f2))*step(.02,t2));
  vec2 o=uEye.xy*.3; float q=quad(p,vec2(-.38,.48)+o,vec2(.25,.125),.55,.05); k=mix(k,0.,cut(q-1.4*uCss,px)); k=max(k,cut(abs(q)-.38*uCss,px));
  if(uCss<.035){ vec2 z=p-vec2(-.38,.48)-o; z=vec2(z.x*cos(.55)+z.y*sin(.55),z.y*cos(.55)-z.x*sin(.55)); z.x+=z.y*.22; if(q<0.) k=max(k,cut(min(abs(z.x),abs(z.y))-.34*uCss,px)); }
  vec2 hl; float e=eyes(p,hl); k=mix(k,0.,cut(e-1.3*uCss,px));
  float ek=cut(e,px); if(uEyeA.x<.5) ek*=1.-cut((length((hl-vec2(-.030,.055*uEye.w))/vec2(1.,1.1))-.034)*uEye.z,px)*step(.5,uEye.w);
  k=max(k,ek); float hair=.9*uCss; k=max(k,cut(-(d0+w+hair),px)); k*=cut(d0+hair,px); // 검은 칸 앞에서도 모양이 보이게 맨 바깥은 종이색 한 줄
  gl_FragColor=vec4(mix(uPaper,uInk,k),1.)*body;
}
#else
void main(){
  vec2 p=(gl_FragCoord.xy-uC)/uR; float px=1./uR, up=smoothstep(uG-px,uG+px,p.y), d0=flat2(p);
  float w=max(.17,2.6*uCss); vec3 col=mix(uPaper,uField,cut(-(d0+w),px));
  float g=max(abs(d0+w+max(.115,1.8*uCss))-max(.028,.55*uCss),0.); vec2 n=normalize(p-uEye.xy*.2+1e-4);
  if(uCss<.05) col=mix(col,mix(uPaper,uField,.34),cut(g,px)*smoothstep(.90,.93,dot(n,normalize(vec2(-.62,.78)))));  // 물방울다운 빛 한 줄
  vec2 hl; float e=eyes(p,hl); vec3 ink=uInk; if(uEyeA.x<.5) ink=mix(ink,uPaper,cut((length((hl-vec2(-.030,.055*uEye.w))/vec2(1.,1.1))-.034)*uEye.z,px)*step(.5,uEye.w));
  col=mix(col,ink,cut(e,px));
  gl_FragColor=vec4(col,1.)*cut(d0,px)*up;
}
#endif
#else
void main(){
  vec2 p=(gl_FragCoord.xy-uC)/uR; float px=1./uR;
  float top=1.45, t=0., m=1e3, zm=0., d; bool hit=false;
  for(int i=0;i<56;i++){
    vec3 o=vec3(p,top-t); d=map(o);
    if(d<m){m=d;zm=o.z;}
    if(d<.0025){hit=true;break;}
    t+=d*.82; if(t>top*2.) break;
  }
  float cov=hit?1.:1.-smoothstep(0.,1.6*px,m);
  // 뒤 벽에 지는 그림자와, 방울을 지나 모인 빛
  vec2 sp=uMi*(p-vec2(.13,-.10)); float sl=length(sp)/uS.z;
  float sh=(1.-smoothstep(.72,1.28,sl))*.30*uShade;
  float ca=smoothstep(.35,1.,dot(normalize(p+1e-4),normalize(vec2(.75,-.62))))*(1.-smoothstep(.0,.20,abs(length(uMi*(p-vec2(.05,-.04)))/uS.z-1.06)))*.24*uShade;
  float up=smoothstep(uG-px,uG+px,p.y);
  vec3 sc=uField*.18; vec4 bg=vec4(sc*sh+mix(uField,vec3(1.),.8)*ca,sh)*up;
  // 발판 선 위에 비친 빛
  float gl=exp(-pow((p.x-.16)/(.42*uS.z),2.))*(1.-up)*smoothstep(uG-.15,uG-.02,p.y)*uShade*step(-4.,uG);
  bg.rgb+=mix(uField,vec3(1.),.45)*gl*.75;
  if(cov<=0.){ gl_FragColor=bg; return; }

  vec3 P=vec3(p,hit?top-t:zm), N=normal(P), V=vec3(0.,0.,-1.);
  N.z=max(N.z,.02); N=normalize(N);
  vec3 r2=refract(V,N,1./1.26); // 물속에서 꺾인 빛
  // 공 렌즈: 먼 뒤 화면이 뒤집혀 작게 맺힘 (진짜 물방울 사진처럼)
  float q2=min(1.-N.z*N.z,1.); vec2 fl=-N.xy*(1.02+1.05*q2*q2)*uDeep*2.4; fl.y*=.50; if(uG>-4.) fl.y=max(fl.y,uG-uLine);
  vec3 col=vec3(back(fl*.985).r,back(fl).g,back(fl*1.02).b); // 가장자리에서 색이 살짝 갈라짐
  col=mix(col,max(col,uField),uDark); // 어두운 바탕 위에서도 눈이 보이게
  float body=clamp((P.z+.2)*.8,0.,1.);
  col*=exp(-body*mix(mix(vec3(.17,.055,.02),vec3(.0,.05,.10),uWarm),mix(vec3(.10,.03,.0),vec3(.0,.03,.06),uWarm),uDark));            // 물 두께만큼 아주 옅은 물빛
  vec3 glow=mix(uField,vec3(1.),mix(.82,.55,uDark));
  vec3 L=normalize(vec3(-.52,.72,.46));
  vec2 nd=N.xy/max(length(N.xy),1e-3);
  float rim=pow(1.-N.z,1.75), side=.5+.5*dot(nd,normalize(L.xy));
  float bot=pow(max(dot(N,normalize(vec3(.50,-.60,.62))),0.),4.2);
  col=mix(col,glow,bot*.72);                                             // 빛이 모이는 아래쪽
  col=mix(col,uField*uField*mix(vec3(.32),vec3(.62,.46,.40),uWarm),rim*mix(.10,.88,side*side));                    // 빛 쪽 가장자리는 어둡게
  col+=glow*rim*pow(1.-side,2.)*.35;
  col=mix(col,uField*.22,.55*exp(-max(P.y-uG,0.)*11.)*step(-4.,uG));           // 발판에 닿은 자리

  // 물속의 눈
  float ez=.30; vec2 pe=P.xy-r2.xy/r2.z*max(P.z-ez,0.); vec2 hl;
  float e=eyes(pe,hl), aa=1.8*px;
  float es=1.-smoothstep(-.02,mix(.11,.045,uEyeA.x),eyes(pe-vec2(.035,-.045),hl)); col*=1.-.16*es;
  e=eyes(pe,hl); float em=1.-smoothstep(-aa,aa,e);
  vec3 ink=mix(vec3(.035,.060,.135),vec3(.012,.022,.055),uDark);
  ink=mix(ink,mix(ink,uField,.55),smoothstep(.02,-.17,hl.y)*(1.-uEyeA.x)*.75);
  float open=clamp(uEye.w,0.,1.)*(1.-uEyeA.x);
  float k1=1.-smoothstep(.030,.030+aa/uEye.z*1.4,length((hl-vec2(-.032,.058*uEye.w))/vec2(1.,1.15))-.008*uEyeB.x);
  float k2=1.-smoothstep(.013,.013+aa/uEye.z*1.4,length(hl-vec2(.034,-.052*uEye.w))-.010*uEyeB.x);
  ink=mix(ink,vec3(1.),max(k1,k2*.8)*open);
  col=mix(col,ink,em*.97);

  // 겉에 비친 빛
  vec3 R=reflect(V,N);
  float F=.02+.98*pow(1.-N.z,5.);
  vec3 sky=mix(mix(uField,vec3(1.),.55),vec3(1.),smoothstep(0.,.8,R.y)); 
  vec3 env=mix(uField*.30,sky,smoothstep(-.30,.20,R.y)); env=mix(env,env*vec3(.45,.55,.70),uDark);
  col=mix(col,env,F*.62);
  vec3 A=normalize(vec3(-.50,.80,.30)), X=normalize(cross(vec3(0.,1.,0.),A)), Y=cross(A,X);
  float c=dot(R,A);
  if(c>.05){ vec2 w=vec2(dot(R,X),dot(R,Y))/c; vec2 b=abs(w)-vec2(.30,.15);    // 부드러운 창문 모양
    float s=length(max(b,0.))+min(max(b.x,b.y),0.)-.13;
    col+=vec3(1.)*(1.-smoothstep(-.05,.06,s))*mix(.62,1.,clamp(.5+w.y*1.6,0.,1.))*.95; }
  
  col=mix(col,vec3(1.),smoothstep(.62,.80,length(N.xy))*(1.-smoothstep(.86,.97,length(N.xy)))*smoothstep(.86,.985,dot(nd,normalize(vec2(.66,-.75))))*.80);
  col=min(col,1.);
  gl_FragColor=mix(bg,vec4(col,1.),cov);
}
#endif
`;
const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const lerpK = (k, dt) => 1 - Math.exp(-k * dt);

// ---------- 뒤 화면 베끼기: 방울에 비칠 색·선·글자를 방울 둘레만 2D 캔버스에 다시 그림 ----------
class Behind {
  constructor(root) { this.root = root; this.items = []; this.dirty = true; this.at = -1e9; this.cv = document.createElement('canvas'); this.g = this.cv.getContext('2d'); }
  build() {
    if (this.flat) { // 작은 방울: 뒤에는 바탕색뿐
      let e = this.root; while (e && /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(e).backgroundColor)) e = e.parentElement;
      this.bg = e ? getComputedStyle(e).backgroundColor : '#fff'; this.items = []; this.dirty = false; this.at = performance.now(); return;
    }
    const part = this.part && this.items.length ? this.part : null, out = [], O = this.root.getBoundingClientRect(), g = this.g;
    const walk = (el, clip, sc, ord) => {
      const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || el.dataset?.nolens != null) return;
      if (cs.zIndex !== 'auto' && (cs.position !== 'static' || ord.length)) ord = [...ord, +cs.zIndex];
      let r = el.getBoundingClientRect(); if (el.dataset?.lens != null) { const w = el.offsetWidth; r = { left: r.left + r.width / 2 - w / 2, top: r.top, width: w, height: r.height }; } // 방울 뒤에 줄어들어 숨은 줄표도 늘 제 크기로 비침
      const x = r.left - O.left, y = r.top - O.top;
      if (clip && (y > clip.y + clip.h + 40 || y + r.height < clip.y - 40)) return;
      const rad = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map(v => Math.min(parseFloat(v) || 0, r.height / 2));
      const a = parseFloat(cs.opacity);
      if (!/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor)) out.push({ k: 0, x, y, w: r.width, h: r.height, c: cs.backgroundColor, rad, a, clip, sc, ord, el });
      const bb = parseFloat(cs.borderBottomWidth); if (bb && cs.borderBottomStyle !== 'none') out.push({ k: 0, x, y: y + r.height - bb, w: r.width, h: bb, c: cs.borderBottomColor, a, clip, sc, ord, el });
      const scr = /auto|scroll/.test(cs.overflowY), up = scr && el.scrollHeight > el.clientHeight + 2; let cl = clip; // 겹친 스크롤 칸은 함께 보이는 데만
      if (scr) { const a = clip || { x: -1e5, y: -1e5, w: 2e5, h: 2e5 }, l = Math.max(x, a.x), t = Math.max(y, a.y); cl = { x: l, y: t, w: Math.max(Math.min(x + r.width, a.x + a.w) - l, 0), h: Math.max(Math.min(y + r.height, a.y + a.h) - t, 0) }; }
      const s2 = up ? el : sc;
      let font = null;
      for (const n of el.childNodes) {
        if (n.nodeType === 1) { if (n.tagName !== 'svg') walk(n, cl, s2, ord); continue; }
        if (n.nodeType !== 3 || !n.data.trim()) continue;
        if (!font) { font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.font = font; font = { f: font, asc: g.measureText('가').fontBoundingBoxAscent || parseFloat(cs.fontSize) * .9, des: g.measureText('가').fontBoundingBoxDescent || parseFloat(cs.fontSize) * .25, ls: cs.letterSpacing }; }
        const re = /\S+/g; let m; const rg = document.createRange();
        while ((m = re.exec(n.data))) {
          rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const b = rg.getBoundingClientRect(); if (!b.width) continue;
          out.push({ k: 1, x: b.left - O.left, y: b.top - O.top, w: b.width, h: b.height, t: m[0], f: font, c: cs.color, a, clip: cl, sc: s2, ord, el });
        }
      }
    };
    walk(part || this.root, null, null, []);
    for (const i of out) if (i.sc) i.s0 = i.sc.scrollTop;
    if (part) out.unshift(...this.items.filter(i => !part.contains(i.el)));
    out.sort((a, b) => { for (let k = 0; k < 4; k++) { const d = (a.ord[k] || 0) - (b.ord[k] || 0); if (d) return d; } return 0; }); // z-index 순서 (같으면 문서 순서 그대로)
    this.bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#fff';
    this.items = out; this.dirty = false; this.at = performance.now();
  }
  paint(x, y, w, h, scale) {
    if (this.dirty && performance.now() - this.at > (this.fast ? 0 : 70)) this.build();
    const cv = this.cv, g = this.g, W = Math.ceil(w * scale), H = Math.ceil(h * scale);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    g.setTransform(scale, 0, 0, scale, -x * scale, -y * scale); g.globalAlpha = 1; g.fillStyle = this.bg; g.fillRect(x, y, w, h);
    for (const i of this.items) {
      const iy = i.sc ? i.y - (i.sc.scrollTop - i.s0) : i.y;
      if (i.x > x + w || i.x + i.w < x || iy > y + h || iy + i.h < y) continue;
      if (i.clip) { g.save(); g.beginPath(); g.rect(i.clip.x, i.clip.y, i.clip.w, i.clip.h); g.clip(); }
      g.globalAlpha = i.a; g.fillStyle = i.c;
      if (i.k) { g.font = i.f.f; if ('letterSpacing' in g) g.letterSpacing = i.f.ls === 'normal' ? '0px' : i.f.ls; const z = i.h / (i.f.asc + i.f.des); if (Math.abs(z - 1) < .06) g.fillText(i.t, i.x, iy + i.f.asc); else { g.save(); g.translate(i.x, iy); g.scale(z, z); g.fillText(i.t, 0, i.f.asc); g.restore(); } } // 접히는 중이라 커지거나 작아진 글자
      else if (i.rad && i.rad.some(Boolean) && g.roundRect) { g.beginPath(); g.roundRect(i.x, iy, i.w, i.h, i.rad); g.fill(); }
      else g.fillRect(i.x, iy, i.w, i.h);
      if (i.clip) g.restore();
    }
    return cv;
  }
}

const MOODS = { // 뜬 정도, 휜 선, 휜 방향(+웃음 -잠), 걱정, 크기, 반짝임, 앉은 높이, 시선
  idle: { open: 1, arc: 0, dir: 1, sad: 0, size: 1, shine: 0, sit: 1, look: [0, 0] },
  happy: { open: 1, arc: 1, dir: 1, sad: 0, size: 1.08, shine: 0, sit: 1.03, look: [0, .04] },
  worry: { open: .92, arc: 0, dir: 1, sad: 1, size: .98, shine: 0, sit: .93, look: [-.05, -.07] },
  cheer: { open: 1.16, arc: 0, dir: 1, sad: 0, size: 1.12, shine: 1, sit: 1.05, look: [0, .06] },
  sleepy: { open: .3, arc: 1, dir: -1, sad: 0, size: .98, shine: 0, sit: .70, look: [0, -.06] },
  think: { open: 1, arc: 0, dir: 1, sad: 0, size: 1, shine: 0, sit: 1, look: [.12, .13] },
  read: { open: .8, arc: 0, dir: 1, sad: 0, size: 1, shine: 0, sit: .97, look: [.04, -.13] },
};

export class Drop {
  // root: 방울이 돌아다니는 칸(position이 있어야 함) · home(): {x, y, r} 머리 선 위 자리
  // flat: 정답 시트처럼 작게 나오는 방울 (만질 수 없고, 비치는 건 바탕색뿐)
  constructor(root, { home, still = false, flat = false } = {}) {
    this.flat = flat; this.root = root; this.homeOf = home; this.still = still;
    this.tilt = 0; this.gx = 0; // 폰을 기울인 정도 -1 왼쪽 ~ 1 오른쪽
    this.cv = document.createElement('canvas'); this.cv.className = 'drop-cv'; this.cv.dataset.nolens = ''; this.cv.setAttribute('aria-hidden', 'true');
    this.hit = document.createElement('button'); this.hit.type = 'button'; this.hit.className = 'drop-hit'; this.hit.dataset.nolens = ''; this.hit.setAttribute('aria-label', '방울 만지기');
    root.append(this.cv); if (!flat) root.append(this.hit);
    this.behind = new Behind(root); this.behind.flat = flat;
    this.mood = 'idle'; this.e = { ...MOODS.idle, look: [0, 0], blink: 1 }; this.blinkT = 9;
    this.b = { x: 0, h: 0, r: 40, vx: 0, sx: 1 };
    // 출렁임: q 자리, v 속도 (0 세로 눌림 · 1 기욺 · 2~5 3 · 4차 진동)
    this.q = [0, 0, 0, 0, 0, 0]; this.v = [0, 0, 0, 0, 0, 0];
    this.lean = 0; this.st = 0; this.sd = [0, 1]; // 날 때 늘어남과 그 방향
    this.eye = { x: 0, y: 0, vx: 0, vy: 0 };
    this.rip = [{ a: 0, t: 9, d: [0, 0, 1] }, { a: 0, t: 9, d: [0, 0, 1] }]; this.ri = 0;
    this.sats = []; this.pull = null; this.where = 'home'; this.ground = null; this.path = null;
    try { this.ok = this.init(); } catch (e) { console.warn('방울을 그릴 수 없어요', e); this.ok = false; }
    // 다른 앱을 오래 쓰다 오면 폰이 그림 자리를 거둬 갈 수 있음 → 돌아오면 다시 준비
    this.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false; cancelAnimationFrame(this.raf); this.raf = 0; });
    this.cv.addEventListener('webglcontextrestored', () => { try { this.ok = this.init(); } catch { this.ok = false; } this.resize(); });
    if (!flat) this.bind(); this.resize();
  }
  init() {
    this.look2 = this.lookOf(); this.dot = this.dotOf(); // 도트 한 칸의 크기(px). 0이면 부드러운 방울
    const gl = this.gl = this.cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!gl) return false;
    const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = this.pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, (this.dot ? '#define DOT\n' : this.look2 ? `#define LOOK ${this.look2}\n` : '') + FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    this.u = {}; const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(pr, i).name; this.u[nm.replace('[0]', '')] = gl.getUniformLocation(pr, nm); }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    return true;
  }
  lookOf() { return { paper: 1, pen: 2, station: 3 }[getComputedStyle(this.cv).getPropertyValue('--drop-look').trim()] || 0; }
  dotOf() { return parseFloat(getComputedStyle(this.cv).getPropertyValue('--drop-dot')) || 0; }
  resize() {
    const dot = this.dotOf(); if (this.ok && (dot !== this.dot || this.lookOf() !== this.look2)) { try { this.ok = this.init(); } catch (e) { console.warn(e); this.ok = false; } this.col = null; } // 디자인을 바꿨을 때
    const r = this.root.getBoundingClientRect(); this.W = r.width; this.H = r.height; this.dpr = dot ? 1 / dot : Math.min(devicePixelRatio || 1, this.cap || 2.5);
    const cw = dot ? Math.ceil(r.width / dot) : Math.round(r.width * this.dpr), ch = dot ? Math.ceil(r.height / dot) : Math.round(r.height * this.dpr);
    this.cv.style.width = dot ? cw * dot + 'px' : ''; this.cv.style.height = dot ? ch * dot + 'px' : ''; if (this.cv.width !== cw || this.cv.height !== ch) { this.cv.width = cw; this.cv.height = ch; this.blank = true; }
    this.behind.dirty = true; this.behind.at = -1e9; this.colors();
    if (this.where === 'home' && !this.path) { const h = this.homeOf(); this.b.x = h.x; this.b.r = h.r; }
    if (this.blank && this.raf && this.gy != null) { this.blank = false; this.draw(); } // 크기를 바꾸면 지워지므로 같은 장면에서 바로 다시 그림
    this.wake();
  }
  colors() {
    const cs = getComputedStyle(document.documentElement), p = this.p2 = this.p2 || document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const rgb = this.rgb = v => { p.clearRect(0, 0, 1, 1); p.fillStyle = v; p.fillRect(0, 0, 1, 1); return [...p.getImageData(0, 0, 1, 1).data].slice(0, 3).map(n => n / 255); };
    this.cBg = rgb(cs.getPropertyValue('--bg').trim() || '#fff'); p.fillStyle = cs.getPropertyValue('--field').trim() || '#9ad2ff'; p.fillRect(0, 0, 1, 1); this.cField = [...p.getImageData(0, 0, 1, 1).data].slice(0, 3).map(n => n / 255); // 글라스의 머리 칸은 반투명이라 바탕 위에 겹쳐서 읽음
    this.cDrop = rgb(getComputedStyle(this.cv).color); this.cInk = rgb(cs.getPropertyValue('--drop-ink').trim() || '#0e1836'); // 물빛은 디자인마다 (style.css --drop)
    this.cPaper = rgb(cs.getPropertyValue('--drop-paper').trim() || '#fff'); const out = getComputedStyle(this.cv).getPropertyValue('--drop-out').trim(); this.cOut = rgb(out || '#fff'); this.hasOut = !!out; // 놓인 칸에서 읽음: 칸마다 다르게 정할 수 있음
    const night = document.documentElement.dataset.theme === 'dark', lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
    this.dkHome = lum(this.cField) < (night ? .55 : .45) ? 1 : 0; this.dkOut = lum(this.cBg) < .42 ? 1 : 0; // 뒤가 어두우면 물이 스스로 밝아짐: 머리 칸과 이야기 칸을 따로 봄
    if (this.dark == null || !this.raf) this.dark = this.where === 'home' ? this.dkHome : this.dkOut;
    this.col = [...this.cDrop];
  }
  refresh() { this.behind.dirty = true; this.wake(); }

  // ---------- 밖에서 부르는 것 ----------
  setMood(m, hold = 0) { if (!MOODS[m]) return; clearTimeout(this.moodT); if (m !== this.mood) { this.mood = m; if (!this.still) this.kick(m === 'cheer' || m === 'happy' ? 2.2 : m === 'sleepy' ? -2.6 : -1.2); this.squint(); } if (hold) this.moodT = setTimeout(() => this.setMood('idle'), hold); this.wake(); }
  squint() { this.blinkT = 0; }
  kick(v, side = 0) { this.v[0] += v; this.v[1] += side; this.v[4] += v * .35; this.wake(); }
  poke(px, py, amp = 1) { // 화면 좌표(칸 기준)를 누름: 그 자리에서 물결이 퍼짐
    const c = this.center(), x = (px - c.x) / this.b.r, y = -(py - c.y) / this.b.r, l = Math.hypot(x, y), k = l > .95 ? .95 / l : 1;
    const dx = x * k, dy = y * k, d = [dx, dy, Math.sqrt(Math.max(1 - dx * dx - dy * dy, .02))];
    this.ri ^= 1; this.rip[this.ri] = { a: .030 * amp, t: 0, d };
    const a = Math.atan2(dy, dx), e = Math.hypot(dx, dy);
    this.v[0] -= 3.4 * amp * (.45 + Math.abs(dy) * .8); this.v[1] -= dx * 4.2 * amp;
    this.v[2] -= Math.cos(3 * a) * e * 1.5 * amp; this.v[3] -= Math.sin(3 * a) * e * 1.5 * amp; this.v[4] -= Math.cos(4 * a) * e * 1.3 * amp; this.v[5] -= Math.sin(4 * a) * e * 1.3 * amp;
    this.wake();
  }
  hop(n = 1, up = .55) { if (this.still) { this.setMood('happy', 1200); return Promise.resolve(); } return (async () => { for (let i = 0; i < n; i++) await this.jump({ up: up * (1 - i * .16) }); })(); }
  // 뛰어 옮겨 가기. to(): {x, y, r} 매 장면 다시 물어봄(이야기가 밀려 올라가도 정확히 앉음)
  jump({ to, up = 1, T, land } = {}) {
    const from = this.spot(), dest = to || (() => { const g = this.groundOf(); return { x: g.x, y: g.y, r: g.r }; });
    return new Promise(res => { this.path = { t: 0, pre: .15, from, to: dest, up, T: T || (to ? .62 : .46 * Math.sqrt(up / .55)), res: () => { land && land(); res(); } }; this.wake(); });
  }
  async goTo(ground, where) { // ground(): {x0, x1, y, r}
    this.ground2 = ground; const x = g => clamp(this.landX ?? mix(g.x0, g.x1, .5), g.x0, g.x1);
    if (this.still) { this.ground = ground; this.where = where; const g = ground(); this.b.x = x(g); this.b.r = g.r; this.wake(); return; }
    await this.jump({ to: () => { const g = ground(); return { x: x(g), y: g.y, r: g.r }; }, up: 1, land: () => { this.ground = ground; this.where = where; } });
  }
  // 돌아가기: 아래로 뛰어내려 화면 밖으로 사라졌다가, 머리 위에서 떨어짐. top(): 위에서 나타나는 순간
  async goHome(top) {
    if (this.path && this.path.fall) return this.falling; if (this.where === 'home' && !this.path) return;
    if (this.still) { top && top(); this.where = 'home'; this.ground = null; const h = this.homeOf(); this.b.x = h.x; this.b.r = h.r; this.wake(); return; }
    const from = this.spot(); this.where = 'home';
    return this.falling = new Promise(res => { this.path = { t: 0, pre: .15, T: 1, from, fall: 1, y: from.y, vy: -Math.sqrt(2 * 2600 * from.r * 1.5), top, res: () => { this.ground = null; this.b.vx = 0; res(); } }; this.wake(); });
  }
  // 처음 나타날 때: 머리 위에서 떨어짐
  enter(top) {
    if (this.still || !this.ok) { top && top(); this.wake(); return Promise.resolve(); }
    const h = this.homeOf(); this.reset(); this.b.x = h.x; this.b.r = h.r; this.gy = -h.r;
    return this.falling = new Promise(res => { this.path = { t: 0, pre: 0, T: 1, from: this.spot(), fall: 2, gap: .3, y: -h.r * .8, vy: 260, top, res }; this.wake(); });
  }
  // 하던 것을 멈추고 바로 제자리로
  reset() {
    const h = this.homeOf(); this.path = this.pull = this.ground = this.gaze = this.glance = null; this.where = 'home'; this.sats = []; this.air = 0; this.st = 0; this.gu = 0; this.gp = null;
    this.q.fill(0); this.v.fill(0); this.b.x = h.x; this.b.r = h.r; this.b.h = 0; this.b.vx = 0; this.gy = h.y; this.cx = this.cy = null; this.eye = { x: 0, y: 0, vx: 0, vy: 0 }; for (const r of this.rip) r.t = 9;
  }
  look(x, y) { this.gaze = x == null ? null : [x, y]; this.wake(); } // 칸 기준 좌표를 바라봄
  slosh(dx, dy) { this.v[1] += clamp(dx, -6, 6); this.v[0] += clamp(dy, -5, 5); this.v[3] += clamp(dx, -6, 6) * .4; this.wake(); }

  // ---------- 자리 ----------
  groundOf() { if (this.where === 'home' || !this.ground) { const h = this.homeOf(); return { x: h.x, y: h.y, r: h.r, x0: h.x, x1: h.x }; } const g = this.ground(); return { ...g, x: clamp(this.b.x, g.x0, g.x1) }; }
  spot() { const g = this.groundOf(); return { x: this.b.x, y: g.y, r: this.b.r }; }
  sy() { return Math.max(.38, (this.e.sit * .94) * Math.exp(this.q[0])); }
  center() { const y = (this.gy ?? this.groundOf().y) - this.b.h; return { x: this.b.x, y: y - this.b.r * this.body() * this.sy() * .90 }; }
  body() { let s = 0; for (const a of this.sats) s += (a.r / this.b.r) ** 3; return Math.cbrt(clamp(1 - s, .16, 1)); }

  // ---------- 움직임 ----------
  wake() { if (this.raf || !this.ok) return; this.last = 0; this.calm = 0; this.raf = requestAnimationFrame(t => this.tick(t)); }
  sleep() { clearTimeout(this.napT); cancelAnimationFrame(this.raf); this.raf = 0; } // 안 보이는 동안은 아무것도 안 함
  nap() { // 가끔 한 번: 깜빡이고 살짝 출렁
    clearTimeout(this.napT); if (this.still) return;
    this.napT = setTimeout(() => { if (!document.hidden && this.root.offsetParent !== null) { this.squint(); this.v[0] += .55; this.v[1] += (Math.random() - .5) * 1.1; if (Math.random() < .35 && this.mood === 'idle') { const s = Math.random() < .5 ? -1 : 1; this.glance = [s * .13, .02]; setTimeout(() => { this.glance = null; this.wake(); }, 900); } this.wake(); } this.nap(); }, 3600 + Math.random() * 3600);
  }
  tick(now) {
    this.raf = 0; if (!this.cv.clientWidth || !(this.homeOf().r > 0)) { this.last = 0; return; } // 안 보이는 칸(닫힌 정답 시트 등): 크기 0으로 나누지 않게
    this.before && this.before(now); const real = this.last ? (now - this.last) / 1000 : 1 / 60; this.last = now;
    // 느린 기기에서는 그리는 촘촘함만 낮춤 (움직임은 그대로)
    if (this.lag == null) this.lag = 1 / 60; if (real < .2) this.lag += (real - this.lag) * .06; if (this.lag > .024 && (this.cap || 2.5) > 1.4 && (this.n = (this.n || 0) + 1) > 50) { this.n = 0; this.cap = Math.max(1.4, (this.cap || 2.5) - .4); this.lag = 1 / 60; this.resize(); }
    this.step(Math.min(real, .05)); this.draw();
    if (this.busy()) { this.raf = this.raf || requestAnimationFrame(t => this.tick(t)); } else if (!this.raf) this.last = 0;
  }
  busy() {
    if (this.before || this.path || this.pull || this.sats.length || this.blinkT < .35) { this.calm = 0; return true; }
    let e = Math.abs(this.eye.vx) + Math.abs(this.eye.vy) + Math.abs(this.b.vx) / 40 + Math.abs(this.gu || 0) * .1 + (this.settle || 0); for (let i = 0; i < 6; i++) e += Math.abs(this.v[i]) * .25 + Math.abs(this.q[i] - (i === 1 ? this.lean : 0)) * .5; for (const r of this.rip) if (r.t < 1.6) e += r.a;
    this.calm = e < .012 ? this.calm + 1 : 0; return this.calm < 8;
  }
  step(dt) {
    if (!(dt > 0)) return;
    const b = this.b, m = MOODS[this.mood];
    // 표정
    const k = lerpK(13, dt), e = this.e, o0 = e.open + e.arc + e.sit + e.size; for (const n of ['open', 'arc', 'dir', 'sad', 'size', 'shine']) e[n] += (m[n] - e[n]) * k; e.sit += (m.sit - e.sit) * lerpK(7, dt); this.settle = Math.abs(o0 - (e.open + e.arc + e.sit + e.size)) * 3;
    this.blinkT += dt; e.blink = this.blinkT < .07 ? 1 - this.blinkT / .07 : this.blinkT < .19 ? (this.blinkT - .07) / .12 : 1;
    // 옮겨 가기
    let vyPx = 0; const x0 = b.x;
    if (this.path) {
      const p = this.path; p.t += dt; this.gp = null; this.gu = 0;
      if (p.t < p.pre) { this.q[0] += (-.36 * Math.sin(p.t / p.pre * Math.PI * .5) - this.q[0]) * lerpK(30, dt); this.v[0] = 0; this.gy = this.groundOf0(p); }
      else if (p.fall) this.plunge(p, dt);
      else {
        if (!p.off) { p.off = 1; this.v[0] = 3.5; this.eyeJolt = 1; }
        const u = Math.min((p.t - p.pre) / p.T, 1), d = p.to(), fy = p.from.y, apex = p.up * Math.max(b.r, p.from.r, d.r) * (Math.abs(d.y - fy) > 40 ? 1.1 : 2.4);
        // 위로 솟았다 떨어지는 길: 꼭대기까지 가는 시간과 떨어지는 시간을 높이에 맞게 나눔
        const top = Math.max(Math.min(fy, d.y) - apex, Math.min(Math.min(fy, d.y) - 6, Math.max(p.from.r, d.r) * 2.15 + 2)), hu = fy - top, hd = d.y - top, a = Math.sqrt(hu) / (Math.sqrt(hu) + Math.sqrt(hd)), g = 2 * hu / (a * a);
        const y = fy - (2 * hu / a) * u + g * u * u / 2; vyPx = (-(2 * hu / a) + g * u) / p.T;
        b.x = mix(p.from.x, d.x, u); b.r = mix(p.from.r, d.r, u * u * (3 - 2 * u)); this.gy = u < a ? fy : d.y; if (u >= a && d.y < fy) this.gy = d.y; b.h = Math.max(this.gy - y, 0); this.air = u >= a && y < d.y - b.r * .02 ? 1 : u < a ? 1 : 0;
        const vx = (d.x - p.from.x) / p.T, sp = Math.hypot(vx, vyPx), want = clamp(sp / (b.r * 40), 0, .2); this.st += (want - this.st) * lerpK(22, dt); if (sp > 1) this.sd = [vx / sp, -vyPx / sp];
        if (u >= 1) { b.h = 0; this.path = null; this.air = 0; p.res(); const hit = clamp(vyPx / (b.r * 9), 1, 7.5); this.v[0] -= hit * 1.25; this.v[1] += clamp(vx / b.r, -4, 4) * .55; this.v[4] += hit * .35; this.v[2] += (Math.random() - .5) * hit * .4; b.vx = 0; this.st *= .3; this.drip(hit); }
      }
    } else {
      this.st += -this.st * lerpK(20, dt); const g = this.groundOf();
      // 발판이 움직이면(머리 접기 · 이야기가 밀려 올라감) 그 힘을 바로 받음: 밀려 올라가기 시작하면 눌리고, 느려지면 위로 늘어남
      const gd = g.y - (this.gp ?? g.y); this.gp = g.y; const hop = Math.abs(gd) > b.r * 1.5, up = hop ? 0 : clamp(-gd / dt / b.r, -16, 16), u0 = this.gu || 0; this.gu = u0 + (up - u0) * lerpK(34, dt); this.v[0] -= (this.gu - u0) * .52; this.v[4] += (this.gu - u0) * .10;
      this.gy = g.y; b.h = 0; this.air = 0;
      if (this.where !== 'home' && this.ground) {
        b.r += (g.r - b.r) * lerpK(10, dt); b.vx *= Math.exp(-6 * dt);
        b.x += b.vx * dt;
        if (b.x < g.x0) { this.bump(b.vx, -1); b.x = g.x0; b.vx *= -.35; } if (b.x > g.x1) { this.bump(b.vx, 1); b.x = g.x1; b.vx *= -.35; }
      } else { b.x += (g.x + this.lean * b.r * .10 - b.x) * lerpK(12, dt); b.r += (g.r - b.r) * lerpK(10, dt); }
    }
    // 출렁임 (용수철 여섯). 작을수록 빨리 떨림
    const f0 = TAU * 2.5 * Math.pow(44 / b.r, .55), z = .115, rat = [1, .92, 1.94, 1.94, 3, 3], n = Math.max(1, Math.ceil(dt / .004)), h = dt / n;
    this.gx += (this.tilt - this.gx) * lerpK(9, dt);
    this.lean = this.gx * .42 - clamp(b.vx / b.r, -6, 6) * .035;
    for (let s = 0; s < n; s++) for (let i = 0; i < 6; i++) { const w = f0 * rat[i], t0 = i === 1 ? this.lean : 0; this.v[i] += (-(w * w) * (this.q[i] - t0) - 2 * (z * (i > 1 ? 1.25 : 1)) * w * this.v[i]) * h; this.q[i] += this.v[i] * h; }
    this.q[0] = clamp(this.q[0], -.62, .42); this.q[1] = clamp(this.q[1], -.6, .6); for (let i = 2; i < 6; i++) this.q[i] = clamp(this.q[i], -.11, .11);
    for (const r of this.rip) r.t += dt;
    this.stepSats(dt); 
    // 눈: 물속에 떠서 조금 늦게 따라옴
    const c = this.center(), wx = (c.x - (this.cx ?? c.x)) / dt / b.r, wy = -(c.y - (this.cy ?? c.y)) / dt / b.r; this.cx = c.x; this.cy = c.y;
    let L = [...m.look]; if (this.glance) L = this.glance; if (this.gaze && this.mood !== 'sleepy') { const dx = this.gaze[0] - c.x, dy = -(this.gaze[1] - c.y), l = Math.hypot(dx, dy) || 1; L = [dx / l * .17, dy / l * .15]; }
    const ey = this.eye; if (dt > 0) { const tx = L[0] + this.q[1] * .35 + this.gx * .10, ty = L[1] + this.q[0] * .10; ey.vx += ((tx - ey.x) * 190 - ey.vx * 15 - clamp(wx, -14, 14) * 5.5) * dt; ey.vy += ((ty - ey.y) * 190 - ey.vy * 15 - clamp(wy, -14, 14) * 5.5) * dt; ey.x = clamp(ey.x + ey.vx * dt, -.36, .36); ey.y = clamp(ey.y + ey.vy * dt, -.34, .36); }
    // 색은 옮겨 간 자리에 맞춰 서서히
    const inLog = this.out(), tc = !inLog || this.dot || this.look2 && !this.hasOut ? this.cDrop : this.hasOut ? this.cOut : this.cDrop.map((v, i) => mix(v, this.cBg[i], this.dkOut ? .25 : .30)); this.dark += ((inLog ? this.dkOut : this.dkHome) - this.dark) * lerpK(10, dt); this.col = this.col.map((v, i) => v + (tc[i] - v) * lerpK(10, dt));
  }
  plunge(p, dt) {
    const b = this.b, h = this.homeOf(); if (!p.off) { p.off = 1; this.v[0] = 3.5; }
    if (p.fall === 1) {
      p.vy += 2600 * dt; p.y += p.vy * dt; b.x -= b.r * 4 * dt; // 칸 앞쪽으로 뛰어내림
      if (p.y - b.r * 2.4 > this.H) { p.fall = 2; p.gap = .12; b.x = h.x; b.r = h.r; p.y = -b.r * .8; p.vy = 260; this.sats = []; this.col = [...this.cDrop]; this.q.fill(0); this.v.fill(0); this.eye.vx = this.eye.vy = 0; this.cx = this.cy = null; }
    } else if (p.gap > 0) { p.gap -= dt; if (p.gap <= 0) { p.top && p.top(); this.behind.dirty = true; } }
    else { b.x = h.x; b.r = h.r; p.vy += 2600 * Math.max(1, h.y / 400) * dt; p.y += p.vy * dt; }
    this.st += (clamp(Math.abs(p.vy) / (b.r * 40), 0, .2) - this.st) * lerpK(22, dt); this.sd = [0, 1]; this.air = 1;
    this.gy = p.y + b.r * 3; if (p.fall === 2) this.gy = Math.min(this.gy, h.y); b.h = Math.max(this.gy - p.y, 0);
    if (p.fall === 2 && p.y >= h.y) { const hit = clamp(p.vy / (b.r * 9), 5.2, 7); this.gy = h.y; b.h = 0; this.path = null; this.air = 0; p.res(); this.v[0] -= hit * 1.25; this.v[4] += hit * .35; this.v[2] += (Math.random() - .5) * hit * .4; this.st *= .3; this.drip(hit); }
  }
  // 이야기 쪽에 있나 (색과 비침이 달라짐)
  out() { const p = this.path; if (this.flat) return true; return p && p.fall ? p.fall === 1 : this.where !== 'home' && (!p || p.t > p.pre + p.T * .4); }
  groundOf0(p) { return this.where === 'home' && this.ground ? this.ground().y : (this.path && this.ground2 && this.ground) ? this.groundOf().y : p.from.y; }
  bump(v, side) { const a = Math.min(Math.abs(v) / this.b.r, 6); if (a > .5) { this.v[1] -= side * a * .8; this.v[0] += a * .5; this.v[2] += a * .25; } }
  drip(hit) { // 세게 앉으면 작은 물방울이 튐
    if (hit < 2.6) return; const n = hit > 5 ? 4 : 2, r = this.b.r, g = this.gy; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; this.sats.push({ x: this.b.x + s * r * .8, y: g - r * .15, r: r * (.10 + Math.random() * .06), vx: s * r * (2.2 + Math.random() * 2.4), vy: -r * (4.5 + Math.random() * 3), t: 0, back: .32 }); }
  }
  // ---------- 갈라진 작은 방울 ----------
  burst() {
    const r = this.b.r, c = this.center(); this.pull = null; this.sats = [];
    for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * Math.PI, s = r * (.30 + (i % 3) * .055); this.sats.push({ x: c.x + Math.cos(a) * r * .5, y: c.y - Math.sin(a) * r * .3, r: s, vx: Math.cos(a) * r * (5.5 + Math.random() * 2.5), vy: -r * (2.2 + Math.sin(a) * 3.0), t: 0, back: .75 + i * .05 }); }
    this.setMood('cheer', 1500); this.wake();
  }
  stepSats(dt) {
    const p = this.pull, b = this.b, r = b.r;
    if (p && !this.path) { // 당기는 중: 목이 가늘어지는 구슬 셋
      const c = { x: b.x, y: this.gy - r * .85 }, L = Math.hypot(p.x, p.y), k = L ? 1.9 * r * (1 - Math.exp(-L / (1.9 * r))) / L : 0, tx = p.x * k, ty = Math.min(p.y * k, r * .2);
      const want = [[.42, .56], [.76, .40], [1.06, .33]]; if (this.sats.length !== 3 || !this.sats[0].bead) this.sats = want.map(w => ({ bead: 1, x: c.x, y: c.y, r: r * w[1] * .4, vx: 0, vy: 0 }));
      const far = clamp(Math.hypot(tx, ty) / r, 0, 2); this.sats.forEach((s, i) => { const w = want[i], q = lerpK(26 - i * 4, dt); s.x += (c.x + tx * w[0] - s.x) * q; s.y += (Math.min(c.y + ty * w[0], this.gy - s.r * .8) - s.y) * q; s.r += (r * w[1] * (1 - far * (i === 1 ? .20 : .06)) * clamp(far * 1.6, .2, 1) - s.r) * q; });
      this.v[1] += (clamp(tx / r, -1, 1) * .30 - this.q[1]) * 60 * dt; this.gaze = [c.x + p.x, c.y + p.y];
      if (L > r * 3.4) this.snap(true);
      return;
    }
    const c = this.center();
    for (const s of this.sats) {
      s.t += dt;
      if (s.held) { s.x += (s.hx - s.x) * lerpK(24, dt); s.y += (s.hy - s.y) * lerpK(24, dt); continue; }
      if (s.bead) { const q = lerpK(17, dt); s.x += (c.x - s.x) * q; s.y += (c.y - s.y) * q; s.r *= Math.exp(-9 * dt); continue; }
      s.vy += r * 26 * dt; 
      if (s.t > s.back) { const d = Math.hypot(c.x - s.x, c.y - s.y) || 1, f = r * (30 + (s.t - s.back) * 90); s.vx += (c.x - s.x) / d * f * dt; s.vx *= Math.exp(-3 * dt); if (d < r * .85) { s.r *= Math.exp(-16 * dt); s.x += (c.x - s.x) * lerpK(9, dt); if (!s.in) { s.in = 1; const g = s.r / r; this.v[0] += g * 4.5; this.v[1] += Math.sign(c.x - s.x) * g * 6; this.v[3] += g * 1.4; } } if (s.t > s.back + 2) s.r *= Math.exp(-8 * dt); }
      s.x += s.vx * dt; s.y += s.vy * dt; const fl = this.gy - s.r * .86; if (s.y > fl) { s.y = fl; s.vy = s.vy > r * 2 ? -s.vy * .38 : 0; s.vx *= Math.exp(-2.4 * dt); }
      const lo = s.r + 4, hi = this.W - s.r - 4; if (s.x < lo) { s.x = lo; s.vx = Math.abs(s.vx) * .5; } if (s.x > hi) { s.x = hi; s.vx = -Math.abs(s.vx) * .5; }
    }
    this.sats = this.sats.filter(s => s.held || s.r > r * .035);
  }
  snap(broke) {
    const p = this.pull; if (!p) return; const r = this.b.r, L = Math.min(Math.hypot(p.x, p.y) / r, 3); this.pull = null; this.gaze = null;
    this.v[1] -= clamp(p.x / r, -2, 2) * 2.6; this.v[0] += clamp(-p.y / r, -1, 2) * -3.2 - L * .6; this.v[2] += L * .5; this.v[4] += L * .6;
    if (broke && this.sats[2]) { const s = this.sats[2]; Object.assign(s, { bead: 0, held: this.ptr != null, hx: s.x, hy: s.y, t: 0, back: .28, r: r * .36 }); this.heldSat = s.held ? s : null; this.squint(); this.setMood('worry', 1600); }
    this.wake();
  }
  // ---------- 손가락 ----------
  bind() {
    const at = e => { const r = this.root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    let s = null;
    this.hit.addEventListener('pointerdown', e => { if (e.button) return; const [x, y] = at(e); s = { x, y, lx: x, dist: 0, rev: 0, dir: 0, t: performance.now(), moved: 0 }; this.ptr = e.pointerId; try { this.hit.setPointerCapture(e.pointerId); } catch {} this.poke(x, y, .75); this.gaze = [x, y]; });
    this.hit.addEventListener('pointermove', e => {
      const [x, y] = at(e); if (!s) { if (e.pointerType === 'mouse') this.look(x, y); return; }
      if (this.heldSat) { this.heldSat.hx = x; this.heldSat.hy = Math.min(y, this.gy - this.heldSat.r); this.look(x, y); return; }
      const dx = x - s.lx, r = this.b.r; s.dist += Math.abs(dx); if (Math.abs(dx) > 1.5) { const d = Math.sign(dx); if (s.dir && d !== s.dir) s.rev++; s.dir = d; } s.lx = x;
      const now = performance.now(); if (now - s.t > 750) { s.t = now; s.dist *= .4; s.rev = Math.floor(s.rev * .5); }
      if (this.still || this.path) return;
      if (s.rev >= 3 && s.dist > r * 3.2) { s.rev = -99; this.burst(); return; }
      if (s.rev < -50) return;
      const L = Math.hypot(x - s.x, y - s.y); if (L > 7 || this.pull) { s.moved = 1; if (!this.sats.some(q => !q.bead)) this.pull = { x: x - s.x, y: y - s.y }; this.wake(); }
    });
    const up = () => { if (!s) return; const was = s; s = null; this.ptr = null; if (this.heldSat) { this.heldSat.held = false; this.heldSat.vx = 0; this.heldSat.vy = 0; this.heldSat = null; this.gaze = null; this.wake(); return; } if (this.pull) this.snap(false); else if (!was.moved && was.rev > -50) this.ontap && this.ontap(); this.gaze = null; this.wake(); };
    this.hit.addEventListener('pointerup', up); this.hit.addEventListener('pointercancel', up);
    this.hit.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !s) this.look(null); });
    this.hit.addEventListener('click', e => { if (e.detail === 0) { const c = this.center(); this.poke(c.x, c.y - this.b.r * .5, 1); this.ontap && this.ontap(); } }); // 키보드로 누름
  }
  // ---------- 그리기 ----------
  matrix() {
    const s = this.sy(), w = 1 / Math.sqrt(s), sh = this.q[1] * .9, e = Math.exp(this.st), k = 1 / Math.sqrt(e), [ux, uy] = this.sd;
    const t = [k + (e - k) * ux * ux, (e - k) * ux * uy, (e - k) * ux * uy, k + (e - k) * uy * uy]; // 날아가는 쪽으로 늘어남
    const m = [t[0] * w, t[0] * sh + t[1] * s, t[2] * w, t[2] * sh + t[3] * s], det = m[0] * m[3] - m[1] * m[2];
    return { inv: [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det], z: det, min: Math.min(Math.hypot(m[0], m[2]), Math.hypot(m[1], m[3]), 1 / det) * .92 };
  }
  draw() {
    if (this.W < 1 || this.gy == null && !this.homeOf()) return;
    const gl = this.gl; if (!this.ok || !gl) return; const u = this.u, b = this.b, r = b.r, c = this.center(), D = this.dpr, H = this.cv.height;
    let x0 = c.x - r * 1.75, x1 = c.x + r * 1.75, y0 = c.y - r * 1.85, y1 = Math.max(c.y + r * 1.75, (this.gy ?? 0) + 8);
    for (const s of this.sats) { const q = s.r * 1.3 + r * .4; x0 = Math.min(x0, s.x - q); x1 = Math.max(x1, s.x + q); y0 = Math.min(y0, s.y - q); y1 = Math.max(y1, s.y + q); }
    const tx = Math.max(x0, 0), ty = Math.max(y0, 0), w = Math.max(Math.min(x1, this.W) - tx, 1), h = Math.max(Math.min(y1, this.H) - ty, 1); // 칸 밖은 가장자리 색이 이어지게
    const img = this.behind.paint(tx, ty, w, h, this.dot ? 1.5 : Math.min(D * 1.2, 3)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.viewport(0, 0, this.cv.width, H); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(x0 * D), Math.floor(H - y1 * D), Math.ceil((x1 - x0) * D), Math.ceil((y1 - y0) * D));
    if (this.look2) { gl.uniform3f(u.uInk, ...this.cInk); gl.uniform3f(u.uPaper, ...this.cPaper); gl.uniform1f(u.uCss, 1 / r); }
    const m = this.matrix(), e = this.e, small = clamp((44 - r) / 26, 0, 1);
    // 도트 방울은 자리 · 크기 · 발판을 도트 칸에 맞춤 (칸 사이에 걸치면 모양이 지글거림)
    const dot = this.dot, X = dot ? Math.round(c.x * D) : c.x * D, Y = dot ? Math.round(c.y * D) : c.y * D, RR = dot ? Math.round(r * D * 2) / 2 : r * D;
    gl.uniform2f(u.uC, X, H - Y); gl.uniform1f(u.uR, RR); if (dot) { gl.uniform3f(u.uInk, ...this.cInk); gl.uniform3f(u.uPlain, ...(this.flat ? this.rgb(this.behind.bg) : this.where === 'home' && !this.out() ? this.cField : this.cBg)); } gl.uniformMatrix2fv(u.uMi, false, [m.inv[0], m.inv[2], m.inv[1], m.inv[3]]); gl.uniform3f(u.uS, m.z, m.min, this.body());
    gl.uniform4f(u.uM34, this.q[2], this.q[3], this.q[4], this.q[5]);
    const S = new Float32Array(40); this.sats.slice(0, 10).forEach((s, i) => S.set([(s.x - c.x) / r, -(s.y - c.y) / r, 0, s.r / r], i * 4)); gl.uniform4fv(u.uSat, S); gl.uniform1i(u.uN, Math.min(this.sats.length, 10)); gl.uniform1f(u.uK, this.pull || this.sats.some(s => s.bead) ? .42 : .26);
    const far = this.air && b.h > r * .5; gl.uniform1f(u.uG, far ? Math.min(-(this.gy - c.y) / r, -9) : dot ? -(Math.floor(this.gy * D + .01) - Y) / RR : -(this.gy - c.y) / r);
    const R = this.rip, am = q => q.a * Math.exp(-q.t * 2.7); gl.uniform4f(u.uRip0, ...R[0].d, am(R[0])); gl.uniform4f(u.uRip1, ...R[1].d, am(R[1])); gl.uniform2f(u.uRipT, R[0].t, R[1].t);
    gl.uniform4f(u.uUv, (c.x - tx) / w, 1 - (c.y - ty) / h, r / w, r / h);
    const bs = this.body(); gl.uniform4f(u.uEye, (dot ? Math.round(this.eye.x * RR) / RR : this.eye.x) * bs, (this.eye.y - .01) * bs, e.size * mix(1.02, 1.42, small) * mix(.75, 1, bs), e.open * e.blink); gl.uniform4f(u.uEyeA, e.arc, e.dir, e.sad, mix(.245, .215, small)); gl.uniform4f(u.uEyeB, e.shine, clamp(1 + this.q[0] * .55 + this.st * .3, .72, 1.25), 0, 0);
    gl.uniform3f(u.uField, ...this.col); gl.uniform1f(u.uDark, this.dark); gl.uniform1f(u.uWarm, clamp((this.col[0] - this.col[2]) * 4, 0, 1)); gl.uniform1f(u.uLine, (this.where === 'home' && !this.out() ? this.homeOf().line : 3) / r * .8); gl.uniform1f(u.uShade, far ? .55 : 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const q = Math.max(r * 1.15, 22); this.hit.style.transform = `translate(${c.x - q}px,${c.y - q}px)`; this.hit.style.width = this.hit.style.height = q * 2 + 'px';
  }
}
