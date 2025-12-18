declare module '@ffmpeg-installer/ffmpeg' {
  export const path: string;
}

declare module '@ffprobe-installer/ffprobe' {
  export const path: string;
}

declare module 'fluent-ffmpeg' {
  interface FfprobeData {
    format?: {
      duration?: number;
    };
  }

  interface FfmpegCommand {
    outputOptions(options: string[]): FfmpegCommand;
    output(path: string): FfmpegCommand;
    format(format: string): FfmpegCommand;
    on(event: 'end', callback: () => void): FfmpegCommand;
    on(event: 'error', callback: (err: Error) => void): FfmpegCommand;
    run(): void;
  }

  interface FfmpegStatic {
    (input: string): FfmpegCommand;
    setFfmpegPath(path: string): void;
    setFfprobePath(path: string): void;
    ffprobe(path: string, callback: (err: Error | null, metadata: FfprobeData) => void): void;
  }

  const ffmpeg: FfmpegStatic;
  export = ffmpeg;
}

