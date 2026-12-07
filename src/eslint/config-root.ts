import { parse, sep } from "node:path";
import { fileURLToPath } from "node:url";

export function getConfigRootDir(): string | undefined {
    const stackTraceLimit = Error.stackTraceLimit;
    const prepareStackTrace = Error.prepareStackTrace;
    let frames: NodeJS.CallSite[] | undefined;

    try {
        Error.stackTraceLimit = Infinity;
        Error.prepareStackTrace = (_, stack) => stack;
        const trace: { stack?: NodeJS.CallSite[] } = {};
        Error.captureStackTrace(trace, getConfigRootDir);
        frames = trace.stack;
    } finally {
        Error.prepareStackTrace = prepareStackTrace;
        Error.stackTraceLimit = stackTraceLimit;
    }

    // Match typescript-eslint's config lookup, including jiti's Windows paths.
    for (const frame of frames ?? []) {
        const filename = frame.getFileName();
        if (!filename) continue;

        const { base, dir } = parse(
            filename.startsWith("file://") ? fileURLToPath(filename) : filename,
        );
        if (/^eslint\.config\.(c|m)?(j|t)s$/.test(base)) {
            return process.platform === "win32"
                ? dir.replaceAll("/", sep)
                : dir;
        }
    }
}
