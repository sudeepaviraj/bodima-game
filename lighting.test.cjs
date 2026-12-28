'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const lighting=require('./lighting.js');

test('fallback lighting follows room boundaries, surface normals and lamps',()=>{
 const model={total:3,lamps:[[0,2,2,0],[0,2,12,5]],items:[{
  xyz:[0,1,2, 0,1,2, 0,1,12],
  norm:[0,1,0, 0,-1,0, 0,1,0],
  codes:[0xffffff,0xffffff,0xffffff]
 }]};
 const result=lighting.fallbackLighting(model);
 assert.equal(result.length,21);assert.equal(result[6],0);assert.equal(result[20],5);
 assert(result[3]>result[0]);assert(result[3]>result[10]);
 for(const value of result)assert(Number.isFinite(value))
});

test('high-quality ground materials include procedural surface detail',()=>{
 class Vector3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}
 class Matrix4{}
 class ShaderMaterial{constructor(options){Object.assign(this,options)}}
 class RenderTarget{constructor(){this.depthTexture=null}}
 class Scene{add(){}}
 class Camera{}
 const T={Vector3,Vector4:class{},Vector2:class{},Matrix4,ShaderMaterial,WebGLRenderTarget:RenderTarget,DepthTexture:class{},OrthographicCamera:Camera,MeshDepthMaterial:class{},Scene,Mesh:class{},PlaneGeometry:class{},NearestFilter:1,LinearFilter:1,UnsignedIntType:1,DoubleSide:1};
 const shader=lighting(T,{capabilities:{isWebGL2:true}}, {}, {}, {detail:true});
 const ground=shader.material({fog:true,ground:true,dynamic:false},null,{});
 const normal=shader.material({fog:true,dynamic:false},null,{});
 assert(ground.fragmentShader.includes('float coarse=noise'));
 assert.equal(ground.uniforms.headlamps.value.length,3);
 assert(ground.fragmentShader.includes('vec4 lamp=headlamps[i]'));
 assert(!normal.fragmentShader.includes('float coarse=noise'))
});

test('surface types follow colour, size and use',()=>{
 const {id,guess}=require('./surfaces.js');
 assert.equal(guess(0x59747b,false,false,.05,1.49,1.67),id.glass);
 assert.equal(guess(0x774739,false,false,2.4,.12,.2),id.beam);
 assert.equal(guess(0x774739,false,false,.12,1.65,.12),id.wood);
 assert.equal(guess(0xffe6c2,false,false,9.8,3.4,14),id.plaster);
 assert.equal(guess(0xc33e37,true,true),id.paint);
 assert.equal(guess(0x282839,true,true),id.rubber);
 assert.equal(guess(0xc17447,true),id.skin)
});

test('high and performance graphics use separate shaders',()=>{
 class V{} class ShaderMaterial{constructor(o){Object.assign(this,o)}}
 class Vector3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}
 const T={Vector3,Vector4:V,Vector2:V,Matrix4:V,ShaderMaterial,DoubleSide:1};
 const rich=lighting(T,{capabilities:{isWebGL2:true}},{},{},{}).material({fog:true},null,{});
 assert.equal(rich.other.other,rich);
 assert(rich.fragmentShader.includes('sampler2DShadow'));
 assert(!rich.other.fragmentShader.includes('sampler2DShadow'));
 const basic=lighting(T,{capabilities:{isWebGL2:false}},{},{},{}).material({fog:true},null,{});
 assert.equal(basic.other,undefined);assert(!basic.fragmentShader.includes('sampler2DShadow'))
});

test('photo sheets are present and match the shader layers',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const size=name=>{const b=fs.readFileSync(path.join(__dirname,name));let i=2;while(i<b.length){const m=b[i+1];if(m>=0xc0&&m<=0xc2)return [b.readUInt16BE(i+7),b.readUInt16BE(i+5)];i+=2+b.readUInt16BE(i+2)}};
 assert.deepEqual(size('materials-color.jpg'),[5120,4096]);
 assert.deepEqual(size('materials-surface.jpg'),[5120,4096]);
 assert.deepEqual(size('materials-plants.jpg'),[4096,2048]);
 const layers=require('./realism.js').PHOTO_LAYERS;
 assert(layers>18&&layers<=20)
});
