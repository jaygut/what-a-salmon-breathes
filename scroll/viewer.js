import {BufferAttribute, BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Euler, Matrix4, OrthographicCamera, Quaternion, QuaternionKeyframeTrack, Vector3} from "./vendor/three-0.185.1/three.core.min.js?v=2-05028d6b";
import {plateFor, plateAnchors, exchangeSection} from "./plates.js?v=2-05028d6b";

const radians = degrees => degrees * Math.PI / 180;
const identity = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
const labels = {operculum:"Operculum", arch:"Gill arch", filament:"Gill filament", lamella:"Secondary lamellae", "affected-tissue":"Affected tissue", oxygen:"Oxygen and respiratory reserve"};

function multiply(a,b) {
  const out=new Array(16);
  for(let col=0;col<4;col++) {
    for(let row=0;row<4;row++) {
      out[col*4+row]=a[row]*b[col*4]+a[row+4]*b[col*4+1]+a[row+8]*b[col*4+2]+a[row+12]*b[col*4+3];
    }
  }
  return out;
}

function localMatrix(node) {
  if(node.matrix) return node.matrix;
  const [x,y,z,w]=node.rotation || [0,0,0,1];
  const [sx,sy,sz]=node.scale || [1,1,1];
  const [tx,ty,tz]=node.translation || [0,0,0];
  return [
    (1-2*(y*y+z*z))*sx,2*(x*y+z*w)*sx,2*(x*z-y*w)*sx,0,
    2*(x*y-z*w)*sy,(1-2*(x*x+z*z))*sy,2*(y*z+x*w)*sy,0,
    2*(x*z+y*w)*sz,2*(y*z-x*w)*sz,(1-2*(x*x+y*y))*sz,0,
    tx,ty,tz,1
  ];
}
function transform(m,p) {
  return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
}
function cross(a,b) {
  return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
}
function normalColumns(m) {
  const x=m.slice(0,3), y=m.slice(4,7), z=m.slice(8,11);
  return [cross(y,z),cross(z,x),cross(x,y)];
}
function readGLB(buffer) {
  const header=new DataView(buffer);
  if(header.getUint32(0,true)!==0x46546c67 || header.getUint32(4,true)!==2) throw Error("Invalid GLB");
  let doc,binary;
  for(let offset=12;offset<buffer.byteLength;) {
    const size=header.getUint32(offset,true),kind=header.getUint32(offset+4,true);
    if(kind===0x4e4f534a) doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,offset+8,size)));
    if(kind===0x004e4942) binary=new DataView(buffer,offset+8,size);
    offset+=8+size;
  }
  if(!doc || !binary) throw Error("Missing glTF data");
  const types={5120:["getInt8",1,127],5121:["getUint8",1,255],5122:["getInt16",2,32767],5123:["getUint16",2,65535],5125:["getUint32",4,4294967295],5126:["getFloat32",4,1]};
  const components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
  const cache=new Map();
  function access(index) {
    if(index===undefined) return null;
    if(cache.has(index)) return cache.get(index);
    const a=doc.accessors[index],v=doc.bufferViews[a.bufferView];
    const [method,bytes,max]=types[a.componentType],width=components[a.type],stride=v.byteStride||width*bytes;
    const offset=(v.byteOffset||0)+(a.byteOffset||0);
    const result={count:a.count,width,bits:a.componentType,
      get(i,j=0) {
        const n=binary[method](offset+i*stride+j*bytes,true);
        return a.normalized?Math.max(-1,n/max):n;
      },
      row(i) {return Array.from({length:width},(_,j)=>this.get(i,j));}
    };
    cache.set(index,result);return result;
  }
  const groups={};
  for(const name of ["fish","arches","healthy","affected"]) groups[name]={streams:[],batches:[],anchors:{},min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
  const movingNames=["jaw","operculum-near","operculum-far"];
  const channels=movingNames.map(()=>null),weights=new Map();
  for(const animation of doc.animations||[]) for(const channel of animation.channels) {
    const node=doc.nodes[channel.target.node],sampler=animation.samplers[channel.sampler];
    const input=access(sampler.input),out=access(sampler.output);
    const times=Array.from({length:input.count},(_,i)=>input.get(i));
    if(channel.target.path==="rotation") {
      const index=movingNames.indexOf(node.name);
      if(index>=0) channels[index]={node:channel.target.node,times,rotations:times.map((_,i)=>out.row(i))};
    } else if(channel.target.path==="weights") {
      const count=out.count/times.length;
      if(count<=2 && Number.isInteger(count)) weights.set(channel.target.node,{times,count,interpolation:sampler.interpolation||"LINEAR",samples:Float32Array.from({length:out.count},(_,i)=>out.get(i))});
    }
  }
  const fallbackMaterial={pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:1,roughnessFactor:1}};
  const apply3=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2],m[1]*p[0]+m[5]*p[1]+m[9]*p[2],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]];
  function visit(index,parent,group,parentJoint=0) {
    const node=doc.nodes[index],matrix=multiply(parent,localMatrix(node)),name=node.name||"";
    if(Object.hasOwn(groups,name)){group=groups[name];group.origin=transform(matrix,[0,0,0]);}
    const slot=movingNames.indexOf(name),joint=slot>=0?slot+1:parentJoint;
    if(slot>=0 && channels[slot]) channels[slot].pivot=transform(matrix,[0,0,0]);
    if(group && name.startsWith("hotspot-")) group.anchors[name.slice(8)]={p:transform(matrix,[0,0,0]),joint};
    if(group && node.mesh!==undefined) {
      const mesh=doc.meshes[node.mesh],axes=normalColumns(matrix),streams=new Map();
      function applyNormal(p) {return [0,1,2].map(j=>axes[0][j]*p[0]+axes[1][j]*p[1]+axes[2][j]*p[2]);}
      for(const prim of mesh.primitives) {
        if(prim.mode!==undefined && prim.mode!==4) continue;
        const attrs=prim.attributes;
        const key=JSON.stringify([attrs,prim.targets||[]]);
        let streamIndex=streams.get(key);
        if(streamIndex===undefined) {
          const pos=access(attrs.POSITION),norm=access(attrs.NORMAL),uv=access(attrs.TEXCOORD_0),color=access(attrs.COLOR_0);
          const vertices=new Float32Array(pos.count*12),positions=new Float32Array(pos.count*3);
          const morphs=(prim.targets||[]).slice(0,2).map(t=>({
            pos:access(t.POSITION),norm:access(t.NORMAL),vertices:new Float32Array(pos.count*6),deltas:new Float32Array(pos.count*3)
          }));
          for(let i=0;i<pos.count;i++) {
            const p=transform(matrix,pos.row(i)),n=applyNormal(norm?norm.row(i):[0,0,1]),len=Math.hypot(...n)||1;
            const c=color?color.row(i):[1,1,1,1];
            positions.set(p,i*3);vertices.set(p,i*12);vertices.set(n.map(v=>v/len),i*12+3);
            vertices.set([c[0],c[1],c[2],c[3]??1],i*12+6);
            if(uv) vertices.set(uv.row(i),i*12+10);
            for(let j=0;j<3;j++){group.min[j]=Math.min(group.min[j],p[j]);group.max[j]=Math.max(group.max[j],p[j]);}
            for(const morph of morphs) {
              const delta=morph.pos?apply3(matrix,morph.pos.row(i)):[0,0,0];
              morph.vertices.set(delta,i*6);morph.deltas.set(delta,i*3);
              if(morph.norm) morph.vertices.set(applyNormal(morph.norm.row(i)).map(v=>v/len),i*6+3);
            }
          }
          streamIndex=group.streams.length;streams.set(key,streamIndex);
          group.streams.push({vertices,position:new Float32BufferAttribute(positions,3),morphs:morphs.map(t=>({vertices:t.vertices,position:new Float32BufferAttribute(t.deltas,3)})),weights:weights.get(index),defaultWeights:node.weights||mesh.weights||[0,0]});
        }
        const stream=group.streams[streamIndex],geo=new BufferGeometry(),ix=access(prim.indices);
        geo.setAttribute("position",stream.position);
        const CountType=stream.position.count>65535?Uint32Array:Uint16Array;
        const count=ix?ix.count:stream.position.count;
        const indices=CountType.from({length:count},(_,i)=>ix?ix.get(i):i);
        geo.setIndex(new BufferAttribute(indices,1));
        if(stream.morphs.length){
          geo.morphTargetsRelative=true;geo.morphAttributes.position=stream.morphs.map(t=>t.position);
        }
        geo.computeBoundingBox();geo.computeBoundingSphere();
        group.batches.push({geometry:geo,indices,streamIndex,joint,material:doc.materials?.[prim.material]||fallbackMaterial});
      }
    }
    for(const child of node.children||[]) visit(child,matrix,group,joint);
  }
  for(const node of doc.scenes[doc.scene||0].nodes) visit(node,identity,null);
  for(const [name,g] of Object.entries(groups)) {
    if(!g.batches.length) continue;
    g.center=g.min.map((v,i)=>(v+g.max[i])/2);g.extent=g.min.map((v,i)=>(g.max[i]-v)/2);
  }
  groups.fish.channels=channels;
  groups.fish.textures=(doc.textures||[]).map(t=>({source:t.source,sampler:doc.samplers?.[t.sampler]||{}}));
  groups.fish.imageSources=(doc.images||[]).map(im=>{
    if(im.bufferView===undefined) return im.uri;
    const v=doc.bufferViews[im.bufferView];
    return new Blob([new Uint8Array(binary.buffer,binary.byteOffset+(v.byteOffset||0),v.byteLength)],{type:im.mimeType});
  });
  return groups;
}
async function decodeImage(source,modelURL) {
  let blob=source;
  if(typeof source==="string") {
    const url=new URL(source,modelURL),res=await fetch(url);
    if(!res.ok) throw Error("Model texture unavailable");
    blob=await res.blob();
  }
  if(typeof createImageBitmap==="function") {
    try{return await createImageBitmap(blob,{premultiplyAlpha:"none",colorSpaceConversion:"none",imageOrientation:"none"});}catch{ /* Decode with the browser's image element. */ }
  }
  const img=new Image(),url=URL.createObjectURL(blob);
  try{img.src=url;await img.decode();return img;}finally{URL.revokeObjectURL(url);}
}
function morphAt(stream,time,still) {
  if(still || !stream.morphs.length) return [0,0];
  const track=stream.weights;
  if(!track) return stream.defaultWeights;
  const ts=track.times, duration=ts.at(-1)-ts[0],t=duration>0?ts[0]+((time%duration)+duration)%duration:ts[0];
  let hi=1;
  while(hi<ts.length-1 && ts[hi]<t) hi++;
  const lo=Math.max(0,hi-1),u=ts.length<2||track.interpolation==="STEP"?0:(t-ts[lo])/(ts[hi]-ts[lo]||1);
  return [0,1].map(j=>{
    if(j>=track.count) return 0;
    const a=track.samples[lo*track.count+j],b=track.samples[Math.min(hi,ts.length-1)*track.count+j];
    return a+(b-a)*u;
  });
}
const vertexSource=`
  attribute vec3 position,normal,morphA,morphB,bendNA,bendNB;
  attribute vec4 color;
  attribute vec2 uv;
  uniform mat4 cameraView,projection,joint,lightMatrix;
  uniform vec2 weights;
  varying vec3 eyeNormal,eyePoint,shadowCoord,localPoint;
  varying vec4 pigment;
  varying vec2 texCoord;
  void main(){
    vec3 p=position+morphA*weights.x+morphB*weights.y;
    vec3 n=normal+bendNA*weights.x+bendNB*weights.y;
    vec4 view=cameraView*joint*vec4(p,1.);
    localPoint=position;gl_Position=projection*view;eyePoint=view.xyz;eyeNormal=mat3(cameraView)*mat3(joint)*n;
    shadowCoord=(lightMatrix*joint*vec4(p,1.)).xyz*.5+.5;texCoord=uv;pigment=color;
  }`;
