import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import { ExportSection } from '@/components/section/ExportSection';
import { PreviewSection } from '@/components/section/PreviewSection';
import { SourcesSection } from '@/components/section/SourcesSection';
import { WorkspaceFooter } from '@/components/section/WorkspaceFooter';
import { WorkspaceHeader } from '@/components/section/WorkspaceHeader';
import { exportGif } from '@/lib/gif-export';
import { type SpriteImage, readImageFile } from '@/lib/image-decoder';
import { type ExportFormat, downloadBlob, exportSprite } from '@/lib/sprite-export';
import { getAnimation, getSpriteLayout } from '@/lib/sprite-layout';
import { buildSpriteMetadata, createSpriteMetadataBlob } from '@/lib/sprite-metadata';
import { cn } from '@/lib/utils';

type Props = { dark: boolean; onToggleTheme: () => void };
type FileError = { id: string; name: string; reason: string };
const motionQuery =
    typeof window === 'undefined'
        ? null
        : window.matchMedia('(prefers-reduced-motion: reduce)');

function subscribeMotion(callback: () => void) {
    motionQuery?.addEventListener('change', callback);
    return () => motionQuery?.removeEventListener('change', callback);
}

function getReducedMotion() {
    return motionQuery?.matches ?? true;
}

function translatedFailure(t: TFunction, error: unknown) {
    const reason = error instanceof Error ? error.message : 'decode-failed';
    return t(`errors.${reason}`, { defaultValue: reason });
}

