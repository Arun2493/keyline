import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { settings } from './settings';

/** What each text is about, as numbers. Two texts on the same subject have a product near 1. Undefined when the model is not there: then only the words count. */
export async function meanings(texts: string[], log: (s: string) => void): Promise<Float32Array[] | undefined> {
  if (!texts.length || !existsSync(join(settings.meaning, 'model.onnx'))) return undefined;
  const dir = mkdtempSync(join(tmpdir(), 'meaning-')), started = Date.now();
  try {
    writeFileSync(join(dir, 'texts.json'), JSON.stringify(texts));
    await new Promise<void>((done, fail) => {
      const p = spawn('python3', ['newsroom/meaning/vectors.py', settings.meaning, join(dir, 'texts.json'), join(dir, 'vectors.bin')], { stdio: ['ignore', 'ignore', 'pipe'], timeout: 6 * 60000 });
      let said = '';
      p.stderr.on('data', (x) => { said = (said + x).slice(-600); });
      p.on('error', fail);
      p.on('close', (code) => (code === 0 ? done() : fail(new Error(said.trim().split('\n').pop() || `ended with ${code}`))));
    });
    const raw = readFileSync(join(dir, 'vectors.bin')), all = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), size = all.length / texts.length;
    if (!Number.isInteger(size) || size < 64) throw new Error('the answer has the wrong size');
    log(`Compared ${texts.length} texts by what they are about in ${Math.round((Date.now() - started) / 1000)} seconds`);
    return texts.map((_, i) => all.subarray(i * size, (i + 1) * size));
  } catch (e) {
    log(`Comparing by meaning did not work: ${(e as Error).message}`);
    return undefined;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
export const alike = (a: Float32Array, b: Float32Array) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