const fragmentSource=`
  precision highp float;
  varying vec3 eyeNormal,eyePoint,shadowCoord,localPoint;
  varying vec4 pigment;
  varying vec2 texCoord;
  uniform vec4 factor;
  uniform vec2 material;
  uniform vec4 maps;
  uniform vec4 options;
  uniform vec3 emission;
  uniform sampler2D baseMap,metalRoughMap,normalMap,aoMap,shadowMap;
  uniform vec3 keyDirection;
  uniform vec4 water;
  uniform float layerKind;
  uniform float follow,exposeArch;
  uniform vec3 archCenter;
  float hash2(vec2 p) {
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float valueNoise(vec2 p) {
    vec2 cell=floor(p),uv=fract(p);
    uv=uv*uv*(3.-2.*uv);
    return mix(mix(hash2(cell),hash2(cell+vec2(1,0)),uv.x),
      mix(hash2(cell+vec2(0,1)),hash2(cell+vec2(1)),uv.x),uv.y);
  }
  uniform float shadowStep;
  float keyVisibility(vec3 n) {
    if(shadowStep<=0. || any(lessThan(shadowCoord,vec3(0.))) || any(greaterThan(shadowCoord,vec3(1.)))) return 1.;
    float visibility=0.,bias=.0009+.0016*(1.-max(dot(keyDirection,n),0.));
    for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){
      vec2 packedDepth=texture2D(shadowMap,shadowCoord.xy+vec2(float(i),float(j))*shadowStep).rg;
      visibility+=step(shadowCoord.z-bias,dot(packedDepth,vec2(1.,1./255.)));
    }
    return mix(.16,1.,visibility/9.);
  }
  const float PI=3.14159265;
  vec3 linearFromSRGB(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}
  vec3 sRGBFromLinear(vec3 c){return mix(12.92*c,1.055*pow(max(c,vec3(.00001)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
  vec3 fresnel(vec3 f0,float h){return f0+(1.-f0)*pow(1.-h,5.);}
  vec3 studioLight(vec3 n,vec3 l,vec3 radiance,vec3 base,float metal,float rough,float sourceRadius){
    vec3 v=vec3(0.,0.,1.),h=normalize(v+l);
    float nl=max(dot(n,l),0.),nv=max(dot(n,v),.025),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);
    // A finite emitter broadens a wet highlight across the actual texture, without changing the authored roughness.
    float a=min(1.,rough*rough+sourceRadius*sourceRadius),a2=a*a,d=nh*nh*(a2-1.)+1.;
    float distribution=a2/max(.0001,PI*d*d);
    float visibility=.5/max(.001,nl*sqrt(a2+(1.-a2)*nv*nv)+nv*sqrt(a2+(1.-a2)*nl*nl));
    vec3 f=fresnel(mix(vec3(.04),base,metal),vh);
    return radiance*nl*((1.-f)*(1.-metal)*base/PI+distribution*visibility*f);
  }
  void main(){
    // A local opening in the facing cheek, parallel to the photographed
    // side. Keep the far surface for a recessed cavity behind the arch.
    float opening=0.;
    if(exposeArch>0.){
      vec2 q=eyePoint.xy-archCenter.xy;
      q.x+=q.y*q.y*.37;
      opening=length(q/vec2(.204,.254));
      if(opening<.982 && q.x>.209-.418*exposeArch){
        if(eyePoint.z>archCenter.z-.14)discard;
        float soft=1.-smoothstep(.26,1.,opening);
        gl_FragColor=vec4(mix(vec3(.053,.031,.041),vec3(.243,.076,.088),soft),1.);
        return;
      }
    }
    vec4 albedo=factor*pigment;
    if(maps.x>.5){vec4 texel=texture2D(baseMap,texCoord);albedo*=vec4(linearFromSRGB(texel.rgb),texel.a);}
    if(options.w>=0. && albedo.a<options.w) discard;
    float metal=material.x,rough=material.y;
    if(maps.y>.5){vec4 mr=texture2D(metalRoughMap,texCoord);rough*=mr.g;metal*=mr.b;}
    rough=clamp(rough,.09,1.);
    vec3 n=normalize(eyeNormal);
    // The camera looks along -Z. Double-sided thin fins and lamellae can expose their reverse face.
    if(n.z<0.) n=-n;
    #ifdef HAS_DERIVATIVES
    if(maps.z>.5){
      vec3 dp1=dFdx(eyePoint),dp2=dFdy(eyePoint);
      vec2 du1=dFdx(texCoord),du2=dFdy(texCoord);
      vec3 p2=cross(dp2,n),p1=cross(n,dp1);
      vec3 t=p2*du1.x+p1*du2.x,b=p2*du1.y+p1*du2.y;
      float inv=inversesqrt(max(.00000001,max(dot(t,t),dot(b,b))));
      vec3 mapped=texture2D(normalMap,texCoord).xyz*2.-1.;mapped.xy*=options.x;
      n=normalize(mat3(t*inv,b*inv,n)*mapped);
    }
    #endif
    float ao=maps.w>.5?mix(1.,texture2D(aoMap,texCoord).r,options.y):1.;
    vec3 base=max(albedo.rgb,vec3(0.));
    vec3 p=localPoint-vec3(water.z,0.,0.);
    vec2 plane=p.xy+vec2(.62,-.34)*p.z;
    float clock=water.x;
    float tissue=options.z;
    float shine=clamp(1.-abs(n.y-.39),0.,1.);
    float swell=sin(3.65*p.x-2.3*p.y+clock*.82)+.65*cos(6.15*p.x+p.y*5.4+.53*clock);
    float glint=pow(.5+.5*cos(4.5*swell+p.x*1.9+clock*.6),6.);
    float wet=(1.-water.y)*(.64+.27*swell+.27*glint);
    float gr=valueNoise(plane*99.);
    float fringe=pow(max(0.,1.-abs(n.z)),2.);
    if(tissue>.5){
      // Stable coordinates in both preparations. Moist epithelial sheen, capillary-scale mottling.
      float grain=valueNoise(plane*56.);
      float wash=valueNoise(vec2(19.,8.)*plane+grain*.24);
      float bed=.39*gr+.61*wash;
      float vascular=smoothstep(.89,.99,.5+.5*sin(p.x*91.+4.9*wash+sin(p.y*20.)));
      base*=mix(vec3(.62,.36,.38),vec3(1.39,1.23,1.14),bed);
      base*=1.-vec3(.04,.24,.13)*vascular;
      rough=.3+.21*bed;
      n=normalize(n+vec3(gr-.5,grain-.5,wash-.5)*.095);
    }else if(maps.x>.5){
      float shift=clamp(.4+.33*sin(5.*p.x+8.*p.y+1.8*n.x)+.21*swell,0.,1.);
      vec3 interference=mix(vec3(.56,1.02,1.16),vec3(1.12,.99,.91),shift);
      base*=mix(vec3(1.),interference,.28+shine*.46);
      if(layerKind==1.){
        float occl=exp(-pow(abs((p.x+1.54+.14*pow(abs((p.y-.018)/.347),2.))/.09),2.));
        ao*=1.-.68*occl*(1.-smoothstep(.17,.34,abs(p.y)))*(.84+.16*water.w);
      }
    }else if(layerKind==3. || layerKind==4.){
      base*=vec3(.64,.88,.93)*(.81+.45*gr);
    }
    vec3 key=keyDirection,rim=normalize(vec3(.43,.37,-.72));
    vec3 reflected=reflect(vec3(0.,0.,-1.),n);
    float sky=clamp(.5+.5*n.y,0.,1.);
    vec3 ambient=mix(vec3(.094,.122,.154),vec3(.235,.327,.39),sky);
    vec3 light=ambient*base*(1.-metal)*ao;
    float direct=keyVisibility(n);
    light+=direct*ao*studioLight(n,key,tissue>.5?vec3(4.6,3.8,3.55):vec3(3.4,3.99,4.13),base,metal,rough,tissue>.5?.23:.28);
    light+=studioLight(n,normalize(vec3(.45,-.42,.83)),vec3(.60,.65,.66),base,metal,rough,.42);
    light+=studioLight(n,rim,vec3(.78,1.38,1.54),base,metal,rough,.23);
    // An analytic softbox reflection gives silver flank, dark eyes and wet tissue distinct surface responses.
    float strip=smoothstep(-.12,.86,reflected.y)*(.48+.52*smoothstep(-.92,.3,-reflected.x));
    float edge=pow(1.-clamp(n.z,0.,1.),3.);
    vec3 spec=fresnel(mix(vec3(.04),base,metal),max(n.z,0.));
    light+=spec*(vec3(.075,.14,.16)+strip*vec3(.27,.33,.38)*(1.-.56*rough)) *ao;
    light+=vec3(.033,.063,.066)*edge;
    if(options.z>.5){
      // Warm wrap on a thin, moist surface; this is an illustrative material, not a histology stain.
      float wrap=.12*edge+.08*max(dot(-n,key),0.);
      light+=base*vec3(1.30,.60,.44)*wrap;
    }
    if(tissue>.5){
      // Diffuse transmission approximation: free edges pass more light than the stem.
      float extent=smoothstep(.1,.55,abs(p.y+.22-.034*sin(1.52*p.x)));
      float thin=mix(.22,1.,extent)*(.18+.82*abs(n.x));
      float focused=exp(-pow(abs((reflected.y-.61)/.135),2.));
      light*=vec3(1.05,.765,.765);
      light+=vec3(.247,.041,.021)*thin*(.16+fringe+.21*direct);
      light+=vec3(.035,.026,.022)*focused*direct;
    }else{
      float band=exp(-pow(abs((reflected.y-.74+.07*swell)/.14),2.));
      float ripple=exp(-pow(abs((reflected.y-.29+.12*swell)/.038),2.));
      light*=vec3(.87,.96,1.02)*(.93+.19*wet+.054*gr);
      if(maps.x>.5){
        light+=(band+.28*ripple)*vec3(.37,.51,.53)*(.33+wet*.52)*(.25+ao*.75);
        light+=base*(.15+.16*shine)*vec3(.92,1.,1.07)*ao;
        light+=vec3(.43,.61,.67)*(.11+.32*glint)*pow(shine,16.)*smoothstep(.6,.96,gr)*ao;
      }
      if(layerKind==3. || layerKind==4.){
        light+=vec3(.028,.059,.068)*fringe+base*.32*max(0.,-dot(key,n));
      }
      if(layerKind==2.){
        float catchlight=exp(-120.*dot(reflected.xy-vec2(-.44,.31),reflected.xy-vec2(-.44,.31)));
        light=vec3(.018,.072,.099)+vec3(.79,1.,1.25)*(.54*band+1.9*catchlight+fringe*.22);
        albedo.a=clamp(.10+.54*fringe+.48*band+catchlight,.05,.94);
      }
    }
    if(follow>0.) {
      // The UV mask belongs to a single complete filament, including both
      // sets of folds. Attenuate its neighbours without changing their shape.
      float isolate=texCoord.y;
      float window=1.-smoothstep(.13,.36,abs(texCoord.x-.56));
      light*=mix(1.,mix(.235,1.17,isolate),follow);
      light+=isolate*follow*(.3+.7*window)*vec3(.36,.15,.075);
    }
    if(exposeArch>0. && localPoint.z>0.){
      float lip=1.-smoothstep(.004,.028,abs(opening-1.));
      float cursor=(1.-smoothstep(.0004,.004,abs(eyePoint.x-archCenter.x+.37*pow(abs(eyePoint.y-archCenter.y),2.)-.209+.418*exposeArch)))*step(opening,1.);
      light=mix(light,vec3(.39,1.2,.98),max(.87*lip,cursor));
    }
    light+=emission;
    // Compress highlights smoothly while keeping dark pigmentation and true base-colour contrast.
    vec3 display=sRGBFromLinear(light/(vec3(1.)+.36*light));
    float alpha=options.w<-.5?albedo.a:1.;
    gl_FragColor=vec4(clamp(display,0.,1.)*alpha,alpha);
  }`;
