import type { SpriteImage } from './image-decoder';
import { renderSpriteSheet } from './sprite-renderer';

export type ExportFormat = 'png' | 'jpg' | 'webp' | 'gif';

const mimeTypes: Record<ExportFormat, string> = {
    png: 'image/png',
    jpg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
};

export async function exportSprite(
    images: readonly SpriteImage[],
    format: Exclude<ExportFormat, 'gif'>,
    normalize: boolean,
    smoothing: boolean,
    background: string,
    gap = 2,
    onProgress?: (value: number) => void,
): Promise<Blob> {
    const canvas = renderSpriteSheet(
        images,
        0,
        normalize,
        smoothing,
        format === 'jpg' ? background : undefined,
        gap,
    );

    onProgress?.(50);

    try {
        const blob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(result => {
                if (!result) reject(new Error('encode-failed'));
                else resolve(result);
            }, mimeTypes[format]);
        });

        if (blob.type !== mimeTypes[format]) throw new Error('format-unsupported');

        onProgress?.(100);

        return blob;
    } finally {
        canvas.width = 0;
        canvas.height = 0;
    }
}

export function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
