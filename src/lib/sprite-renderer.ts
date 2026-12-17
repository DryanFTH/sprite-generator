import type { SpriteImage } from './image-decoder';
import { getFrameIndex, getSpriteLayout } from './sprite-layout';
import { getSpriteImageRect } from './sprite-metadata';

export function renderSpriteSheet(
    images: readonly SpriteImage[],
    timelineFrame: number,
    normalize: boolean,
    smoothing: boolean,
    background?: string,
    gap = 2,
): HTMLCanvasElement {
    const layout = getSpriteLayout(images, gap);
    const canvas = document.createElement('canvas');
    canvas.width = layout.width;
    canvas.height = layout.height;
    const context = canvas.getContext('2d');

    if (!context) throw new Error('canvas-unavailable');

    context.imageSmoothingEnabled = smoothing;

    if (background) {
        context.fillStyle = background;
        context.fillRect(0, 0, canvas.width, canvas.height);
    }

    images.forEach((image, index) => {
        const frame = image.frames[getFrameIndex(image, timelineFrame)];

        if (!frame) return;

        const rect = getSpriteImageRect(image, index, layout, normalize);
        context.drawImage(frame.image, rect.startX, rect.startY, rect.sizeX, rect.sizeY);
    });

    return canvas;
}
