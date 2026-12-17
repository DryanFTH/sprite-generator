import { describe, expect, it } from 'vitest';

import type { SpriteImage } from '../src/lib/image-decoder';
import { getFrameIndex, getSpriteLayout } from '../src/lib/sprite-layout';

const image = (width: number, height: number, frames = 1) =>
    ({
        width,
        height,
        frames: Array.from({ length: frames }, () => ({ durationMs: 100 })),
    }) as SpriteImage;

describe('sprite layout', () => {
    it('rejects empty input', () =>
        expect(() => getSpriteLayout([])).toThrow('empty-image'));

    it('calculates square grid and gaps', () => {
        expect(getSpriteLayout([image(16, 8), image(8, 16), image(4, 4)], 2)).toEqual({
            cellWidth: 16,
            cellHeight: 16,
            columns: 2,
            rows: 2,
            width: 34,
            height: 34,
            gap: 2,
        });
    });

    it('rejects canvas beyond browser bounds', () => {
        expect(() => getSpriteLayout([image(32768, 1)])).toThrow('canvas-too-large');
    });

    it('accounts for gap in output bounds', () => {
        expect(getSpriteLayout([image(5, 7), image(5, 7)], 0)).toMatchObject({
            columns: 2,
            rows: 1,
            width: 10,
            height: 7,
            gap: 0,
        });
    });

    it('rejects total pixel count beyond browser bounds', () => {
        expect(() => getSpriteLayout([image(16384, 16384), image(16384, 16384)])).toThrow(
            'canvas-too-large',
        );
    });

    it('wraps animated frame index and holds static images', () => {
        expect(getFrameIndex(image(1, 1, 3), 4)).toBe(1);
        expect(getFrameIndex(image(1, 1), 4)).toBe(0);
    });
});
