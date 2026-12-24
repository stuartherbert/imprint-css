//
// Copyright (c) 2023-present Ganbaro Digital Ltd
// All rights reserved.
//
// Redistribution and use in source and binary forms, with or without
// modification, are permitted provided that the following conditions
// are met:
//
//   * Re-distributions of source code must retain the above copyright
//     notice, this list of conditions and the following disclaimer.
//
//   * Redistributions in binary form must reproduce the above copyright
//     notice, this list of conditions and the following disclaimer in
//     the documentation and/or other materials provided with the
//     distribution.
//
//   * Neither the names of the copyright holders nor the names of his
//     contributors may be used to endorse or promote products derived
//     from this software without specific prior written permission.
//
// THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
// "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
// LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS
// FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE
// COPYRIGHT OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT,
// INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING,
// BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
// LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
// CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT
// LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN
// ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
// POSSIBILITY OF SUCH DAMAGE.
//

import { resolveNumerical } from "@safelytyped/core-types";
import { getEntry } from "astro:content";

interface ColorPaletteBreakdownEntry {
    colorName: string;
    shortName: string;
}


export interface ColorPaletteBreakdown {
    defaultColor?: string;
    regularPalette: ColorPaletteBreakdownEntry[];
    alternatePalette: ColorPaletteBreakdownEntry[];
}

export async function breakdownColorPalette(colorPalette: string)
{
    const retval: ColorPaletteBreakdown = {
        regularPalette: [],
        alternatePalette: [],
    }

    const paletteData = await getEntry("colorPalettes", colorPalette);
    if (paletteData === undefined) {
        throw new Error("unknown color palette: " + colorPalette);
    }

    // shorthand
    const hasDefault = paletteData.data.some((ref) => ref.id === colorPalette);
    const paletteWithoutDefault = paletteData.data.filter((ref) => ref.id !== colorPalette);

    if (hasDefault) {
        retval.defaultColor = colorPalette;
    }

    // we need to split the palette up into two sets:
    //
    // the 'regular' palette
    // any alternative shades (including the special case of `-0`)
    paletteWithoutDefault.forEach((ref) => {
        const refSuffix = ref.id.slice(colorPalette.length + 1);
        const numSuffix = resolveNumerical(refSuffix);

        // this is what we're going to add
        const entry: ColorPaletteBreakdownEntry = {
            colorName: ref.id,
            shortName: refSuffix,
        }

        // now work out where to add it
        if (numSuffix === 0 || Number.isNaN(numSuffix)) {
            retval.alternatePalette.push(entry);
        }
        else {
            retval.regularPalette.push(entry);
        }
    })

    // all done
    return retval;
}
