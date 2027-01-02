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

const TOOLTIP_DURATION_MS = 2000;

/**
 * shows a message above the element that the user clicked on, for 2 seconds
 */
export function showCopyTooltip(target: HTMLElement, message: string): void {
    // shorthand
    const tooltip = target.querySelector<HTMLElement>(".copied-tooltip") ?? addTooltip(target);

    // only show one tooltip at a time
    document.querySelectorAll<HTMLElement>(".copied-tooltip").forEach(hideTooltip);

    // show the message
    tooltip.textContent = message;
    tooltip.style.visibility = "visible";
    tooltip.style.opacity = "1";

    // hide it again later
    setTimeout(() => hideTooltip(tooltip), TOOLTIP_DURATION_MS);

    // all done
}

function addTooltip(target: HTMLElement): HTMLElement {
    const tooltip = document.createElement("span");
    tooltip.className = "copied-tooltip";
    target.appendChild(tooltip);

    // all done
    return tooltip;
}

function hideTooltip(tooltip: HTMLElement): void {
    tooltip.style.visibility = "hidden";
    tooltip.style.opacity = "0";
}
