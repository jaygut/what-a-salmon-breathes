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
    const loaded=loadLitePlate(id);
    // Keep the actual HTML image mounted until the first GL frame. Do not
    // replace a decoded photograph of the model with a second SVG paint.
    loaded.then(plate=>{
      if(this.mode!=="diagram" || epoch!==this.liteEpoch || id!==this.liteID) return;
      this.waitingPlate=false;
      this.diagram.style.visibility=this.poster&&!this.container.dataset.posterError?"hidden":"visible";
      if(!plate){this.draw();return;}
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
