import { z } from "astro/zod";

/** maps each root pixel size to its value; these files are generated from the CSS, by `npm run update-css` */
export const sizingUnitSetSchema = z.record(
    z.string().regex(/^\d+rpx$/),
    z.string().regex(/^\d+(\.\d+)?(px|rem)$/),
);
