// Exercise the n0ise offline renderer's actual WASM finish on identical accumulated pixels.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {renderPost} from '../src/render3d.js';
import {initSync, Tracer} from '../assets/engine/trace/n0trace.js';

test('offline renders start clean; explicit film grain preserves the selected Look without mutating it', async () => {
  const wasm = await readFile(new URL('../assets/engine/trace/n0trace_bg.wasm', import.meta.url));
  initSync({module:wasm});
  const previewLook = Object.freeze({bloom: .3, vignette: .4, grain: .15, contrast: 1.1, saturation: 1.08});
  const clean = renderPost(previewLook);
  const intentional = renderPost(previewLook, {grain:true});
  assert.deepEqual(clean, {...previewLook, grain:0});
  assert.deepEqual(intentional, previewLook);
  assert.deepEqual(renderPost(previewLook, {glow:false, grain:true}), {...previewLook, bloom:0});

  const width=48, height=24, samples=200;
  const render=new Tracer(width,height);
  try {
    // A flat, already-converged patch makes any new per-pixel grain observable without changing light, geometry or samples.
    const accumulated=new Float32Array(width*height*Tracer.band_stride());
    for(let i=0;i<width*height;i++){
      accumulated.set([.16*samples,.16*samples,.16*samples, .16*samples,.16*samples,.16*samples, 0,0,samples, 4*samples, .16*.16*samples, 0,0,0, samples], i*Tracer.band_stride());
    }
    render.put_band(0,accumulated);
    render.set_samples(samples);
    const finish=post=>render.image_fx(true,0,post.bloom,post.vignette,post.grain,post.contrast,post.saturation);
    const noGrain=finish({...clean,vignette:0});
    const withGrain=finish({...intentional,vignette:0});
    const levels=pixels=>new Set(pixels.filter((_,i)=>i%4===0)).size;
    assert.equal(levels(noGrain),1,'high-quality flat pixels stay flat by default');
    assert.ok(levels(withGrain)>2,'deliberately selected grain still renders');
    assert.deepEqual(finish({...clean,vignette:0}),noGrain,'switching grain off restores the clean finish');
  } finally {
    render.free();
  }
});
