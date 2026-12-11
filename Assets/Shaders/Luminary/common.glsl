const float PI=3.14159265359;
float sat(float x){return clamp(x,0.,1.);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise2(p);p=rot(.57)*p*2.03+7.;a*=.5;}return v;}
float fb3(vec3 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*noise3(p);p=p*2.04+vec3(7.,13.,3.);a*=.5;}return v;}
vec2 uvp(vec2 px){return (2.*px-uResolution)/max(1.,min(uResolution.x,uResolution.y));}
vec3 pal(float x){return .5+.5*cos(6.28318*(x+vec3(.0,.33,.67)));}
vec3 tone(vec3 c){c=max(c,0.);return pow(c/(1.+c),vec3(1./2.2));}
vec3 fresnel(float c,vec3 f0){return f0+(1.-f0)*pow(1.-sat(c),5.);}
vec3 brdf(vec3 base,float metal,float rough,vec3 n,vec3 v,vec3 l,vec3 radiance){vec3 h=normalize(v+l+vec3(.00001));float nl=sat(dot(n,l)),nv=max(.001,sat(dot(n,v))),nh=sat(dot(n,h)),vh=sat(dot(v,h));float a=max(.045,rough);a*=a;float a2=a*a;float d=a2/(PI*pow(max(.001,nh*nh*(a2-1.)+1.),2.));float k=pow(rough+1.,2.)/8.;float g=nv/(nv*(1.-k)+k)*nl/max(.001,nl*(1.-k)+k);vec3 F=fresnel(vh,mix(vec3(.04),base,metal));return ((1.-F)*(1.-metal)*base/PI+d*g*F/max(.004,4.*nl*nv))*nl*radiance;}
vec3 studio(vec3 base,float metal,float rough,vec3 n,vec3 v){vec3 c=brdf(base,metal,rough,n,v,normalize(vec3(-.6,.8,1.)),vec3(6.,5.5,4.5));c+=brdf(base,metal,rough,n,v,normalize(vec3(.9,.1,.6)),vec3(1.8,3.,5.));c+=brdf(base,metal,rough,n,v,normalize(vec3(.2,-.8,-.5)),vec3(3.,1.3,.7));vec3 r=reflect(-v,n);float env=.12+.65*pow(sat(1.-abs(r.y-.45)),12.);c+=fresnel(sat(dot(n,v)),mix(vec3(.04),base,metal))*env*(1.-rough*.55)+base*(1.-metal)*.12;return c;}
float sphereHit(vec3 ro,vec3 rd,float r){float b=dot(ro,rd),c=dot(ro,ro)-r*r,h=b*b-c;return h<0.?-1.:-b-sqrt(max(h,0.));}
float sdBox(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float sdTorus(vec3 p,vec2 r){return length(vec2(length(p.xz)-r.x,p.y))-r.y;}
float seg(vec2 p,vec2 a,vec2 b){vec2 v=b-a;return length(p-a-v*sat(dot(p-a,v)/max(.00001,dot(v,v))));}
float star(vec2 p){vec2 i=floor(p),f=fract(p)-.5;float k=h2(i);return step(.975,k)*exp(-dot(f,f)*95.);}
vec3 sky(vec3 r){float y=sat(r.y*.5+.5);return mix(vec3(.025,.035,.065),vec3(.16,.29,.45),y)+vec3(2.,1.6,1.)*pow(sat(dot(r,normalize(vec3(-.4,.65,.7)))),48.);}
float beat(float bpm,float div){return exp(-5.*fract(uTime*bpm/60.*div));}
