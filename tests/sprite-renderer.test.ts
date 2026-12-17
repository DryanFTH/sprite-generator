import { afterEach, describe, expect, it, vi } from 'vitest';

import type { SpriteImage } from '../src/lib/image-decoder';
import { renderSpriteSheet } from '../src/lib/sprite-renderer';

const originalDocument = globalThis.document;

afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(globalThis, 'document', {
        configurable: true,
        value: originalDocument,
    });
});

describe('sprite renderer', () => {
    it('draws source frames into grid cells with requested smoothing', () => {
        const drawImage = vi.fn();
        const fillRect = vi.fn();
        const context = {
            drawImage,
            fillRect,
            fillStyle: '',
            imageSmoothingEnabled: true,
        };
        const canvas = { width: 0, height: 0, getContext: () => context };
        Object.defineProperty(globalThis, 'document', {
            configurable: true,
            value: { createElement: () => canvas },
        });
        const images = [
            makeImage('a', 4, 2, [{ id: 'a0' }, { id: 'a1' }]),
            makeImage('b', 2, 2, [{ id: 'b0' }]),
        ];

        const output = renderSpriteSheet(images, 1, false, true, '#fff', 1);

        expect(output).toBe(canvas);
        expect([canvas.width, canvas.height]).toEqual([9, 2]);
        expect(context.imageSmoothingEnabled).toBe(true);
        expect(fillRect).toHaveBeenCalledWith(0, 0, 9, 2);
        expect(drawImage.mock.calls).toEqual([
            [images[0]!.frames[1]!.image, 0, 0, 4, 2],
            [images[1]!.frames[0]!.image, 6, 0, 2, 2],
        ]);
    });

    it('reports missing 2D context', () => {
        Object.defineProperty(globalThis, 'document', {
            configurable: true,
            value: { createElement: () => ({ getContext: () => null }) },
        });
        expect(() => renderSpriteSheet([makeImage('x', 1, 1)], 0, false, false)).toThrow(
            'canvas-unavailable',
        );
    });
});

function makeImage(
    id: string,
    width: number,
    height: number,
    frames: { id: string }[] = [{ id }],
) {
    return {
        id,
        name: `${id}.png`,
        mimeType: 'image/png',
        width,
        height,
        frames: frames.map(frame => ({
            image: frame as unknown as VideoFrame,
            durationMs: 100,
        })),
    } satisfies SpriteImage;
}
