import type { SpriteImage } from './image-decoder';
import { type SpriteLayout, getAnimation } from './sprite-layout';

export type SpriteMetadataEntry = {
    startX: number;
    startY: number;
    sizeX: number;
    sizeY: number;
};

export type SpriteMetadataInfo = {
    animated: boolean;
    frameCount: number;
    frameDelayMs?: number;

    cellWidth: number;
    cellHeight: number;
    gap: number;
};

export type SpriteMetadata = Record<string, SpriteMetadataEntry | SpriteMetadataInfo>;

export function getSpriteImageRect(
    image: SpriteImage,
    index: number,
    layout: SpriteLayout,
    normalize: boolean,
): SpriteMetadataEntry {
    const scale = normalize
        ? Math.min(layout.cellWidth / image.width, layout.cellHeight / image.height)
        : 1;
    const sizeX = image.width * scale;
    const sizeY = image.height * scale;
    const column = index % layout.columns;
    const row = Math.floor(index / layout.columns);
    const cellX = column * (layout.cellWidth + layout.gap);
    const cellY = row * (layout.cellHeight + layout.gap);

    return {
        startX: cellX + Math.floor((layout.cellWidth - sizeX) / 2),
        startY: cellY + Math.floor((layout.cellHeight - sizeY) / 2),
        sizeX,
        sizeY,
    };
}

function getUniqueKey(name: string, used: Set<string>) {
    const basename = name.replace(/\.[^.]+$/, '') || name;
    let key = basename;
    let suffix = 2;

    while (used.has(key) || key === '_meta') {
        key = `${basename} (${suffix})`;
        suffix += 1;
    }

    used.add(key);

    return key;
}

export function buildSpriteMetadata(
    images: readonly SpriteImage[],
    layout: SpriteLayout,
    normalize: boolean,
): SpriteMetadata {
    const metadata: SpriteMetadata = {};
    const used = new Set<string>();

    images.forEach((image, index) => {
        const key = getUniqueKey(image.name, used);

        metadata[key] = getSpriteImageRect(image, index, layout, normalize);
    });

    const { animated, frameCount, driver } = getAnimation(images);
    const info: SpriteMetadataInfo = {
        animated,
        frameCount,
        cellWidth: layout.cellWidth,
        cellHeight: layout.cellHeight,
        gap: layout.gap,
    };

    if (animated) {
        const durations = driver?.frames.map(frame => frame.durationMs) ?? [];

        info.frameDelayMs = durations.length
            ? Math.round(
                  durations.reduce((sum, delay) => sum + delay, 0) / durations.length,
              )
            : 100;
    }

    metadata._meta = info;

    return metadata;
}

export function createSpriteMetadataBlob(metadata: SpriteMetadata) {
    return new Blob([JSON.stringify(metadata, null, 2)], {
        type: 'application/json',
    });
}
