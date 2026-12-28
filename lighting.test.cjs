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
