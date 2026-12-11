// Harmonic Ocean — nine phase-locked tidal voices with crisp foam and refracted light.
float harmonicHeight(float x,float f,float b,float swell,out float slope,out float phase,out float crest,out float bend){
 float v=(f-1.)/8.;
 float k=2.28+.225*f;
 float warp=.105*sin(.76*x-.068*b+f*.17);
 phase=k*x-b*(.182+.019*f)+f*.70+warp;
 float phase2=.5*phase+.24*sin(.91*x-.044*b+f*.13);
 float waveSin=sin(phase),waveCos=cos(phase);
 float waveSin2=sin(phase2),waveCos2=cos(phase2);
 float a=.112+.031*(1.-v)+.020*swell;
 float y=(v-.5)*.88+a*waveSin+.027*waveSin2;
 float warpSlope=.0798*cos(.76*x-.068*b+f*.17);
 float k1=k+warpSlope;
 float k2=.5*k1+.2184*cos(.91*x-.044*b+f*.13);
 slope=a*k1*waveCos+.027*k2*waveCos2;
 float c=max(0.,waveCos);float c2=c*c;crest=c2*c2*c2*c;
 bend=abs(waveSin);
 return y;
}
void mainImage(out vec4 color,in vec2 px){
 vec2 p=2.*px/uResolution-1.;
 float aspect=uResolution.x/uResolution.y;
 float spread=mix(1.02,1.66,smoothstep(.72,1.82,aspect));
 float x=p.x*spread;
 float b=uTime*uBpm/60.;
 float beatPulse=exp(-5.*fract(b));
 float phrase=.5+.5*cos(PI*b/8.);
 float swell=.5+.5*cos(PI*b/4.);
 float horizon=.56;
 float horizonGlow=(1.-smoothstep(0.,.22,abs(p.y-horizon)))*(1.-smoothstep(.2,1.9,abs(x)));
 float depth=1.-smoothstep(-.86,.44,p.y);
 vec3 col=mix(vec3(.00035,.0009,.0035),vec3(.0015,.0065,.015),smoothstep(-.82,.72,p.y));
 col+=vec3(.0007,.0034,.0075)*depth;
 col+=vec3(.003,.016,.026)*horizonGlow;
 float waterMask=1.-smoothstep(-.72,.12,p.y);
 float ripple=.5+.5*sin(x*18.5+p.y*14.-b*.58);
 col+=vec3(.003,.018,.028)*ripple*waterMask*.05;
 float reflectX=x-.13-.014*sin(b*.13+p.y*2.7);
 float reflectWidth=.018+.035*(.5+.5*p.y);
 float reflection=(1.-smoothstep(reflectWidth,reflectWidth*2.2,abs(reflectX)))*smoothstep(-.82,.30,p.y)*(1.-smoothstep(.36,.58,p.y));
 float shimmer=ripple;
 col+=vec3(.016,.072,.10)*reflection*(.018+.030*shimmer);
 float pxw=2./uResolution.y;
 col+=vec3(.065,.19,.24)*horizonGlow*.035;
 for(int i=0;i<9;i++){
  float f=float(i)+1.;
  float v=(f-1.)/8.;
  float slope,phase,crest,bend;
  float y=harmonicHeight(x,f,b,swell,slope,phase,crest,bend);
  float d=(p.y-y)/sqrt(1.+slope*slope*spread*spread);
  float ad=abs(d);
  float width=.0095+.0105*(1.-v);
  float shoulder=1.-smoothstep(width*.30,width,ad);
  float core=1.-smoothstep(pxw*.48,pxw*1.55,ad);
  float glow=1.-smoothstep(0.,.075,ad);
  float grain=.5+.5*sin(x*31.+f*4.7+b*.72);
  float foamBreak=smoothstep(.32,.76,grain);
  float foamOffset=.0035+.008*crest;
  float foam=(1.-smoothstep(pxw*.55,pxw*2.5,abs(d-foamOffset)))*foamBreak*(.24+.76*crest)*(.58+.42*bend);
  float upperRim=1.-smoothstep(pxw*.65,pxw*2.2,abs(d-width*.48));
  float lowerRim=1.-smoothstep(pxw*.65,pxw*2.2,abs(d+width*.56));
  float micro=grain;
  vec3 body=mix(vec3(.008,.25,.38),vec3(.27,.035,.43),1.-v);
  vec3 light=mix(vec3(.20,.82,1.),vec3(1.,.34,.76),1.-v);
  float energy=.82+.18*phrase;
  col+=body*(shoulder*.085+glow*.045)*energy;
  col+=body*(upperRim*.035+lowerRim*.045)*energy;
  col+=light*core*(.88+.24*crest)*energy;
  col+=light*glow*(.095+.16*crest)*energy;
  col+=light*(1.-smoothstep(.04,.40,abs(slope*spread-.24)))*crest*.18*energy;
  col+=mix(light,vec3(1.),.62)*foam*(.30+.48*beatPulse)*energy;
  col+=body*shoulder*(.010+.018*micro)*mix(.55,1.,uQuality);
  float undertow=1.-smoothstep(.02,.09,abs(d+.024));
  col+=body*undertow*(.014+.020*swell);
 }
 color=vec4(tone(col),1.);
}
