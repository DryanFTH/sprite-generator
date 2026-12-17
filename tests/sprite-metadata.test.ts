import { describe, expect, it } from 'vitest';

import type { SpriteImage } from '../src/lib/image-decoder';
import { getSpriteLayout } from '../src/lib/sprite-layout';
import {
    buildSpriteMetadata,
    createSpriteMetadataBlob,
    getSpriteImageRect,
} from '../src/lib/sprite-metadata';

const image = (name: string, width: number, height: number, durations = [100]) =>
    ({
        name,
        width,
        height,
        frames: durations.map(durationMs => ({ durationMs })),
    }) as SpriteImage;

describe('sprite metadata', () => {
    it('centers and scales image rectangle when normalized', () => {
        const value = getSpriteImageRect(
            image('a.png', 4, 2),
            0,
            getSpriteLayout([image('a.png', 4, 2), image('b.png', 8, 8)], 0),
            true,
        );

        expect(value).toEqual({ startX: 0, startY: 2, sizeX: 8, sizeY: 4 });
    });

    it('deduplicates names and reserves metadata key', () => {
        const images = [
            image('a.png', 2, 2),
            image('a.jpg', 2, 2),
            image('_meta.png', 2, 2),
        ];
        const result = buildSpriteMetadata(images, getSpriteLayout(images), false);

        expect(Object.keys(result)).toEqual(['a', 'a (2)', '_meta (2)', '_meta']);
    });

    it('records animation metadata and average delay', () => {
        const images = [image('anim.gif', 2, 2, [80, 120])];

        expect(
            buildSpriteMetadata(images, getSpriteLayout(images), false)._meta,
        ).toMatchObject({ animated: true, frameCount: 2, frameDelayMs: 100 });
    });

    it('creates JSON blob', async () => {
        const metadata = buildSpriteMetadata(
            [image('a.png', 1, 1)],
            getSpriteLayout([image('a.png', 1, 1)]),
            false,
        );
        const blob = createSpriteMetadataBlob(metadata);

        expect(blob.type).toBe('application/json');
        expect(JSON.parse(await blob.text())).toEqual(metadata);
    });
});