export function SpriteWorkspace({ dark, onToggleTheme }: Props) {
    const { t, i18n } = useTranslation();
    const [images, setImages] = useState<SpriteImage[]>([]);
    const [errors, setErrors] = useState<FileError[]>([]);
    const [normalize, setNormalize] = useState(false);
    const [smoothing, setSmoothing] = useState(false);
    const [gap, setGap] = useState(0);
    const [format, setFormat] = useState<ExportFormat | null>(null);
    const [background, setBackground] = useState('#ffffff');
    const [playing, setPlaying] = useState(false);
    const reducedMotion = useSyncExternalStore(
        subscribeMotion,
        getReducedMotion,
        () => true,
    );
    const [frame, setFrame] = useState(0);
    const [zoom, setZoom] = useState(1);
    const [reading, setReading] = useState('');
    const [readingProgress, setReadingProgress] = useState(0);
    const [exporting, setExporting] = useState(false);
    const [progress, setProgress] = useState(0);
    const [exportError, setExportError] = useState('');
    const [announcement, setAnnouncement] = useState('');
    const cancelled = useRef(new Set<string>());
    const imagesRef = useRef(images);
    const readingNames = useRef(new Set<string>());
    const canDecode =
        'ImageDecoder' in window &&
        (window.isSecureContext || location.hostname === 'localhost');
    const hasGif = images.some(image => image.mimeType === 'image/gif');
    const selectedFormat = format ?? (hasGif ? 'gif' : 'webp');
    const layout = useMemo(() => {
        try {
            return images.length ? getSpriteLayout(images, gap) : null;
        } catch {
            return null;
        }
    }, [images, gap]);
    const { animated: hasAnimation, frameCount: maxFrames } = getAnimation(images);

    useEffect(() => {
        document.documentElement.lang = i18n.resolvedLanguage?.split('-')[0] ?? 'en';
    }, [i18n.resolvedLanguage]);

    useEffect(() => {
        if (!playing || !hasAnimation || reducedMotion) return;

        let timer = 0;
        let timeout = 0;
        let current = 0;
        const tick = () => {
            current = (current + 1) % maxFrames;
            setFrame(current);
            timeout = window.setTimeout(tick, 100);
        };

        timer = window.setTimeout(tick, 100);

        return () => {
            window.clearTimeout(timer);
            window.clearTimeout(timeout);
        };
    }, [playing, hasAnimation, maxFrames, reducedMotion]);

    useEffect(
        () => () => {
            imagesRef.current.forEach(image =>
                image.frames.forEach(frame => frame.image.close()),
            );
        },
        [],
    );
    useEffect(() => {
        imagesRef.current = images;
    }, [images]);

    async function addFiles(files: FileList | File[]) {
        const batch = Array.from(files);

        if (!batch.length) return;
        if (!canDecode) return;

        setErrors([]);
        setReading(batch[0]?.name ?? '');
        setReadingProgress(0);

        for (const file of batch) {
            cancelled.current.delete(file.name);
            readingNames.current.add(file.name);
        }

        for (const [index, file] of batch.entries()) {
            const id = file.name;

            if (cancelled.current.has(id)) continue;

            setReading(readingNames.current.values().next().value ?? '');
            setReadingProgress(Math.round((index / batch.length) * 100));

            try {
                const image = await readImageFile(file);

                if (cancelled.current.has(id)) {
                    image.frames.forEach(frame => frame.image.close());
                    cancelled.current.delete(id);
                } else setImages(current => [...current, image]);
            } catch (error) {
                if (!cancelled.current.has(id)) {
                    setErrors(current => [
                        ...current,
                        {
                            id,
                            name: crypto.randomUUID(),
                            reason: translatedFailure(t, error),
                        },
                    ]);
                }
            } finally {
                cancelled.current.delete(id);
                readingNames.current.delete(id);
                setReading(readingNames.current.values().next().value ?? '');
            }
        }
    }

    function removeImage(index: number) {
        const removed = images[index];
        removed?.frames.forEach(frame => frame.image.close());
        setImages(current => current.filter((_, itemIndex) => itemIndex !== index));
    }

    function cancelReading(name: string) {
        cancelled.current.add(name);
        readingNames.current.delete(name);
        setReading(readingNames.current.values().next().value ?? '');
    }

    function clearImages() {
        images.forEach(image => image.frames.forEach(frame => frame.image.close()));
        imagesRef.current = [];
        setImages([]);
    }

    function moveImage(from: number, to: number) {
        const image = images[from];

        if (!image || to < 0 || to >= images.length) return;

        setImages(current => {
            const next = [...current];
            const [moved] = next.splice(from, 1);

            if (!moved) return current;

            next.splice(to, 0, moved);

            return next;
        });

        setAnnouncement(
            t('reorder', { name: image.name, position: to + 1, count: images.length }),
        );
    }

    async function handleExport() {
        if (!images.length || exporting) return;

        const requestedFormat = selectedFormat;

        setExporting(true);
        setProgress(0);
        setExportError('');

        try {
            const blob =
                requestedFormat === 'gif'
                    ? await exportGif(images, normalize, smoothing, setProgress, gap)
                    : await exportSprite(
                          images,
                          requestedFormat,
                          normalize,
                          smoothing,
                          background,
                          gap,
                          setProgress,
                      );
            const expected =
                requestedFormat === 'jpg' ? 'image/jpeg' : `image/${requestedFormat}`;

            if (blob.type !== expected) throw new Error('format-unsupported');

            downloadBlob(blob, `sprites.${requestedFormat}`);
        } catch (error) {
            setExportError(t('exportError', { reason: translatedFailure(t, error) }));
        } finally {
            setExporting(false);
        }
    }

    function handleMetadataDownload() {
        if (!images.length || !layout) return;

        const metadata = buildSpriteMetadata(images, layout, normalize);

        downloadBlob(createSpriteMetadataBlob(metadata), 'sprites.json');
    }

    return (
        <main
            className={cn(
                'sprite-workspace min-h-screen',
                'bg-background px-4 py-6 text-foreground',
                'sm:px-8',
            )}
        >
            <div className='mx-auto max-w-7xl'>
                <WorkspaceHeader dark={dark} onToggleTheme={onToggleTheme} />

                <div className='grid min-w-0 gap-6 lg:grid-cols-[1fr_1.618fr]'>
                    <section className='min-w-0 space-y-6'>
                        <SourcesSection
                            images={images}
                            errors={errors}
                            normalize={normalize}
                            smoothing={smoothing}
                            gap={gap}
                            canDecode={canDecode}
                            reading={reading}
                            readingProgress={readingProgress}
                            onAddFiles={addFiles}
                            onRemoveImage={removeImage}
                            onClearImages={clearImages}
                            onCancelReading={cancelReading}
                            onMoveImage={moveImage}
                            onRemoveError={id =>
                                setErrors(items => items.filter(item => item.id !== id))
                            }
                            onNormalizeChange={setNormalize}
                            onSmoothingChange={setSmoothing}
                            onGapChange={setGap}
                        />
                    </section>

                    <section className='min-w-0 space-y-6'>
                        <PreviewSection
                            images={images}
                            layout={layout}
                            normalize={normalize}
                            smoothing={smoothing}
                            gap={gap}
                            frame={frame}
                            zoom={zoom}
                            hasAnimation={hasAnimation}
                            maxFrames={maxFrames}
                            playing={playing}
                            onFrameChange={setFrame}
                            onZoomChange={setZoom}
                            onPlayingChange={setPlaying}
                        />

                        <ExportSection
                            images={images}
                            layout={layout}
                            format={selectedFormat}
                            hasGif={hasGif}
                            exporting={exporting}
                            progress={progress}
                            exportError={exportError}
                            background={background}
                            onFormatChange={setFormat}
                            onBackgroundChange={setBackground}
                            onExport={() => void handleExport()}
                            onMetadataDownload={handleMetadataDownload}
                        />
                    </section>
                </div>
                <p className='sr-only' aria-live='polite'>
                    {announcement}
                </p>
                <WorkspaceFooter />
            </div>
        </main>
    );
}
