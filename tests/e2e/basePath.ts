/** Base path the build under test is served from ('' for the root build, '/pixelverse' for the Pages build). */
export const BASE_PATH = (process.env.PW_BASE_PATH ?? '').replace(/\/+$/, '');

/** A root-relative app path prefixed with the base path under test. */
export const appHref = (path: string) => `${BASE_PATH}${path}`;