const shadowVertex=`attribute vec3 position;uniform mat4 lightMatrix;void main(){gl_Position=lightMatrix*vec4(position,1.);}`;
const shadowFragment=`precision highp float;void main(){vec2 d=fract(gl_FragCoord.z*vec2(1.,255.));d.x-=d.y/255.;gl_FragColor=vec4(d,0.,1.);}`;
const keyWorld=new Vector3(-.63,.72,.48).normalize();
const shadowSize=512;
const screenVertex=`attribute vec2 uv; varying vec2 v; void main(){v=.5*uv+.5;gl_Position=vec4(uv,0.,1.);}`;
const screenFragment=`precision mediump float; uniform sampler2D layer; varying vec2 v; void main(){gl_FragColor=texture2D(layer,v);}`;
function programFor(gl,vertex=vertexSource,fragment=fragmentSource) {
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source); gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader); gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  return program;
}
const mix=(a,b,t)=>a+(b-a)*t;
function ease(value,start=0,end=1) {
  const t=Math.max(0,Math.min(1,(value-start)/(end-start)));
  return t*t*(3-2*t);
}
function pose(view,zoom,yaw,pitch,focus=null,attention=0) {
  return {view,zoom,yaw,pitch,focus,attention};
}
function single(a) {return {a,b:null,blend:0};}
function dissolve(a,b,blend) {
  if(blend<=0) return single(a);
  if(blend>=1) return single(b);
  return {a,b,blend};
}
function primary(plan) {return plan.b && plan.blend>=.5 ? plan.b : plan.a;}
function planFor(state) {
  const {beatId,hotspotId,reducedMotion,comparison,time}=state;
  const whole=pose("fish",beatId==="hero"?.965:.88,beatId==="hero"?-12:-7,beatId==="hero"?5:3);
  const head=pose("fish",2.09,14,4,"operculum",.94);
  const arch=pose("arches",.78,28,11);
  const filament=pose("arches",1.55,14,9,"filament",.92);
  const lamella=pose("healthy",.86,12,6);
  const exchange=pose("exchange",.86,10,6,"oxygen",.13);
  const compare=pose(comparison==="affected"?"affected":"healthy",.80,5,3);
  if(beatId==="hero" || beatId==="decision" || beatId==="coast") return single(whole);
  if(beatId==="river") {
    const e=reducedMotion?0:ease(time,6,20);
    return single(pose("fish",mix(.88,1.03,e),mix(-7,-3,e),3,"operculum",e*.15));
  }
  if(beatId==="lesion") return single(compare);
  if(beatId==="capacity") return single(exchange);
  const chosen={operculum:head,arch,filament,lamella};
  if(chosen[hotspotId]) return single(chosen[hotspotId]);
  if(reducedMotion) {
    return single(time<23?whole:time<28?head:time<35?arch:time<39?filament:time<46?lamella:exchange);
  }
  // Keep a single silhouette. The operator can park on any instant of a scale change.
  if(time<28){
    const travel=ease(time,20,25.2);
    return single(pose("fish",mix(.875,2.09,travel),mix(-7,14,travel)+6*ease(time,25.2,28),
      mix(3,4,travel),"operculum",.94*travel));
  }
  if(time<39){
    const push=ease(time,31,38.85);
    return single(pose("arches",mix(.78,1.86,push),mix(28,9,push),mix(11,7,push),"filament",.92*push));
  }
  if(time<46){
    const push=ease(time,39,43);
    return single(pose("healthy",mix(.721,.86,push),mix(19,12,push),mix(5,6,push)));
  }
  const detail=ease(time,46,48.2);
  return single(pose("exchange",mix(.86,.86,detail),mix(12,10,detail),mix(6,6,detail),"oxygen",.13*detail));
}

function div(className) {
  const el=document.createElement("div"); el.className=className; return el;
}
function box(el) {
  Object.assign(el.style,{position:"absolute",inset:"0",width:"100%",height:"100%"});
}
function tissueGroup(view) {return view==="exchange"?"healthy":view;}
function anchorPosition(group,id,joints) {
  const anchor=group.anchors[id];
  if(!anchor) return null;
  const point=new Vector3().fromArray(anchor.p);
  if(anchor.joint && joints[anchor.joint-1]) point.applyMatrix4(joints[anchor.joint-1]);
  return point;
}
const inspectionAxes={
  rotation:{key:"yaw_deg",bounds:[-180,180],home:0},
  elevation:{key:"pitch_deg",bounds:[-75,75],home:0},
  magnification:{key:"zoom",bounds:[.65,2.8],home:1}
};
const clampTo=(value,[lo,hi])=>Math.min(hi,Math.max(lo,value));

function sceneInspection(contract) {
  const result={home:{}};
  for(const [axis,spec] of Object.entries(inspectionAxes)) {
    const bounds=contract?.[spec.key];
    const valid=Array.isArray(bounds) && bounds.length===2 && bounds.every(Number.isFinite)
      && bounds[0]<=bounds[1] && (axis!=="magnification" || bounds[0]>0);
    result[axis]=valid?[...bounds]:spec.bounds;
    const home=contract?.home?.[spec.key];
    result.home[axis]=clampTo(Number.isFinite(home)?home:spec.home,result[axis]);
  }
  return result;
}

