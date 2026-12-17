import { GIFEncoder, applyPalette, quantize } from 'gifenc';

import type { SpriteImage } from './image-decoder';
import { getAnimation } from './sprite-layout';
import { renderSpriteSheet } from './sprite-renderer';

export async function exportGif(
    images: readonly SpriteImage[],
    normalize: boolean,
    smoothing: boolean,
    onProgress: (value: number) => void,
    gap = 2,
): Promise<Blob> {
    const { frameCount, driver: timeline } = getAnimation(images);
    const encoder = GIFEncoder();
    const layoutCanvas = renderSpriteSheet(
        images,
        0,
        normalize,
        smoothing,
        undefined,
        gap,
    );
    const { width, height } = layoutCanvas;

    layoutCanvas.width = 0;
    layoutCanvas.height = 0;

    let commonPalette: ReturnType<typeof quantize> | undefined;

    for (let index = 0; index < frameCount; index += 1) {
        const canvas = renderSpriteSheet(
            images,
            index,
            normalize,
            smoothing,
            undefined,
            gap,
        );

        try {
            const context = canvas.getContext('2d', { willReadFrequently: true });

            if (!context) throw new Error('canvas-unavailable');

            const pixels = context.getImageData(0, 0, width, height);

            if (index === 0) {
                commonPalette = quantize(pixels.data, 255, {
                    format: 'rgba4444',
                    oneBitAlpha: true,
                });
                commonPalette = commonPalette.filter(color => (color[3] ?? 255) > 0);
                commonPalette.unshift([0, 0, 0, 0]);
            }

            if (!commonPalette) throw new Error('encode-failed');

            const opaque = new Uint8ClampedArray(pixels.data);

            for (let pixel = 3; pixel < opaque.length; pixel += 4) {
                const alpha = opaque[pixel] ?? 0;
                opaque[pixel] = alpha < 128 ? 0 : 255;
            }

            const indexed = applyPalette(opaque, commonPalette, 'rgba4444');

            for (let pixel = 0; pixel < pixels.data.length; pixel += 4) {
                if ((pixels.data[pixel + 3] ?? 0) < 128) {
                    indexed[pixel / 4] = 0;
                } else if (indexed[pixel / 4] === 0) {
                    indexed[pixel / 4] = 1;
                }
            }

            encoder.writeFrame(indexed, width, height, {
                palette: commonPalette,
                delay: timeline?.frames[index]?.durationMs ?? 100,
                repeat: 0,
                transparent: true,
                transparentIndex: 0,
            });
        } finally {
            canvas.width = 0;
            canvas.height = 0;
        }

        onProgress(Math.round(((index + 1) / frameCount) * 100));

        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    }

    encoder.finish();

    const bytes = encoder.bytes();
    const buffer = new ArrayBuffer(bytes.byteLength);

    new Uint8Array(buffer).set(bytes);

    return new Blob([buffer], { type: 'image/gif' });
}
