#! /usr/bin/env node

import { DEFINITION_STORE } from "@imprintcss/css-definitions";
import * as fs from 'node:fs';

// ================================================================
//
// HELPER FUNCTIONS
//
// ----------------------------------------------------------------

function writeToDocs(
    collection,
    name,
    content
)
{
    fs.writeFileSync(
        "src/content/" + collection + "/" + name + ".json",
        JSON.stringify(content, null, 4)
    );
}

function writeDevice(
    name,
    definition,
)
{
    writeToDocs('devices', name, definitionStore.devices[name]);
}

function writeDevices(
)
{
    Object.getOwnPropertyNames(DEFINITION_STORE.devices).forEach(
        function(deviceName) {
            writeDevice(deviceName);
        }
    )
}

function writeVars(
    collection,
    vars
)
{
    Object.getOwnPropertyNames(vars).forEach(
        function(key) {
            writeToDocs(collection, key.substring(2), vars[key]);
        }
    )
}

function writeStyles(
    collection,
    name,
    styles
)
{
    writeToDocs(collection, name, styles);
}

function writeStaticUtility(
    staticUtilities,
    name,
)
{
    writeVars("CssVars", staticUtilities[name].vars);
    writeStyles("CssStyles", name, staticUtilities[name].styles);
}

function writeSizingUnitSets()
{
    writeToDocs('sizingUnitSets', 'rootPixels', definitionStore.sizing.rootpixels);
    writeToDocs('sizingUnitSets', 'spacingunits', definitionStore.sizing.spacing);
    writeToDocs('sizingUnitSets', 'fontSizes', definitionStore.sizing.fontsizes);
    writeToDocs('sizingUnitSets', 'lineHeights', definitionStore.sizing.lineheights);
}

function writeSpacing(
    spacingUnits,
)
{
    Object.getOwnPropertyNames(spacingUnits).forEach(
        function(spacingUnit) {
            writeToDocs(
                'spacing',
                spacingUnit,
                {
                    name: spacingUnit,
                    value: spacingUnits[spacingUnit],
                }
            );
        }
    )
}

// ================================================================
//
// MAIN CODE
//
// ----------------------------------------------------------------


writeDevices();
// writeStaticUtility(definitionStore.staticUtilities.byName, "default-font-size");
// writeStaticUtility(definitionStore.staticUtilities.byName, "font-families");
// writeStaticUtility(definitionStore.staticUtilities.byName, "imprint");
// writeSizingUnitSets();
// writeSpacing(definitionStore.sizing.rootPixels);
// writeSpacing(definitionStore.sizing.spacing);