function inspectionCoordinates(state,limits) {
  const result={};
  for(const axis of Object.keys(inspectionAxes)) {
    const bounds=limits[axis], [lo,hi]=bounds;
    const value=state[axis]==null?NaN:Number(state[axis]);
    let chosen=Number.isFinite(value)?value:limits.home[axis];
    // Full-turn scenes can orbit through their seam. Bounded anatomical views stop at the ends.
    if(axis==="rotation" && hi-lo===360 && (chosen<lo || chosen>hi)) chosen=lo+((chosen-lo)%360+360)%360;
    result[axis]=clampTo(chosen,bounds);
  }
  return result;
}
const pickingMaterial=new MeshBasicMaterial({side:DoubleSide});
let viewerId=0;
const liteIndexURL=new URL("./lite-plates.json?v=2-05028d6b",import.meta.url);
let liteIndex;
const liteAssets=new Map();
function liteIDFor(state,view) {
  if(view==="exchange" || state.beatId==="river" || state.beatId==="coast") return null;
  if(state.beatId==="hero") return "hero";
  if(view==="fish" && state.beatId==="breath" && (state.cutaway??(!state.reducedMotion&&!state.hotspotId&&state.time>=26.2)))return "cutaway";
  if(view==="fish") return state.beatId==="breath"&&(state.hotspotId||state.time>=23)?"operculum":"fish";
  if(view==="arches") return state.hotspotId==="filament" || (!state.hotspotId && state.time>=35)?"filament":"arches";
  if(view==="healthy" && state.beatId==="lesion") return "healthy-comparison";
  return view;
}
function loadLitePlate(id) {
  if(liteAssets.has(id)) return liteAssets.get(id);
  // This manifest and its stills are requested only when the browser actually needs the fallback.
  if(!liteIndex) liteIndex=fetch(liteIndexURL).then(r=>r.ok?r.json():null).catch(()=>null);
  const pending=liteIndex.then(async index=>{
    const entry=index?.plates?.[id],width=index?.width,height=index?.height;
    if(!entry || typeof entry.file!=="string" || !(width>0 && height>0) || !entry.anchors) return null;
    const url=new URL(entry.file,liteIndexURL);
    url.search=liteIndexURL.search;
    if(url.origin!==liteIndexURL.origin) return null;
    const img=new Image();
    await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url.href;});
    if(!img.naturalWidth || !img.naturalHeight) return null;
    if(img.decode)await img.decode();
    const anchors=Object.fromEntries(Object.entries(entry.anchors).filter(([key,p])=>
      Object.hasOwn(labels,key) && Array.isArray(p) && p.length>=2 && Number.isFinite(p[0]) && Number.isFinite(p[1])));
    return {href:url.href,width,height,anchors,image:img};
  }).catch(()=>null);
  liteAssets.set(id,pending);return pending;
}
const sharedModels=new Map();
async function modelGroups(modelURL) {
  const key=new URL(modelURL || "shared/salmon.glb",new URL("../",import.meta.url)).href;
  if(!sharedModels.has(key)) {
    const model=fetch(key).then(async response=>{
      if(!response.ok) throw Error("Model unavailable");
      const groups=readGLB(await response.arrayBuffer());
      groups.fish.images=await Promise.all(groups.fish.imageSources.map(source=>decodeImage(source,key)));
      return groups;
    }).catch(error=>{sharedModels.delete(key);throw error;});
    sharedModels.set(key,model);
  }
  // GPU buffers belong to each WebGL context. Their immutable CPU geometry is shared.
  return Object.fromEntries(Object.entries(await sharedModels.get(key)).map(([key,group])=>[key,{...group}]));
}
function uploadedTexture(gl,image,sampler={}) {
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  if(image) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
  const pow2=n=>n>0 && (n&(n-1))===0, pot=!image || pow2(image.width)&&pow2(image.height);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,pot?(sampler.wrapS||gl.REPEAT):gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,pot?(sampler.wrapT||gl.REPEAT):gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,sampler.magFilter||gl.LINEAR);
  const min=pot?(sampler.minFilter||gl.LINEAR_MIPMAP_LINEAR):gl.LINEAR;
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,min);
  if(min!==gl.LINEAR && min!==gl.NEAREST) gl.generateMipmap(gl.TEXTURE_2D);
  return texture;
}
export class Viewer {
  constructor(container,{onSelect,onRotate,onInspect,modelURL}={}) {
    this.modelURL=modelURL;
    this.poster=container.querySelector("#hero-poster");
    if(this.poster){
      const failed=()=>{container.dataset.posterError="true";this.draw();};
      this.poster.addEventListener("error",failed);
      if(this.poster.complete&&!this.poster.naturalWidth) container.dataset.posterError="true";
    }
    this.leader=div("pin-leader");
    this.leader.style.cssText="position:absolute;height:1px;transform-origin:0 50%;pointer-events:none;background:linear-gradient(90deg,rgba(249,240,216,.9),rgba(182,219,215,.3));box-shadow:0 0 3px rgba(0,0,0,.5)";
    this.leader.hidden=true; this.inspection=sceneInspection();
    this.id=++viewerId; this.camera=new OrthographicCamera(-1,1,1,-1,.01,100);
    this.container=container; this.onSelect=onSelect; this.onRotate=onRotate; this.onInspect=onInspect; this.raycaster=new Raycaster();
    this.state={beatId:"river",time:0,hotspotId:null,comparison:"reference",...this.inspection.home,inspect:false,reducedMotion:false,playing:false};
    if(getComputedStyle(container).position==="static") container.style.position="relative";
    this.canvas=document.createElement("canvas");
    this.canvas.setAttribute("role","img");
    this.canvas.tabIndex=0;
    this.canvas.setAttribute("aria-keyshortcuts","ArrowLeft ArrowRight ArrowUp ArrowDown Home");
    this.canvas.setAttribute("aria-description","Use arrow keys to orbit, plus and minus to zoom, and Home to reset the view.");
    this.canvas.style.outlineOffset="-3px";
    this.diagram=div("anatomy-plate"); this.pins=div("anatomy-pins");
    this.status=div("anatomy-status"); this.status.setAttribute("role","status");
    this.status.style.cssText="position:absolute;left:.75rem;bottom:.6rem;color:#e7dcc2;background:rgba(7,23,25,.68);padding:.2rem .45rem;border-radius:2px;font:12px/1.4 system-ui,sans-serif;pointer-events:none";
    [this.canvas,this.diagram,this.pins].forEach(box);
    this.canvas.style.touchAction="pan-y"; this.canvas.style.cursor="grab";
    this.pins.style.pointerEvents="none";
    // The inset shows the exchange boundary independently of the orbit angle.
    this.exchangeKey=div("exchange-section");
    this.exchangeKey.style.cssText="position:absolute;pointer-events:none;display:grid;align-content:center";
    this.tip=div("anchor-caption");
    this.tip.style.cssText="position:absolute;z-index:2;max-width:80%;padding:5px 9px;font:600 12px/1.3 system-ui,sans-serif;color:#fff1d2;background:rgba(7,23,25,.92);border:1px solid rgba(177,206,192,.62);border-radius:3px;pointer-events:none;white-space:normal";
    this.tip.id="anchor-caption-"+this.id;
    this.tip.setAttribute("role","tooltip"); this.tip.hidden=true;
    container.append(this.canvas,this.diagram,this.exchangeKey,this.leader,this.pins,this.tip,this.status);
    this.buttons={};
    for(const [id,description] of Object.entries(labels)) {
      const b=document.createElement("button"); b.type="button"; b.className="anatomy-pin"; b.dataset.hotspot=id;
      b.setAttribute("aria-label","Inspect "+description); b.title=description; b.textContent="+";
      b.style.cssText="position:absolute;transform:translate(-50%,-50%);width:28px;height:28px;min-width:28px;min-height:28px;padding:0;border:1px solid #f6ebce;box-shadow:0 0 0 3px #163b3e70,0 1px 8px #0214159c;border-radius:50%;color:#f9f0d8;background:#0a262bd9;font:600 20px/1 system-ui,sans-serif;cursor:pointer;pointer-events:auto";
      b.removeAttribute("title");
      b.setAttribute("aria-describedby",this.tip.id);
      b.addEventListener("click",()=>this.onSelect?.(id));
      for(const type of ["focus","pointerenter"]) b.addEventListener(type,()=>{this.captionFor=id;this.draw();});
      for(const type of ["blur","pointerleave"]) b.addEventListener(type,()=>{if(type==="blur" || document.activeElement!==b) this.captionFor=null;this.draw();});
      b.hidden=true;
      this.pins.append(b); this.buttons[id]=b;
    }
    const forceDiagram=new URLSearchParams(location.search).get("diagram")==="1";
    this.forceDiagram=forceDiagram;
    this.assets={};this.failed={};
    this.setMode("diagram",forceDiagram?"Illustrated view":"",true);
    this.installDrag();
    this.resize=new ResizeObserver(()=>this.draw()); this.resize.observe(container);
    this.canvas.addEventListener("webglcontextlost",e=>{
      e.preventDefault();
      this.lost=true;this.loading=null;delete this.container.dataset.archReady;
      this.setMode("diagram","3D unavailable · illustrated view",true); this.draw();
    });
    this.canvas.addEventListener("webglcontextrestored",()=>{
      this.lost=false;this.program=null;this.assets={};this.failed={};this.current=null;this.loading=null;this.requestAsset();
      this.draw();
    });
    this.update({});
    this.requestAsset();
  }
  changeInspection(patch) {
    if(this.mode!=="webgl") return;
    const state=this.state;
    const next=inspectionCoordinates({...state,...patch},this.inspection);
    if(next.rotation===state.rotation && next.elevation===state.elevation && next.magnification===state.magnification) return;
    const yawChanged=next.rotation!==state.rotation;
    this.update(next);
    if(this.onInspect) this.onInspect(next);
    else if(yawChanged) this.onRotate?.(next.rotation);
  }
  installDrag() {
    const canvas=this.canvas, surface=this.container;
    const pointers=new Map();
    let start=null, suppressClick=false;
    const sample=()=>{
      const [a,b]=pointers.values();
      return b ? {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
        : {x:a.x,y:a.y,span:0};
    };
    const rebase=()=>{
      start=pointers.size?{...sample(),...inspectionCoordinates(this.state,this.inspection),active:false}:null;
      if(!start) canvas.style.cursor="grab";
    };
    this.cancelGesture=()=>{pointers.clear();suppressClick=false;rebase();};
    // Include the native HTML pins in the gesture area. A stationary tap still activates the pin.
    surface.addEventListener("click",event=>{
      if(suppressClick && event.detail!==0 && event.target.closest?.(".anatomy-pin")) {
        event.preventDefault();event.stopImmediatePropagation();
      }
    },true);
    surface.addEventListener("pointerdown",event=>{
      if(event.button!==0 || pointers.size>=2 || this.mode!=="webgl") return;
      const touch=event.pointerType==="touch";
      if(!pointers.size) suppressClick=false;
      if(touch && !this.state.inspect) return;
      pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
      if(!event.target.closest?.(".anatomy-pin")) {
        surface.setPointerCapture(event.pointerId);
        if(!touch) canvas.focus({preventScroll:true});
      }
      rebase();
    });
    surface.addEventListener("pointermove",event=>{
      if(!start || !pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
      const current=sample(), dx=current.x-start.x, dy=current.y-start.y;
      if(!start.active) {
        if(Math.abs(dx)+Math.abs(dy)<3 && Math.abs(current.span-start.span)<2) return;
        start.active=true;suppressClick=true;
        if(!surface.hasPointerCapture(event.pointerId)) surface.setPointerCapture(event.pointerId);
        canvas.style.cursor="grabbing";
      }
      const zoom=start.span?start.magnification*current.span/start.span:start.magnification;
      this.changeInspection({rotation:start.rotation+dx*.48,elevation:start.elevation-dy*.38,magnification:zoom});
    });
    const end=event=>{if(pointers.delete(event.pointerId)) rebase();};
    for(const type of ["pointerup","pointercancel"]) surface.addEventListener(type,end);
    // An implicit touch capture moving from a child button to the surface is not a released pointer.
    surface.addEventListener("lostpointercapture",event=>{if(event.target===surface && !surface.hasPointerCapture(event.pointerId)) end(event);});
    surface.addEventListener("pointerleave",event=>{if(!surface.hasPointerCapture(event.pointerId)) end(event);});
    surface.addEventListener("wheel",event=>{
      if((!event.ctrlKey && !event.metaKey) || this.mode!=="webgl") return;
      event.preventDefault();
      const unit=event.deltaMode===1?16:event.deltaMode===2?canvas.clientHeight:1;
      this.changeInspection({magnification:this.state.magnification*Math.exp(-event.deltaY*unit*.002)});
    },{passive:false});
    canvas.addEventListener("keydown",event=>{
      if(event.altKey || event.ctrlKey || event.metaKey) return;
      const {rotation,elevation,magnification}=this.state;
      const angle=event.shiftKey?15:5, factor=1.12;
      const keys={
        ArrowLeft:{rotation:rotation-angle},ArrowRight:{rotation:rotation+angle},
        ArrowUp:{elevation:elevation+angle},ArrowDown:{elevation:elevation-angle},
        "+":{magnification:magnification*factor},"=":{magnification:magnification*factor},
        "-":{magnification:magnification/factor},"_":{magnification:magnification/factor},
        Home:this.inspection.home
      };
      if(!Object.hasOwn(keys,event.key)) return;
      event.preventDefault(); this.changeInspection(keys[event.key]);
    });
  }
  setMode(mode,text,allowLite=true) {
    this.allowLite=allowLite && mode==="diagram";this.baseStatus=text;
    this.liteID=undefined;this.litePlate=null;
    if(mode!=="webgl") this.cancelGesture?.();
    if(mode!=="webgl")delete this.container.dataset.cutaway;
    this.mode=mode; this.container.style.touchAction=mode==="webgl"?this.canvas.style.touchAction:"auto"; this.container.dataset.renderer=mode; this.canvas.hidden=mode!=="webgl"; this.diagram.hidden=mode==="webgl";
    // Explicit display also respects author CSS that gives the figure children a layout.
    this.canvas.style.display=mode==="webgl"?"block":"none"; this.diagram.style.display=mode==="diagram"?"block":"none";
    this.status.textContent=text; this.status.hidden=!text;
    this.container.dispatchEvent(new CustomEvent("viewermode",{detail:{mode}}));
    this.refreshLite();
  }
  requestAsset(){
    if(this.forceDiagram || this.lost || !this.view || this.state.beatId==="river" || this.state.beatId==="coast")return;
    const part=this.view==="fish"?"exterior":this.view==="arches"?"branchial":"tissue";
    if(part==="exterior"&&this.state.beatId==="breath"&&!this.warmed){
      this.warmed=true;
      const prepare=name=>modelGroups((this.modelURL||"shared/salmon.glb").replace(/salmon\.glb$/,name+".glb")).catch(()=>null);
      prepare("branchial").then(g=>{
        this.cutModel=g;this.prepareCut();
        return prepare("tissue");
      });
      for(const id of ["operculum","cutaway","arches","filament","healthy","healthy-comparison","affected"])loadLitePlate(id);
    }
    if(this.current===part&&this.mode==="webgl")return;
    if(this.loading===part)return;
    if(this.mode==="diagram" && this.failed[part] && this.lastFailed===part)return;
    this.lastFailed=null;this.loading=part;
    if(this.assets[part]){
      this.activate(part);
      return;
    }
    this.setMode("diagram",this.failed[part]?"3D unavailable · illustrated view":"",true);
    if(this.failed[part]){this.lastFailed=part;this.loading=null;return;}
    this.load(part);
  }
  prepareCut(){
    if(!this.cutModel || this.current!=="exterior" || this.lost || this.mode!=="webgl" || this.assets.branchial || this.loading)return;
    try{
      this.assets.branchial=this.upload(this.cutModel);
      this.container.dataset.archReady="true";
      this.draw();
    } catch { this.cutModel=null; }
  }
  activate(part){
    this.groups=this.assets[part].groups;
    this.textures=this.assets[part].textures;
    this.tracks=this.assets[part].tracks;
    this.joints=this.tracks.map(()=>new Matrix4());
    this.current=part;this.loading=null;
    if(part==="branchial")this.container.dataset.archReady="true";
    delete this.container.dataset.rendererReason;
    this.container.dataset.asset=part;
    this.container.dataset.modelTriangles=this.assets[part].count;
    this.container.dataset.modelTextures=this.textures.length;
    this.setMode("webgl","");
    this.prepareCut();this.draw();
  }
  async load(part) {
    try {
      const gl=this.canvas.getContext("webgl",{alpha:true,antialias:true,preserveDrawingBuffer:false});
      if(!gl) throw Error("WebGL unavailable");
      this.gl=gl;
      const url=(this.modelURL||"shared/salmon.glb").replace(/salmon\.glb$/,part+".glb");
      const groups=await modelGroups(url);
      if(gl.isContextLost()||this.loading!==part)return;
      if(!groups[tissueGroup(this.view)]?.batches.length)throw Error("Model missing active geometry");
      this.assets[part]??=this.upload(groups);
      if(!gl.isContextLost())this.activate(part);
    } catch(error) {
      if(this.loading!==part || this.lost)return;
      this.failed[part]=true;this.loading=null;this.lastFailed=part;
      this.setMode("diagram","3D unavailable · illustrated view",true);this.container.dataset.rendererReason=error.message;
      this.draw();
    }
  }
  upload(groups) {
    const gl=this.gl;
    if(!this.program || !gl.isProgram(this.program)){
    const derivatives=gl.getExtension("OES_standard_derivatives");
    const fragment=(derivatives?"#extension GL_OES_standard_derivatives : enable\n#define HAS_DERIVATIVES\n":"")+fragmentSource;
    this.program=programFor(gl,vertexSource,fragment);
    const names=["position","normal","color","uv","morphA","bendNA","morphB","bendNB"];
    this.attr=Object.fromEntries(names.map(n=>[n,gl.getAttribLocation(this.program,n)]));
    this.attrs=Object.values(this.attr);
    const uniforms=["cameraView","projection","joint","weights","factor","material","maps","options","emission","baseMap","metalRoughMap","normalMap","aoMap","shadowMap","lightMatrix","keyDirection","shadowStep","water","layerKind","follow","exposeArch","archCenter"];
    this.uniforms=Object.fromEntries(uniforms.map(n=>[n,gl.getUniformLocation(this.program,n)]));
    gl.useProgram(this.program);
    for(const [i,name] of ["baseMap","metalRoughMap","normalMap","aoMap","shadowMap"].entries()) gl.uniform1i(this.uniforms[name],i);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    this.blank=uploadedTexture(gl,null);


    this.composite=programFor(gl,screenVertex,screenFragment);
    this.quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    this.quadAttr=gl.getAttribLocation(this.composite,"uv");
    this.snapshot=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.snapshot);
    for(const side of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,side,gl.CLAMP_TO_EDGE);
    for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
    }
    gl.useProgram(this.program);
    gl.activeTexture(gl.TEXTURE0);
    const textures=groups.fish.textures.map(t=>uploadedTexture(gl,groups.fish.images[t.source],t.sampler));
    const uploadBuffer=(target,data)=>{
      const buffer=gl.createBuffer();gl.bindBuffer(target,buffer);gl.bufferData(target,data,gl.STATIC_DRAW);return buffer;
    };
    const index32=gl.getExtension("OES_element_index_uint");
    let triangles=0;
    for(const g of Object.values(groups)) {
      g.gpu=g.streams.map(s=>({base:uploadBuffer(gl.ARRAY_BUFFER,s.vertices),morphs:s.morphs.map(m=>uploadBuffer(gl.ARRAY_BUFFER,m.vertices))}));
      g.draws=g.batches.map(b=>{
        const wide=b.indices.BYTES_PER_ELEMENT===4;
        if(wide && !index32) throw Error("32-bit model indices unavailable");
        triangles+=b.indices.length/3;
        return {...b,elements:uploadBuffer(gl.ELEMENT_ARRAY_BUFFER,b.indices),type:wide?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT};
      }).sort((a,b)=>Number(a.material.alphaMode==="BLEND")-Number(b.material.alphaMode==="BLEND"));
      g.probes=g.batches.map(b=>{
        const mesh=new Mesh(b.geometry,pickingMaterial);mesh.matrixAutoUpdate=false;mesh.matrixWorldAutoUpdate=false;
        return {mesh,joint:b.joint,streamIndex:b.streamIndex};
      });
    }
    if(groups.healthy.draws.length||groups.arches.draws.length)this.makeTissueShadows(groups);
    const tracks=groups.fish.channels.map(c=>{
      if(!c) return null;
      const track=new QuaternionKeyframeTrack("rotation",c.times,c.rotations.flat());
      return {sample:track.createInterpolant(),duration:c.times.at(-1),pivot:new Vector3().fromArray(c.pivot)};
    });
    this.neutral=new Matrix4();
    this.tempQuat=new Quaternion();
    gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
    return {groups,textures,tracks,count:triangles};
  }
  makeTissueShadows(groups) {
    // These three anatomical preparations are rigid. Their contact shadows need a single small pass per context.
    const gl=this.gl, program=programFor(gl,shadowVertex,shadowFragment);
    const attr=gl.getAttribLocation(program,"position"),matrix=gl.getUniformLocation(program,"lightMatrix");
    const framebuffer=gl.createFramebuffer(),depth=gl.createRenderbuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,shadowSize,shadowSize);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.enableVertexAttribArray(attr);
    gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,2);gl.disable(gl.CULL_FACE);
    for(const g of [groups.arches,groups.healthy,groups.affected]) {
      if(!g.draws.length)continue;
      const radius=Math.max(.1,Math.hypot(...g.extent)),target=new Vector3().fromArray(g.center);
      const light=new OrthographicCamera(-radius,radius,radius,-radius,radius,5*radius);
      light.position.copy(target).addScaledVector(keyWorld,3*radius);light.lookAt(target);light.updateMatrixWorld();
      g.lightMatrix=new Matrix4().multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse);
      const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,shadowSize,shadowSize,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
      for(const p of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER]) gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){gl.deleteTexture(texture);continue;}
      g.shadow=texture;gl.viewport(0,0,shadowSize,shadowSize);gl.clearColor(1,0,0,1);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(matrix,false,g.lightMatrix.elements);
      for(const batch of g.draws){
        gl.bindBuffer(gl.ARRAY_BUFFER,g.gpu[batch.streamIndex].base);gl.vertexAttribPointer(attr,3,gl.FLOAT,false,48,0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,batch.elements);gl.drawElements(gl.TRIANGLES,batch.indices.length,batch.type,0);
      }
    }
    gl.disableVertexAttribArray(attr);gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindRenderbuffer(gl.RENDERBUFFER,null);
    gl.deleteFramebuffer(framebuffer);gl.deleteRenderbuffer(depth);gl.deleteProgram(program);gl.clearColor(0,0,0,0);
  }
  update(patch) {
    const previous=this.plan,oldBeat=this.state.beatId,oldHotspot=this.state.hotspotId;
    if(patch.inspect===false && this.state.inspect) this.cancelGesture();
    if(Object.hasOwn(patch,"inspection")) {
      const limits=sceneInspection(patch.inspection),previousLimits=this.inspection;
      const changed=Object.keys(inspectionAxes).some(axis=>
        limits.home[axis]!==previousLimits.home[axis] || limits[axis][0]!==previousLimits[axis][0] || limits[axis][1]!==previousLimits[axis][1]);
      this.inspection=limits;
      // A new guided scene starts at its authored home. Explicit offsets from the controller take precedence.
      if((patch.beatId!==undefined && patch.beatId!==oldBeat) || (changed && !this.state.inspect)) Object.assign(this.state,limits.home);
    }
    Object.assign(this.state,patch);
    Object.assign(this.state,inspectionCoordinates(this.state,this.inspection));
    this.canvas.style.touchAction=this.state.inspect?"none":"pan-y pinch-zoom";
    this.container.style.touchAction=this.mode==="webgl"?this.canvas.style.touchAction:"auto";
    this.container.dataset.inspect=String(Boolean(this.state.inspect));
    this.plan=planFor(this.state);
    if(previous && oldHotspot!==this.state.hotspotId && this.state.hotspotId && !this.state.reducedMotion && oldBeat===this.state.beatId && this.state.beatId==="breath") {
      this.jump={start:performance.now(),from:primary(previous)};
    } else if(oldBeat!==this.state.beatId || oldHotspot!==this.state.hotspotId || this.state.reducedMotion) this.jump=null;
    const view=primary(this.plan).view;
    if(this.view!==view || this.state.beatId!==oldBeat) {
      const plate=plateFor(view,this.id,this.state.beatId==="lesion"); this.diagram.innerHTML=plate.svg;
      this.basePlate=plate;this.plateShift=plate.shift;this.liteID=undefined;this.litePlate=null;
      this.canvas.setAttribute("aria-label","Rotatable anatomical model. "+plate.description);
    }
    this.view=view; this.container.dataset.anatomyView=view;
    this.requestAsset();this.refreshLite();this.draw();
  }
  refreshLite() {
    if(!this.view || this.mode!=="diagram") {delete this.container.dataset.plateSource;return;}
    const id=this.allowLite?liteIDFor(this.state,this.view):null;
    if(id===this.liteID) return;
    this.liteID=id;this.litePlate=null;
    delete this.container.dataset.cutaway;
    const epoch=this.liteEpoch=(this.liteEpoch||0)+1;
    this.container.dataset.plateSource="diagram";
    this.diagram.innerHTML=this.basePlate.svg;this.status.textContent=this.baseStatus;
    this.diagram.style.visibility=id?"hidden":"visible";
    this.waitingPlate=!!id;
    if(!id) return;
    // Each preview is a small encoding of the same camera frame. Keep the
    // landing poster independent so the first WebGL paint preserves its pose.
    const preview=!this.poster && previewFrames[id];
    if(preview) {
      const img=new Image();
      img.src=preview;
      img.alt=this.basePlate.description;
      img.style.cssText="display:block;width:100%;height:100%;object-fit:contain;";
      this.diagram.replaceChildren(img);
      this.diagram.style.visibility="visible";
      this.container.dataset.plateSource="preview";
    }
    const loaded=loadLitePlate(id);
    // Keep the actual HTML image mounted until the first GL frame. Do not
    // replace a decoded photograph of the model with a second SVG paint.
    loaded.then(plate=>{
      if(this.mode!=="diagram" || epoch!==this.liteEpoch || id!==this.liteID) return;
      this.waitingPlate=false;
      this.diagram.style.visibility=this.poster&&!this.container.dataset.posterError?"hidden":"visible";
      if(!plate){
        if(preview) {
          this.diagram.innerHTML=this.basePlate.svg;
          this.container.dataset.plateSource="diagram";
        }
        this.draw();return;
      }
      if(this.poster&&!this.container.dataset.posterError){
        this.litePlate=plate;
        this.container.dataset.plateSource="rendered";
        this.status.textContent=this.baseStatus?"Anatomical still":"";
        this.draw();return;
      }
      if(id==="cutaway")this.container.dataset.cutaway="open";
      const image=plate.image.isConnected?plate.image.cloneNode():plate.image;
      image.style.cssText="display:block;width:100%;height:100%;object-fit:contain;";
      image.alt=id==="cutaway"?"A schematic cutaway reveals one gill arch behind the eye.":this.basePlate.description+" Rendered anatomical still.";
      this.diagram.replaceChildren(image);this.litePlate=plate;
      this.container.dataset.plateSource="rendered";
      this.status.textContent=this.baseStatus.startsWith("3D unavailable")?"3D unavailable · rendered still":"Rendered still";
      this.draw();
    });
  }
  draw() {
    if(!this.view) return;
    if(this.poster && this.mode==="diagram") {
      const plate=this.litePlate || this.container.dataset.posterError;
      this.diagram.style.visibility=this.container.dataset.posterError?"visible":"hidden";
      this.pins.style.visibility=plate?"visible":"hidden";
      this.leader.style.visibility=plate?"visible":"hidden";
    } else {
      this.pins.style.visibility=this.leader.style.visibility=this.mode==="diagram"&&this.waitingPlate?"hidden":"visible";
    }
    const {width:w,height:h}=this.container.getBoundingClientRect();
    if(w<1 || h<1) return;
    const now=performance.now();
    if(this.mode==="webgl" && this.state.beatId==="hero" && !this.state.inspect && !this.state.reducedMotion && !this.heroComplete && !document.hidden) {
      // Two authored ventilation cycles on arrival. The plate then holds for inspection.
      const rect=this.container.getBoundingClientRect();
      if(rect.bottom>0 && rect.top<innerHeight) {
        this.heroStart??=now;
        const duration=(this.tracks[0]?.duration || 0)*2;
        this.heroTime=Math.min(duration,Math.max(0,(now-this.heroStart-120)/1000));
        this.heroComplete=this.heroTime>=duration;
        if(!this.heroComplete && !this.frame) this.frame=requestAnimationFrame(()=>{this.frame=0;this.draw();});
      }
    }
    let plan=this.plan;
    if(this.jump && this.mode==="webgl") {
      const blend=ease(now-this.jump.start,0,560);
      if(blend===1) this.jump=null;
      else {
        const start=this.jump.from,end=primary(plan);
        const slide=k=>mix(start[k],end[k],blend);
        if(start.view===end.view)plan=single(pose(end.view,slide("zoom"),slide("yaw"),slide("pitch"),end.focus||start.focus,slide("attention")));
        else this.jump=null;
        if(!this.frame) this.frame=requestAnimationFrame(()=>{this.frame=0;this.draw();});
      }
    }
    const keyOpen=this.view!=="exchange"?0:
      (this.state.beatId==="capacity" || this.state.reducedMotion?1:ease(this.state.time,45.4,48.2));
    this.drawExchange(w,h,keyOpen);
    let points;
    if(this.mode==="webgl" && !this.gl.isContextLost()) points=this.draw3D(w,h,plan,keyOpen);
    else {
      const plate=this.litePlate, pw=plate?.width||720, ph=plate?.height||400, scale=Math.min(w/pw,h/ph);
      const anchors=plate?.anchors||plateAnchors[this.view],shift=plate?0:(this.plateShift||0);
      points=Object.fromEntries(Object.entries(anchors).map(([id,[x,y]])=>[id,[(w-pw*scale)/2+(x+shift)*scale,(h-ph*scale)/2+y*scale]]));
    }
    this.drawPins(w,h,points);
  }
  drawExchange(w,h,amount) {
    const visible=this.mode==="webgl" && amount>0;
    this.exchangeKey.hidden=!visible; this.exchangeKey.style.display=visible?"grid":"none";
    if(!visible) return;
    const compact=w<490;
    const key=this.exchangeKey;
    if(this.compact!==compact) {
      key.innerHTML=exchangeSection(compact);
      this.particles=[...key.querySelectorAll("[data-start]")];this.compact=compact;
    }
    // An enlarged cross-section stays readable when the 3D specimen is rotated.
    Object.assign(key.style,compact
      ? {left:"2%",right:"2%",top:"62%",bottom:"1%",borderLeft:"none"}
      : {left:"59%",right:"2.5%",top:"13%",bottom:"13%",borderLeft:"1px solid rgba(151,190,179,.3)"});
    key.style.opacity=String(amount);
    const phase=this.state.reducedMotion?.35:(this.state.time%3)/3;
    for(const dot of this.particles) {
      const a=dot.dataset.start.split(",").map(Number),b=dot.dataset.end.split(",").map(Number);
      const p=(phase+Number(dot.dataset.phase))%1;
      dot.setAttribute("cx",mix(a[0],b[0],p));dot.setAttribute("cy",mix(a[1],b[1],p));
    }
  }
  relevantPin(id) {
    const {beatId}=this.state;
    return beatId==="hero" && id==="operculum" || beatId==="breath" || beatId==="lesion" && id==="affected-tissue" || beatId==="capacity" && id==="oxygen";
  }
  drawPins(w,h,points) {
    const {beatId,hotspotId}=this.state;
    let caption=null;this.leader.hidden=true;
    for(const [id,b] of Object.entries(this.buttons)) {
      const p=points[id];
      const visible=!!(p && this.relevantPin(id) && p[0]>12 && p[0]<w-12 && p[1]>12 && p[1]<h-12);
      b.hidden=!visible; b.style.display=visible?"grid":"none"; b.style.placeItems="center";
      if(!visible) continue;
      let [x,y]=p;
      if(id==="filament" || id==="operculum" || (beatId!=="lesion" && (id==="affected-tissue" || id==="lamella"))){
        const dx=id==="operculum"?-1:1;
        const aimX=clampTo(x+dx*Math.min(48,w*.09),[23,w-23]);
        const aimY=clampTo(y+(id==="lamella" || y>h*.35?-1:1)*Math.min(115,h*.40),[23,h-23]);
        this.leader.hidden=false;
        Object.assign(this.leader.style,{left:x+"px",top:y+"px",width:Math.hypot(aimY-y,aimX-x)+"px",
          transform:"rotate("+Math.atan2(aimY-y,aimX-x)+"rad)"});
        x=aimX;y=aimY;
      }
      b.style.left=x+"px"; b.style.top=y+"px"; b.setAttribute("aria-pressed",String(id===hotspotId));
      if(this.captionFor===id) caption={id,p:[x,y]};
    }
    this.tip.hidden=!caption; this.tip.style.display=caption?"block":"none";
    if(caption) {
      this.tip.textContent=beatId==="hero"?"Inspect gill cover":labels[caption.id];
      const labelW=this.tip.offsetWidth,labelH=this.tip.offsetHeight,[x,y]=caption.p;
      this.tip.style.left=Math.max(5,Math.min(w-labelW-5,x-labelW/2))+"px";
      this.tip.style.top=(y-22-labelH<4?y+20:y-22-labelH)+"px";
    }
  }
  updateJoints() {
    const seconds=this.state.reducedMotion?0:(this.state.beatId==="hero"?this.heroTime||0:this.state.time);
    this.poseTime=seconds;
    const manual=this.state.beatId==="hero" && this.state.inspect && this.state.breathPhase!=null;
    this.breathTime=manual?this.state.breathPhase*2.4:seconds;
    for(let i=0;i<this.tracks.length;i++) {
      if(!this.tracks[i]) continue;
      const {sample,duration,pivot}=this.tracks[i];
      this.tempQuat.fromArray(sample.evaluate(this.breathTime%duration)).normalize();
      const m=this.joints[i].makeRotationFromQuaternion(this.tempQuat);
      const shifted=pivot.clone().applyMatrix4(m);
      m.setPosition(pivot.clone().sub(shifted));
    }
  }
  draw3D(w,h,plan,keyOpen) {
    const gl=this.gl,ratio=this.director?1:Math.min(window.devicePixelRatio||1,w<500?1.5:2,1800/Math.max(w,h)),cw=Math.round(w*ratio),ch=Math.round(h*ratio);
    if(this.canvas.width!==cw || this.canvas.height!==ch) {this.canvas.width=cw;this.canvas.height=ch;}
    this.updateJoints();
    if(this.poster){
      const phase=(this.breathTime/2.4)%1;
      this.container.dataset.phase=String(Math.round(phase*100));
      this.leader.style.opacity=this.heroComplete||this.state.inspect||this.state.reducedMotion?"1":".53";
    }
    const first=this.drawLayer(plan.a,w,h,keyOpen);
    if(!plan.b) return first;
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.snapshot);
    // Capture the complete opaque outgoing scene before the next draw. This prevents internal surfaces from showing through.
    gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGBA,0,0,cw,ch,0);
    const second=this.drawLayer(plan.b,w,h,keyOpen);
    gl.viewport(0,0,cw,ch); gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE); gl.useProgram(this.composite);
    this.attrs.forEach(a=>gl.disableVertexAttribArray(a));
    gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);gl.enableVertexAttribArray(this.quadAttr);
    gl.vertexAttribPointer(this.quadAttr,2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,this.snapshot); gl.enable(gl.BLEND);
    gl.blendColor(0,0,0,1-plan.blend);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disable(gl.BLEND);gl.disableVertexAttribArray(this.quadAttr);gl.enable(gl.DEPTH_TEST);
    return this.jump || plan.blend>=.5?second:first;
  }
  drawLayer(pose,w,h,keyOpen) {
    const {gl,camera,state}=this;
    const group=this.groups[tissueGroup(pose.view)];
    const comparisonView=state.beatId==="lesion";
    const bounds=comparisonView?this.groups.healthy:group;
    const open=pose.view==="exchange"?keyOpen:0;
    const vw=w*(w>=490?1-.42*open:1),vh=h*(w<490?1-.38*open:1);
    const cw=this.canvas.width,ch=this.canvas.height;
    gl.viewport(0,Math.round((h-vh)*ch/h),Math.round(vw*cw/w),Math.round(vh*ch/h));
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);
    const aspect=vw/vh, [ex,ey,ez]=bounds.extent;
    const hero=state.beatId==="hero";
    const naturalWidth=Math.max(.001,ex,ez,ey*aspect,ez*.25*aspect);
    const halfWidth=(hero?ex*Math.max(1,aspect/1.8):naturalWidth)/pose.zoom;
    camera.zoom=state.magnification;
    camera.left=-halfWidth;camera.right=halfWidth;camera.top=halfWidth/aspect;camera.bottom=-camera.top;
    const target=new Vector3().fromArray(bounds.center);
    // Use the reference preparation's framing in each local group, even when a lesion changes the mesh bounds.
    if(comparisonView){
      target.sub(new Vector3().fromArray(bounds.origin)).add(new Vector3().fromArray(group.origin));
      target.x-=bounds.extent[0]*.085;
    }
    const focus=anchorPosition(group,pose.focus,this.joints);
    if(focus) target.lerp(focus,pose.attention);
    if(pose.view==="fish" && pose.focus==="operculum" && !this.director){
      // Pan slightly ahead of the zoom, leaving space for the whole mouth on narrow devices.
      target.x=Math.min(target.x,-2.59+halfWidth*.925);
    }
    camera.quaternion.setFromEuler(new Euler(radians(-(pose.pitch+state.elevation)),radians(pose.yaw+state.rotation),0,"YXZ"));
    camera.position.set(0,0,8).applyQuaternion(camera.quaternion).add(target);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    const u=this.uniforms,attr=this.attr;
    gl.uniformMatrix4fv(u.lightMatrix,false,(group.lightMatrix||this.neutral).elements);
    const chosen=state.hotspotId==="filament";
    const follow=group===this.groups.arches ? (this.filmFocus??(chosen?1.:state.reducedMotion?Number(state.time>=35):ease(state.time,32.8,36))) : 0;
    gl.uniform1f(u.follow,follow);
    const sideLight=state.raking===true;
    const key=sideLight?new Vector3(-1,.35,.08).normalize():keyWorld;
    gl.uniform3fv(u.keyDirection,key.clone().applyQuaternion(camera.quaternion.clone().invert()).toArray());
    gl.uniform4f(u.water,this.poseTime,Number(sideLight),group.origin[0],.5-.5*Math.cos(2*Math.PI*(this.breathTime/2.4-.23)));
    gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,group.shadow||this.blank);
    gl.uniform1f(u.shadowStep,group.shadow&&!sideLight?1/shadowSize:0);
    gl.uniformMatrix4fv(u.cameraView,false,camera.matrixWorldInverse.elements);
    gl.uniformMatrix4fv(u.projection,false,camera.projectionMatrix.elements);
    const stateWeights=group.streams.map(stream=>{
      const jaw=stream.weights?.times.length===25;
      const w=morphAt(stream,jaw?this.breathTime:this.poseTime,state.reducedMotion&&!jaw);
      const envelope=state.beatId==="hero"&&!jaw?ease(this.poseTime,0,.86)*(1-ease(this.poseTime,3.37,4.8)):1;
      return w.map(a=>a*envelope);
    });
    const inHead=pose.view==="fish" && this.assets.branchial && !hero &&
      Math.abs(pose.yaw+state.rotation)<48 && Math.abs(pose.pitch+state.elevation)<33;
    const opening=inHead?(this.director?(this.filmCut||0):state.beatId==="breath"?
      (state.cutaway??(!state.reducedMotion&&!state.hotspotId?ease(state.time,25.55,26.87):0)):0):0;
    gl.uniform1f(u.exposeArch,opening);
    if(opening>0)gl.uniform3fv(u.archCenter,new Vector3(-1.748,.024,.145).applyMatrix4(camera.matrixWorldInverse).toArray());
    if(opening>0)this.container.dataset.cutaway="open";
    else if(this.container.hasAttribute("data-cutaway"))delete this.container.dataset.cutaway;
    const drawMeshes=(group,placement=null)=>{
    let streamIndex=-1;
    for(const batch of group.draws) {
      if(streamIndex!==batch.streamIndex) {
        streamIndex=batch.streamIndex;const gpu=group.gpu[streamIndex];
        gl.bindBuffer(gl.ARRAY_BUFFER,gpu.base);
        for(const [loc,n,offset] of [[attr.position,3,0],[attr.normal,3,12],[attr.color,4,24],[attr.uv,2,40]]) {
          gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,48,offset);
        }
        for(const [i,pair] of [[attr.morphA,attr.bendNA],[attr.morphB,attr.bendNB]].entries()) {
          if(gpu.morphs[i]) {
            gl.bindBuffer(gl.ARRAY_BUFFER,gpu.morphs[i]);
            pair.forEach((a,j)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,12*j);});
          } else pair.forEach(a=>{gl.disableVertexAttribArray(a);gl.vertexAttrib3f(a,0,0,0);});
        }
        const weight=placement?[0,0]:stateWeights[streamIndex];gl.uniform2f(u.weights,weight[0]||0,weight[1]||0);
      }
      gl.uniformMatrix4fv(u.joint,false,(placement||(batch.joint?this.joints[batch.joint-1]:this.neutral)).elements);
      const mat=batch.material,pbr=mat.pbrMetallicRoughness||{},blend=mat.alphaMode==="BLEND";
      gl.uniform1f(u.layerKind,({skin:1,"clear lens":2,fin:3,"fin ray":4,operculum:5})[mat.name]||0);
      gl.uniform4fv(u.factor,pbr.baseColorFactor||[1,1,1,1]);gl.uniform2f(u.material,pbr.metallicFactor??1,pbr.roughnessFactor??1);
      gl.uniform3fv(u.emission,mat.emissiveFactor||[0,0,0]);
      const maps=[pbr.baseColorTexture,pbr.metallicRoughnessTexture,mat.normalTexture,mat.occlusionTexture];
      const active=maps.map((m,i)=>{
        const texture=m && (m.texCoord||0)===0 ? this.textures[m.index] : null;
        gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,texture||this.blank);return Number(!!texture);
      });
      gl.uniform4fv(u.maps,active);
      gl.uniform4f(u.options,mat.normalTexture?.scale??1,mat.occlusionTexture?.strength??1,Number(group!==this.groups.fish),blend?-1:mat.alphaMode==="MASK"?(mat.alphaCutoff??.5):-.1);
      if(mat.doubleSided) gl.disable(gl.CULL_FACE);else gl.enable(gl.CULL_FACE);
      if(blend){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);}
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,batch.elements);
      gl.drawElements(gl.TRIANGLES,batch.indices.length,batch.type,0);
    }
    };
    drawMeshes(group);
    if(opening>0){
      // Reuse the complete preparation at a deliberately illustrative scale.
      // The same depth buffer occludes all parts outside the opening.
      const g=this.assets.branchial.groups.arches;
      const k=.20;
      this.archPlacement??=new Matrix4().fromArray([k,0,0,0,0,k,0,0,0,0,k,0,
        -1.715-k*g.origin[0],.013,.142,1]);
      gl.uniform1f(u.exposeArch,0);
      gl.uniform4f(u.water,this.poseTime,0,g.origin[0],0);
      gl.uniformMatrix4fv(u.lightMatrix,false,g.lightMatrix.elements);
      gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,g.shadow||this.blank);
      gl.uniform1f(u.shadowStep,g.shadow?1/shadowSize:0);
      drawMeshes(g,this.archPlacement);
    }
    gl.activeTexture(gl.TEXTURE0);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
    const points={};
    if(this.director)return points;
    for(const {mesh,joint,streamIndex:i} of group.probes) {
      mesh.matrixWorld.copy(joint?this.joints[joint-1]:this.neutral);
      if(mesh.morphTargetInfluences) for(let j=0;j<mesh.morphTargetInfluences.length;j++) mesh.morphTargetInfluences[j]=stateWeights[i][j]||0;
    }
    // An orthographic visibility ray changes with orbit and deformation, independently of pan and magnification.
    const signature=[pose.yaw+state.rotation,pose.pitch+state.elevation,group===this.groups.fish?this.poseTime:0].join("/");
    if(group.visibilityKey!==signature){group.visibilityKey=signature;group.visibility={};}
    for(const id of Object.keys(plateAnchors[pose.view])) {
      if(!this.relevantPin(id) || (opening>0&&id==="operculum")) continue;
      const p=anchorPosition(group,id,this.joints);
      if(!p) continue;
      const projected=p.clone().project(camera);
      if(Math.abs(projected.x)>1 || Math.abs(projected.y)>1) continue;
      if(group.visibility[id]===undefined) group.visibility[id]=this.anchorVisible(p,projected,group);
      if(group.visibility[id]) points[id]=[(1+projected.x)*vw/2,(1-projected.y)*vh/2];
    }
    return points;
  }
  anchorVisible(world,projected,group) {
    // Test the exact camera ray against bind-pose triangles transformed by the same joint matrices as the GPU.
    const caster=this.raycaster;
    caster.setFromCamera(projected,this.camera);
    const distance=caster.ray.origin.distanceTo(world);
    const tissueTolerance=Math.max(.014,Math.min(.068,Math.max(...group.extent)*.035));
    caster.far=distance-tissueTolerance;
    const hits=[];
    for(const {mesh} of group.probes) {
      mesh.raycast(caster,hits);
      if(hits.length) return false;
    }
    return true;
  }
}

