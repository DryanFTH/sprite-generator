import { useEffect, useRef, useState } from 'react';

import {
    AlertTriangle,
    ArrowDown,
    ArrowUp,
    GripVertical,
    ImagePlus,
    Trash2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { PixelAlert } from '@/components/ui/alert';
import { PixelBadge } from '@/components/ui/badge';
import { PixelButton } from '@/components/ui/button';
import {
    PixelCard,
    PixelCardContent,
    PixelCardHeader,
    PixelCardTitle,
} from '@/components/ui/card';
import { PixelCheckbox } from '@/components/ui/checkbox';
import { PixelProgress } from '@/components/ui/progress';
import { PixelSlider } from '@/components/ui/slider';
import type { SpriteImage } from '@/lib/image-decoder';
import { cn } from '@/lib/utils';

type FileError = { id: string; name: string; reason: string };

function Thumbnail({ image }: { image: SpriteImage }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const frame = image.frames[0]?.image;

    useEffect(() => {
        const canvas = canvasRef.current;

        if (!canvas || !frame) return;

        canvas.width = frame.displayWidth;
        canvas.height = frame.displayHeight;
        canvas.getContext('2d')?.drawImage(frame, 0, 0, canvas.width, canvas.height);
    }, [frame]);

    if (!frame) return null;

    return (
        <canvas
            ref={canvasRef}
            className='h-12 w-12 shrink-0 object-contain'
            aria-hidden='true'
        />
    );
}

export function SourcesSection({
    images,
    errors,
    normalize,
    smoothing,
    gap,
    canDecode,
    reading,
    readingProgress,
    onAddFiles,
    onRemoveImage,
    onClearImages,
    onCancelReading,
    onMoveImage,
    onRemoveError,
    onNormalizeChange,
    onSmoothingChange,
    onGapChange,
}: {
    images: SpriteImage[];
    errors: FileError[];
    normalize: boolean;
    smoothing: boolean;
    gap: number;
    canDecode: boolean;
    reading: string;
    readingProgress: number;
    onAddFiles: (files: FileList | File[]) => void;
    onRemoveImage: (index: number) => void;
    onClearImages: () => void;
    onCancelReading: (name: string) => void;
    onMoveImage: (from: number, to: number) => void;
    onRemoveError: (id: string) => void;
    onNormalizeChange: (value: boolean) => void;
    onSmoothingChange: (value: boolean) => void;
    onGapChange: (value: number) => void;
}) {
    const { t } = useTranslation();
    const pickerRef = useRef<HTMLInputElement>(null);
    const [dragIndex, setDragIndex] = useState<number | null>(null);

    function handleDrop(event: React.DragEvent) {
        event.preventDefault();

        if (event.dataTransfer.files.length) onAddFiles(event.dataTransfer.files);
    }

    return (
        <PixelCard>
            <PixelCardHeader>
                <PixelCardTitle>{t('sources')}</PixelCardTitle>
            </PixelCardHeader>
            <PixelCardContent className='space-y-4'>
                <div
                    className={cn(
                        'rounded-md border-2 border-dashed border-border',
                        'bg-muted/40 p-6 text-center',
                    )}
                    onDragOver={event => event.preventDefault()}
                    onDrop={handleDrop}
                >
                    <ImagePlus className='mx-auto mb-3 size-8' aria-hidden='true' />
                    <p className='mb-2 text-sm'>{t('uploadHint')}</p>
                    <p className='mb-4 text-xs text-muted-foreground'>{t('supported')}</p>
                    <PixelButton
                        onClick={() => pickerRef.current?.click()}
                        disabled={!canDecode}
                    >
                        {t('upload')}
                    </PixelButton>
                    <input
                        ref={pickerRef}
                        className='sr-only'
                        type='file'
                        accept='image/png,image/jpeg,image/webp,image/gif'
                        multiple
                        onChange={event => {
                            if (event.target.files) onAddFiles(event.target.files);
                            event.target.value = '';
                        }}
                    />
                </div>
                {!canDecode && (
                    <PixelAlert variant='warning'>
                        <AlertTriangle />
                        {t('unsupported')}
                    </PixelAlert>
                )}
                {reading && (
                    <div aria-live='polite'>
                        <p className='mb-2 text-sm'>{t('reading', { name: reading })}</p>
                        <PixelProgress value={readingProgress} />
                        <PixelButton
                            variant='outline'
                            size='sm'
                            onClick={() => onCancelReading(reading)}
                        >
                            {t('cancel')}
                        </PixelButton>
                    </div>
                )}
                {errors.map(error => (
                    <PixelAlert key={error.id} variant='destructive'>
                        <AlertTriangle />
                        <span>
                            {t('fileError', { name: error.name, reason: error.reason })}
                        </span>
                        <PixelButton
                            variant='ghost'
                            size='icon'
                            className='ml-auto'
                            onClick={() => onRemoveError(error.id)}
                            aria-label={t('remove', { name: error.name })}
                        >
                            <Trash2 />
                        </PixelButton>
                    </PixelAlert>
                ))}
                <ul
                    className={cn(
                        'max-h-96 min-w-0 space-y-2',
                        'overflow-x-hidden overflow-y-auto',
                    )}
                    aria-label={t('sources')}
                >
                    {images.length > 0 && (
                        <li className='flex justify-end'>
                            <PixelButton
                                variant='outline'
                                size='sm'
                                onClick={onClearImages}
                            >
                                {t('clear')}
                            </PixelButton>
                        </li>
                    )}
                    {images.map((image, index) => (
                        <li
                            key={image.id}
                            draggable
                            onDragStart={() => setDragIndex(index)}
                            onDragOver={event => event.preventDefault()}
                            onDrop={event => {
                                event.preventDefault();

                                if (dragIndex !== null) onMoveImage(dragIndex, index);

                                setDragIndex(null);
                            }}
                            onDragEnd={() => setDragIndex(null)}
                            className={cn(
                                'flex min-w-0 flex-wrap items-center gap-2',
                                'overflow-hidden border border-border bg-card p-2',
                                '*:max-w-full',
                                dragIndex === index && 'outline-2 outline-ring',
                            )}
                        >
                            <GripVertical
                                className='hidden size-4 shrink-0 cursor-grab md:block'
                                aria-hidden='true'
                            />
                            <Thumbnail image={image} />
                            <div className='min-w-0 flex-1'>
                                <p
                                    className='truncate text-sm font-medium'
                                    title={image.name}
                                >
                                    {image.name}
                                </p>
                                <p className='text-xs text-muted-foreground'>
                                    {image.width}×{image.height} ·{' '}
                                    {t('frames', { count: image.frames.length })}
                                </p>
                            </div>
                            {image.mimeType === 'image/gif' && (
                                <PixelBadge variant='secondary'>{t('gif')}</PixelBadge>
                            )}
                            <PixelButton
                                variant='ghost'
                                size='icon'
                                disabled={index === 0}
                                onClick={() => onMoveImage(index, index - 1)}
                                aria-label={t('up', { name: image.name })}
                            >
                                <ArrowUp />
                            </PixelButton>
                            <PixelButton
                                variant='ghost'
                                size='icon'
                                disabled={index === images.length - 1}
                                onClick={() => onMoveImage(index, index + 1)}
                                aria-label={t('down', { name: image.name })}
                            >
                                <ArrowDown />
                            </PixelButton>
                            <PixelButton
                                variant='ghost'
                                size='icon'
                                onClick={() => onRemoveImage(index)}
                                aria-label={t('remove', { name: image.name })}
                            >
                                <Trash2 />
                            </PixelButton>
                        </li>
                    ))}
                </ul>
                <div className='border-t border-border pt-4'>
                    <h2 className='mb-3 text-sm font-semibold'>{t('settings')}</h2>
                    <label className='flex items-center gap-3 text-sm'>
                        <PixelCheckbox
                            checked={normalize}
                            onCheckedChange={checked =>
                                onNormalizeChange(checked === true)
                            }
                        />
                        {t('normalize')}
                    </label>
                    <label className='mt-3 flex items-center gap-3 pl-6 text-sm'>
                        <PixelCheckbox
                            checked={smoothing}
                            disabled={!normalize}
                            onCheckedChange={checked =>
                                onSmoothingChange(checked === true)
                            }
                        />
                        <span>
                            {t('smoothing')}
                            <span className='block text-xs text-muted-foreground'>
                                {t('smoothingHint')}
                            </span>
                        </span>
                    </label>
                    <label className='mt-4 block space-y-2 text-sm'>
                        <span className='flex justify-between gap-3'>
                            <span>{t('gap')}</span>
                            <span>{t('gapValue', { value: gap })}</span>
                        </span>
                        <PixelSlider
                            min={0}
                            max={32}
                            step={1}
                            value={[gap]}
                            onValueChange={([value = gap]) => onGapChange(value)}
                            aria-label={t('gap')}
                        />
                        <span className='block text-xs text-muted-foreground'>
                            {t('gapHint')}
                        </span>
                    </label>
                </div>
            </PixelCardContent>
        </PixelCard>
    );
}
