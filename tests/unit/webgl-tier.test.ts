import { afterEach, describe, it, expect, vi } from 'vitest';
import { isSoftwareRenderer, detectWebGL, SOFTWARE_RENDERER } from '../../src/lib/three/webgl-tier';

describe('isSoftwareRenderer', () => {
  it.each([
    'SwiftShader Device (Subzero) 1.4',
    'llvmpipe (LLVM 15.0)',
    'ANGLE (Microsoft Basic Render Driver, D3D11)',
    'Mesa Offscreen',
    'SoftPipe',
    'Software Renderer',
  ])('detects software renderer: %s', (name) => {
    expect(isSoftwareRenderer(name)).toBe(true);
  });

  it.each([
    'NVIDIA GeForce RTX 4070',
    'Apple M2',
    'AMD Radeon RX 7800 XT',
    '',
  ])('does not flag hardware renderer: %s', (name) => {
    expect(isSoftwareRenderer(name)).toBe(false);
  });
});

describe('SOFTWARE_RENDERER regex', () => {
  it('is case-insensitive', () => {
    expect(SOFTWARE_RENDERER.test('SWIFTSHADER')).toBe(true);
  });
});

describe('detectWebGL', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([true, false])('rejects WebGL 1-only devices (allowSoftware: %s)', (allowSoftware) => {
    const getContext = vi.fn((name: string) => name === 'webgl' ? { getExtension: () => null } : null);
    vi.stubGlobal('document', { createElement: () => ({ getContext }) });
    expect(detectWebGL({ allowSoftware })).toBe('none');
    expect(getContext.mock.calls.map(([name]) => name)).toEqual(allowSoftware ? ['webgl2', 'webgl2'] : ['webgl2']);
  });

  it.each([true, false])('releases the supported WebGL 2 probe (hardware: %s)', (hardware) => {
    const loseContext = vi.fn();
    const gl = { getExtension: (name: string) => name === 'WEBGL_lose_context' ? { loseContext } : null };
    const getContext = (name: string, attrs?: WebGLContextAttributes) =>
      name === 'webgl2' && (hardware || !attrs?.failIfMajorPerformanceCaveat) ? gl : null;
    vi.stubGlobal('document', { createElement: () => ({ getContext }) });
    expect(detectWebGL({ allowSoftware: !hardware })).toBe(hardware ? 'hardware' : 'software');
    expect(loseContext).toHaveBeenCalledOnce();
  });
});