// Trace a real intersection through both mesh surfaces. The two preparations have
// different scene origins. Work in their local coordinates at the same depth.
// Index edges by their vertex pair so no tolerance-based welding is needed.
export async function sectionPair(modelURL) {
  const groups=await modelGroups(modelURL.replace(/salmon\.glb$/,"tissue.glb"));
  const makeTracer=({streams,batches,origin})=>{
    const vertices=streams[0].position.array;
    const stride=vertices.length/3;
    const indices=batches[0].indices;
    const id=(a,b)=>Math.min(a,b)*stride+Math.max(a,b);
    function trace(z) {
      const next=new Map(), coords=new Map();
      for(let i=0;i<indices.length;i+=3) {
        const a=indices[i],b=indices[i+1],c=indices[i+2];
        const za=vertices[3*a+2]>z,zb=vertices[3*b+2]>z,zc=vertices[3*c+2]>z;
        if(za===zb && zb===zc)continue;
        const tri=[a,b,c,a];
        let start,end;
        for(let j=0;j<3;j++){
          const u=tri[j],v=tri[j+1],uz=vertices[u*3+2],vz=vertices[v*3+2];
          if((uz>z)===(vz>z))continue;
          if(uz<z){end=id(u,v);continue;}
          start=id(u,v);
          const w=(z-uz)/(vz-uz);
          const x=mix(vertices[u*3],vertices[v*3],w)-origin[0];
          const y=mix(vertices[u*3+1],vertices[v*3+1],w)-origin[1];
          coords.set(start,[(x+.67)*400,(.69-y)*400]);
        }
        next.set(start,end);
      }
      // Render only closed paths. Even-odd fill preserves any interior voids.
      let path="";
      for(const first of next.keys()){
        let key=first,cmd="M",line="",previous=null;
        do{
          if(!next.has(key))throw Error("Open section contour");
          const [x,y]=coords.get(key);
          if(!previous || Math.hypot(x-previous[0],y-previous[1])>1.05){
            line+=cmd+x.toFixed(2)+" "+y.toFixed(2);
            cmd="L";previous=[x,y];
          }
          const target=next.get(key);
          next.delete(key);key=target;
        }while(key!==first);
        path+=line+"Z";
      }
      if(!path)throw Error("No visible tissue");
      return path;
    }
    return trace;
  };
  const trace=[groups.healthy,groups.affected].map(makeTracer);
  const cache=new Map();
  return position=>{
    if(!cache.has(position)){
      // Avoid coplanar runs along the meshing grid, including the centre plane.
      const depth=.139731-.006995*position;
      cache.set(position,trace.map(f=>f(depth)));
    }
    return cache.get(position);
  };
}

// Progressive 288 × 160 WebP frames for slow connections.
const previewFrames={
  "affected": "data:image/webp;base64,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",
  "arches": "data:image/webp;base64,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",
  "cutaway": "data:image/webp;base64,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",
  "filament": "data:image/webp;base64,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",
  "fish": "data:image/webp;base64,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",
  "healthy-comparison": "data:image/webp;base64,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",
  "healthy": "data:image/webp;base64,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",
  "operculum": "data:image/webp;base64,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"
};
