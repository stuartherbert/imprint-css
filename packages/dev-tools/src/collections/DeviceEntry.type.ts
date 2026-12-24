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

/**
 * describes one device group, for the docs site's `Devices` collection
 *
 * each entry's ID is its name, which is also the prefix to use in Tailwind classes
 */
export interface DeviceEntry {
    name: string;

    /** e.g. `@media (min-width: 641px) and (hover: none)` */
    mediaQuery: string;

    /** the screen widths that the media query matches, in words */
    screenWidth: string;

    /** the devices that this group is for, in words */
    targetDevices: string;

    /** where the device comes in its CSS file: 1 for the first device, 2 for the next, and so on */
    order: number;

    /** the ID of the docs page that covers this device, if there is one */
    docsPage?: string;

    /** the variables that have a different value on this device */
    setsVars: DeviceVar[];
}

export interface DeviceVar {
    /** the variable's ID */
    var: string;

    /** as written in the stylesheet */
    value: string;

    /** with any `var()` references resolved */
    resolvedValue: string;
}
