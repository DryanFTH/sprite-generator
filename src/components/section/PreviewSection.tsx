import { useEffect, useRef } from 'react';

import { Pause, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { PixelButton } from '@/components/ui/button';
import {
    PixelCard,
    PixelCardContent,
    PixelCardHeader,
    PixelCardTitle,
} from '@/components/ui/card';
import { PixelSlider } from '@/components/ui/slider';
import type { SpriteImage } from '@/lib/image-decoder';
import type { SpriteLayout } from '@/lib/sprite-layout';
import { renderSpriteSheet } from '@/lib/sprite-renderer';
import { cn } from '@/lib/utils';

function SpriteCanvas({
    images,
    frame,
    normalize,
    smoothing,
    gap,
    zoom,
    label,
    errorLabel,
}: {
    images: SpriteImage[];
    frame: number;
    normalize: boolean;
    smoothing: boolean;
    gap: number;
    zoom: number;
    label: string;
    errorLabel: string;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;

        if (!canvas || !images.length) return;

        try {
            const rendered = renderSpriteSheet(
                images,
                frame,
                normalize,
                smoothing,
                undefined,
                gap,
            );
            canvas.width = rendered.width;
            canvas.height = rendered.height;
            canvas.getContext('2d')?.drawImage(rendered, 0, 0);
            rendered.width = 0;
            rendered.height = 0;
        } catch {
            canvas.setAttribute('aria-label', errorLabel);
        }
    }, [images, frame, normalize, smoothing, gap, errorLabel]);

    return (
        <canvas
            ref={canvasRef}
            aria-label={label}
            className='max-h-[60vh] max-w-full object-contain'
            style={{
                width: 'auto',
                height: 'auto',
                imageRendering: 'pixelated',
                transform: `scale(${zoom})`,
            }}
        />
    );
}

export function PreviewSection({
    images,
    layout,
    normalize,
    smoothing,
    gap,
    frame,
    zoom,
    hasAnimation,
    maxFrames,
    playing,
    onFrameChange,
    onZoomChange,
    onPlayingChange,
}: {
    images: SpriteImage[];
    layout: SpriteLayout | null;
    normalize: boolean;
    smoothing: boolean;
    gap: number;
    frame: number;
    zoom: number;
    hasAnimation: boolean;
    maxFrames: number;
    playing: boolean;
    onFrameChange: (frame: number) => void;
    onZoomChange: (zoom: number) => void;
    onPlayingChange: (playing: boolean) => void;
}) {
    const { t } = useTranslation();

    return (
        <PixelCard>
            <PixelCardHeader>
                <PixelCardTitle>{t('preview')}</PixelCardTitle>
            </PixelCardHeader>
            <PixelCardContent>
                {images.length > 0 && layout ? (
                    <>
                        <div
                            className={cn(
                                'mb-4 flex flex-wrap items-center justify-between',
                                'gap-3 text-sm',
                            )}
                        >
                            <span>
                                {t('dimensions', {
                                    width: layout.width,
                                    height: layout.height,
                                })}
                            </span>
                            <span>{t('imageCount', { count: images.length })}</span>
                        </div>
                        <div
                            className={cn(
                                'checkerboard flex min-h-64 min-w-0 max-w-full',
                                'items-center justify-center overflow-auto p-2 sm:p-6',
                            )}
                        >
                            <SpriteCanvas
                                images={images}
                                frame={frame}
                                normalize={normalize}
                                smoothing={smoothing}
                                gap={gap}
                                zoom={zoom}
                                label={t('previewLabel')}
                                errorLabel={t('canvasLimit')}
                            />
                        </div>
                        <div className='mt-4 flex flex-wrap items-center gap-3'>
                            <PixelButton
                                variant='outline'
                                onClick={() => onZoomChange(Math.max(0.25, zoom - 0.25))}
                                aria-label={t('zoomOut')}
                            >
                                −
                            </PixelButton>
                            <span className='text-sm' aria-label={t('zoom')}>
                                {Math.round(zoom * 100)}%
                            </span>
                            <PixelButton
                                variant='outline'
                                onClick={() => onZoomChange(Math.min(3, zoom + 0.25))}
                                aria-label={t('zoomIn')}
                            >
                                +
                            </PixelButton>
                            {hasAnimation && (
                                <>
                                    <PixelButton
                                        variant='outline'
                                        onClick={() => onPlayingChange(!playing)}
                                        aria-label={t(playing ? 'pause' : 'play')}
                                    >
                                        {playing ? <Pause /> : <Play />}
                                        {t(playing ? 'playing' : 'paused')}
                                    </PixelButton>
                                    <span className='text-sm'>
                                        {t('frames', { count: maxFrames })}
                                    </span>
                                    <PixelSlider
                                        className='min-w-40 flex-1'
                                        min={0}
                                        max={maxFrames - 1}
                                        step={1}
                                        value={[frame]}
                                        onValueChange={([value = frame]) =>
                                            onFrameChange(value)
                                        }
                                        aria-label={t('frames', { count: maxFrames })}
                                    />
                                </>
                            )}
                        </div>
                    </>
                ) : (
                    <p className='py-16 text-center text-sm text-muted-foreground'>
                        {t('empty')}
                    </p>
                )}
            </PixelCardContent>
        </PixelCard>
    );
}
