// Interference Laboratory — coherent spectral interference in a thin optical plate.
const float IL_PHASE_SCALE=42.0;
float ilFringe(float phase){
    float footprint=fwidth(phase);
    float filterWidth=mix(.0625,.0357,clamp(uQuality,0.,1.));
    return .5+.5*cos(phase)*exp(-footprint*footprint*filterWidth);
}
float ilBand(float path,float wavelength,float offset,float visibility){
    float phase=IL_PHASE_SCALE*path/wavelength+offset;
    float footprint=fwidth(phase);
    float filterWidth=mix(.0625,.0357,clamp(uQuality,0.,1.));
    return .5+.5*clamp(visibility,0.,1.)*cos(phase)*exp(-footprint*footprint*filterWidth);
}
vec3 ilSpectrum(float path,float phase,float visibility){
    float red=ilBand(path,.70,phase,visibility);
    float amber=ilBand(path,.59,phase-.09,visibility);
    float green=ilBand(path,.55,phase+.13,visibility);
    float cyan=ilBand(path,.50,phase-.16,visibility);
    float violet=ilBand(path,.42,phase-.12,visibility);
    vec3 s=(red*red*vec3(1.,.025,.006)+amber*amber*vec3(.72,.61,.012)
        +green*green*vec3(.07,1.,.10)+cyan*cyan*vec3(.012,.72,.78)
        +violet*violet*vec3(.40,.035,1.))/vec3(2.21,2.39,2.12);
    if(uQuality>.5){
        float orange=ilBand(path,.64,phase+.07,visibility);
        float blue=ilBand(path,.46,phase+.05,visibility);
        s+=orange*orange*vec3(.95,.22,.008)+blue*blue*vec3(.025,.24,1.);
        s/=1.075;
    }
    return s;
}
void mainImage(out vec4 color,in vec2 px){
    vec2 p=uvp(px);
    float t=uTime*.32;
    p=rot(.031*sin(t*.34))*p;
    float separation=.477+.041*sin(t*.55);
    vec2 left=p+vec2(separation,0.);
    vec2 right=p-vec2(separation,0.);
    float dl=sqrt(dot(left,left)+.014);
    float dr=sqrt(dot(right,right)+.014);

    // A curved, slowly breathing phase plate perturbs the path difference.
    float lens=.022*(p.x*p.x-.58*p.y*p.y);
    float plate=.064*sin(p.y*4.05+t*.29)+.031*sin(2.72*p.x-1.92*p.y+t*.20);
    plate+=.032*sin(t*.39)*p.y*exp(-.68*dot(p,p));
    float path=dr-dl+plate+lens;

    float ampL=exp(-.22*dl)/sqrt(.15+dl);
    float ampR=exp(-.22*dr)/sqrt(.15+dr);
    float visibility=clamp(2.*ampL*ampR/(ampL*ampL+ampR*ampR+.0001),0.,1.);
    float phase=.31*sin(t*.46)+.095*sin(t*.18);
    vec3 spectrum=ilSpectrum(path,phase,visibility);

    vec2 aperturePoint=p*vec2(.73,.85);
    float aperture=exp(-dot(aperturePoint,aperturePoint)*1.12);
    float overlap=exp(-.84*(dl+dr-1.01)*(dl+dr-1.01));
    float edgeRadius=length(p*vec2(.72,.86));
    float vignette=1.-smoothstep(1.10,1.78,edgeRadius);
    vec3 c=vec3(.0012,.0027,.007)+3.42*spectrum*spectrum*spectrum*(.10+.90*aperture)*(.68+.32*overlap)*vignette;

    // Radial wavefronts and their dark gaps expose the two-source geometry.
    float waveL=ilFringe(30.5*dl-1.08*t);
    float waveR=ilFringe(30.5*dr-1.08*t);
    float wave=.5*(waveL+waveR);
    float dark=1.-max(max(spectrum.r,spectrum.g),spectrum.b);
    c+=vec3(.012,.034,.064)*wave*wave*dark*dark*aperture;

    // A fine, subdued glass boundary gives the field a physical optical aperture.
    float plateRadius=length(p*vec2(.78,.98));
    float rim=exp(-pow((plateRadius-.94)*66.,2.));
    float innerRim=exp(-pow((plateRadius-.905)*90.,2.));
    c+=vec3(.012,.034,.052)*(rim+.32*innerRim);

    // The coherent source apertures are small, distinct, and color balanced.
    float sourceL=exp(-dot(left,left)*760.);
    float sourceR=exp(-dot(right,right)*760.);
    float haloL=exp(-dot(left,left)*32.);
    float haloR=exp(-dot(right,right)*32.);
    float sourceRimL=exp(-pow(length(left)-.038,2.)*900.);
    float sourceRimR=exp(-pow(length(right)-.038,2.)*900.);
    c+=vec3(.98,.62,.34)*(.13*sourceL+.020*haloL+.022*sourceRimL);
    c+=vec3(.34,.76,1.)*(.13*sourceR+.020*haloR+.022*sourceRimR);

    // The alignment axis is visible only as a low-contrast laboratory reference.
    float axis=exp(-abs(p.y)*180.)*exp(-abs(p.x)*.8);
    c+=vec3(.008,.019,.031)*axis;
    color=vec4(tone(c),1.);
}
