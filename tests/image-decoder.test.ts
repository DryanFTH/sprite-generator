import { afterEach, describe, expect, it, vi } from 'vitest';

import { readImageFile } from '../src/lib/image-decoder';

const originalDecoder = globalThis.ImageDecoder;

afterEach(() => {
    vi.restoreAllMocks();

    if (originalDecoder) globalThis.ImageDecoder = originalDecoder;
    else Reflect.deleteProperty(globalThis, 'ImageDecoder');
});

describe('image decoder', () => {
    it('decodes all frames and closes decoder', async () => {
        const requested: number[] = [];
        const closedFrames: number[] = [];
        let decoderClosed = false;
        class FakeDecoder {
            state = 'complete';
            tracks = {
                ready: Promise.resolve(),
                selectedTrack: { frameCount: 3, animated: true },
            };
            completed = Promise.resolve();
            static isTypeSupported = vi.fn(async () => true);
            decode = vi.fn(async ({ frameIndex }: { frameIndex: number }) => {
                requested.push(frameIndex);
                return {
                    complete: true,
                    image: {
                        displayWidth: 2,
                        displayHeight: 2,
                        duration: 80_000,
                        close: () => closedFrames.push(frameIndex),
                    },
                };
            });
            close() {
                decoderClosed = true;
            }
        }
        globalThis.ImageDecoder = FakeDecoder as never;

        const image = await readImageFile({
            type: 'image/gif',
            name: 'walk.gif',
            stream: () => new ReadableStream(),
        } as File);

        expect(requested).toEqual([0, 1, 2]);
        expect(image.frames).toHaveLength(3);
        expect(image.frames.map(frame => frame.durationMs)).toEqual([80, 80, 80]);
        expect(decoderClosed).toBe(true);
        image.frames.forEach(frame => frame.image.close());
        expect(closedFrames).toEqual([0, 1, 2]);
    });

    it('rejects unsupported files before decoder construction', async () => {
        await expect(
            readImageFile({ type: '', name: 'bad', stream: vi.fn() } as File),
        ).rejects.toThrow('unsupported-format');
    });

    it('rejects invalid dimensions and closes invalid frame', async () => {
        let frameClosed = false;
        class FakeDecoder {
            state = 'complete';
            tracks = {
                ready: Promise.resolve(),
                selectedTrack: { frameCount: 1, animated: false },
            };
            completed = Promise.resolve();
            static isTypeSupported = async () => true;
            async decode() {
                return {
                    complete: true,
                    image: {
                        displayWidth: 20_000,
                        displayHeight: 1,
                        close: () => {
                            frameClosed = true;
                        },
                    },
                };
            }
            close() {}
        }
        globalThis.ImageDecoder = FakeDecoder as never;

        await expect(
            readImageFile({
                type: 'image/png',
                name: 'huge.png',
                stream: () => new ReadableStream(),
            } as File),
        ).rejects.toThrow('invalid-dimensions');
        expect(frameClosed).toBe(true);
    });

    it('closes already decoded frames when later frame fails', async () => {
        const closed: number[] = [];
        class FakeDecoder {
            state = 'complete';
            tracks = {
                ready: Promise.resolve(),
                selectedTrack: { frameCount: 2, animated: true },
            };
            completed = Promise.resolve();
            static isTypeSupported = async () => true;
            async decode({ frameIndex }: { frameIndex: number }) {
                if (frameIndex === 1) throw new Error('decode-failed');
                return {
                    complete: true,
                    image: {
                        displayWidth: 1,
                        displayHeight: 1,
                        close: () => closed.push(frameIndex),
                    },
                };
            }
            close() {}
        }
        globalThis.ImageDecoder = FakeDecoder as never;

        await expect(
            readImageFile({
                type: 'image/gif',
                name: 'bad.gif',
                stream: () => new ReadableStream(),
            } as File),
        ).rejects.toThrow('decode-failed');
        expect(closed).toEqual([0]);
    });
});
