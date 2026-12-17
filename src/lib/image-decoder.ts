export type SpriteFrame = {
    image: VideoFrame;
    durationMs: number;
};

export type SpriteImage = {
    id: string;
    name: string;
    mimeType: string;

    width: number;
    height: number;
    frames: SpriteFrame[];
};

type DecoderTrack = {
    ready: Promise<unknown>;
    selectedTrack: { frameCount: number; animated: boolean } | null;
};

type DecodedFrame = {
    complete: boolean;
    image: VideoFrame;
};

type ImageDecoderInstance = {
    completed: Promise<void>;
    tracks: DecoderTrack;
    state: string;
    decode(options: {
        frameIndex: number;
        completeFramesOnly?: boolean;
    }): Promise<DecodedFrame>;
    close(): void;
};

type ImageDecoderConstructor = {
    new (options: {
        data: ReadableStream<Uint8Array>;
        type: string;
        preferAnimation: boolean;
    }): ImageDecoderInstance;
    isTypeSupported(type: string): Promise<boolean>;
};

const MAX_DIMENSION = 16384;
const MAX_PIXELS = 67_108_864;

function getDecoder(): ImageDecoderConstructor {
    const constructor = globalThis.ImageDecoder as unknown as
        ImageDecoderConstructor | undefined;

    if (!constructor) throw new Error('decoder-unavailable');

    return constructor;
}

export async function readImageFile(file: File): Promise<SpriteImage> {
    const decoderType = file.type;

    if (!decoderType) throw new Error('unsupported-format');

    const Decoder = getDecoder();
    let supported = false;

    try {
        supported = await Decoder.isTypeSupported(decoderType);
    } catch {
        throw new Error('unsupported-format');
    }

    if (!supported) {
        throw new Error('unsupported-format');
    }

    let decoder: ImageDecoderInstance;

    try {
        decoder = new Decoder({
            data: file.stream(),
            type: decoderType,
            preferAnimation: true,
        });
    } catch {
        throw new Error('decode-failed');
    }

    const frames: SpriteFrame[] = [];

    try {
        await Promise.all([decoder.tracks.ready, decoder.completed]);

        if (decoder.state === 'closed') throw new Error('decode-failed');

        const track = decoder.tracks.selectedTrack;

        if (!track) throw new Error('empty-image');

        const frameCount = track.frameCount;

        if (!Number.isSafeInteger(frameCount) || frameCount < 1) {
            throw new Error('empty-image');
        }

        if (frameCount > MAX_PIXELS / 4) throw new Error('invalid-dimensions');

        for (let frameIndex = 0; frameIndex < frameCount; frameIndex += 1) {
            const decoded = await decoder.decode({
                frameIndex,
                completeFramesOnly: true,
            });
            const { image } = decoded;

            if (!decoded.complete) {
                image.close();
                throw new Error('decode-failed');
            }

            if (
                !Number.isFinite(image.displayWidth) ||
                !Number.isFinite(image.displayHeight) ||
                image.displayWidth < 1 ||
                image.displayHeight < 1 ||
                image.displayWidth > MAX_DIMENSION ||
                image.displayHeight > MAX_DIMENSION ||
                image.displayWidth * image.displayHeight > MAX_PIXELS
            ) {
                image.close();
                throw new Error('invalid-dimensions');
            }

            frames.push({
                image,
                durationMs:
                    image.duration && Number.isFinite(image.duration)
                        ? image.duration / 1000
                        : 100,
            });
        }

        const first = frames[0];

        if (!first) throw new Error('empty-image');

        return {
            id: crypto.randomUUID(),
            name: file.name,
            mimeType: file.type,
            width: first.image.displayWidth,
            height: first.image.displayHeight,
            frames,
        };
    } catch (error) {
        frames.forEach(({ image }) => image.close());

        throw error;
    } finally {
        decoder.close();
    }
}
