import type { SpriteImage } from './image-decoder';

export type SpriteLayout = {
    cellWidth: number;
    cellHeight: number;
    columns: number;
    rows: number;
    width: number;
    height: number;
    gap: number;
};

export function getSpriteLayout(images: readonly SpriteImage[], gap = 2): SpriteLayout {
    if (images.length === 0) throw new Error('empty-image');

    const cellWidth = Math.max(...images.map(image => image.width));
    const cellHeight = Math.max(...images.map(image => image.height));
    const columns = Math.ceil(Math.sqrt(images.length));
    const rows = Math.ceil(images.length / columns);
    const width = columns * cellWidth + (columns - 1) * gap;
    const height = rows * cellHeight + (rows - 1) * gap;

    if (width > 32767 || height > 32767 || width * height > 268_435_456) {
        throw new Error('canvas-too-large');
    }

    return { cellWidth, cellHeight, columns, rows, width, height, gap };
}

export function getFrameIndex(image: SpriteImage, timelineFrame: number) {
    return image.frames.length > 1 ? timelineFrame % image.frames.length : 0;
}

export function getAnimation(images: readonly SpriteImage[]) {
    const animated = images.filter(image => image.frames.length > 1);
    const frameCount = animated.length
        ? Math.max(...animated.map(image => image.frames.length))
        : 1;

    return {
        animated: animated.length > 0,
        frameCount,
        driver: animated.find(image => image.frames.length === frameCount),
    };
}
