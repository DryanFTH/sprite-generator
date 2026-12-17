import { AlertTriangle, Check, Download } from 'lucide-react';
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
import { PixelProgress } from '@/components/ui/progress';
import type { SpriteImage } from '@/lib/image-decoder';
import type { ExportFormat } from '@/lib/sprite-export';
import type { SpriteLayout } from '@/lib/sprite-layout';
import { cn } from '@/lib/utils';

export function ExportSection({
    images,
    layout,
    format,
    hasGif,
    exporting,
    progress,
    exportError,
    background,
    onFormatChange,
    onBackgroundChange,
    onExport,
    onMetadataDownload,
}: {
    images: SpriteImage[];
    layout: SpriteLayout | null;
    format: ExportFormat;
    hasGif: boolean;
    exporting: boolean;
    progress: number;
    exportError: string;
    background: string;
    onFormatChange: (format: ExportFormat) => void;
    onBackgroundChange: (color: string) => void;
    onExport: () => void;
    onMetadataDownload: () => void;
}) {
    const { t } = useTranslation();

    return (
        <PixelCard>
            <PixelCardHeader>
                <PixelCardTitle>{t('export')}</PixelCardTitle>
            </PixelCardHeader>
            <PixelCardContent className='space-y-4'>
                {hasGif && (
                    <button
                        type='button'
                        aria-pressed={format === 'gif'}
                        className={cn(
                            'flex w-full items-center justify-between',
                            'border border-primary bg-primary/10 p-3 text-left',
                        )}
                        onClick={() => onFormatChange('gif')}
                        aria-label={`GIF ${t('recommended')}`}
                    >
                        <span className='flex items-center gap-2'>
                            GIF <PixelBadge>{t('recommended')}</PixelBadge>
                        </span>
                        {format === 'gif' && <Check className='size-4' />}
                    </button>
                )}
                <div className='grid grid-cols-3 gap-3'>
                    {(['webp', 'png', 'jpg'] as const).map(option => (
                        <PixelButton
                            key={option}
                            variant={format === option ? 'default' : 'outline'}
                            onClick={() => onFormatChange(option)}
                        >
                            {option.toUpperCase()}
                            {!hasGif && option === 'webp' && (
                                <span className='sr-only'>{t('recommended')}</span>
                            )}
                        </PixelButton>
                    ))}
                </div>
                {!hasGif && (
                    <p className='text-xs text-muted-foreground'>
                        WebP — {t('recommended')} · PNG — {t('recommendedAlternative')}
                    </p>
                )}
                {format === 'jpg' && (
                    <label className='flex flex-wrap items-center gap-3 text-sm'>
                        {t('background')}
                        <input
                            type='color'
                            value={background}
                            onChange={event => onBackgroundChange(event.target.value)}
                        />
                        <span>{background}</span>
                    </label>
                )}
                {exporting && (
                    <div aria-live='polite'>
                        <p className='mb-2 text-sm'>
                            {t('exporting', { format: format.toUpperCase() })}
                        </p>
                        <PixelProgress value={progress} />
                    </div>
                )}
                {exportError && (
                    <PixelAlert variant='destructive'>
                        <AlertTriangle />
                        {exportError}
                    </PixelAlert>
                )}
                <PixelButton
                    className='w-full'
                    disabled={!images.length || exporting || !layout}
                    onClick={onExport}
                >
                    <Download />
                    {t('download', { format: format.toUpperCase() })}
                </PixelButton>
                <p className='text-xs text-muted-foreground'>{t('jsonInfo')}</p>
                <PixelButton
                    variant='outline'
                    className='w-full'
                    disabled={!images.length || !layout}
                    onClick={onMetadataDownload}
                >
                    {t('downloadJson')}
                </PixelButton>
            </PixelCardContent>
        </PixelCard>
    );
}
