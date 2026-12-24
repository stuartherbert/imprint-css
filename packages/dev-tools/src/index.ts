//
// Copyright (c) 2026-present Ganbaro Digital Ltd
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

export { checkStylesheet, type CheckOptions } from "./check/checkStylesheet.ts";
export type { Problem } from "./check/Problem.type.ts";
export { buildCssClassEntries, findUtilityNames } from "./collections/buildCssClassEntries.ts";
export { buildCssElementEntries } from "./collections/buildCssElementEntries.ts";
export { buildCssVarEntries } from "./collections/buildCssVarEntries.ts";
export { buildDeviceEntries } from "./collections/buildDeviceEntries.ts";
export { buildSizingUnitSets } from "./collections/buildSizingUnitSets.ts";
export { buildTypeSizeEntries } from "./collections/buildTypeSizeEntries.ts";
export type { CssClassEntry, CssClassMember } from "./collections/CssClassEntry.type.ts";
export type { CssElementEntry } from "./collections/CssElementEntry.type.ts";
export type { CssVarEntry } from "./collections/CssVarEntry.type.ts";
export type { DeviceEntry, DeviceVar } from "./collections/DeviceEntry.type.ts";
export type { StyleRule } from "./collections/StyleRule.type.ts";
export type { ThemeVar, TypeSizeEntry } from "./collections/TypeSizeEntry.type.ts";
export { collectClassDocs, type ClassDoc, type ClassKind, type ClassModifier } from "./docs/collectClassDocs.ts";
export { collectDocs, type DocEntry, type DocKind, type DocModel } from "./docs/collectDocs.ts";
export type { DocComment, DocTag } from "./docs/DocComment.type.ts";
export { calculateRpxValue, DEFAULT_RPX_OPTIONS, generateRpxCss, generateRpxSizes, type RpxOptions } from "./rpx/generateRpxCss.ts";
export { loadStylesheet, parseStylesheet } from "./stylesheet/loadStylesheet.ts";
export { resolveVarReferences } from "./vars/resolveVarReferences.ts";
export { VAR_TYPES, type VarType } from "./vars/VarType.type.ts";

