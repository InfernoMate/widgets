const widgetContainer = document.getElementById('widgetContainer');

const settingsPageURL = '/.common/core/settings-core';

const currentURL = window.location.href;

let settingsJSON;
let baseURL = currentURL;

if (baseURL.endsWith("index.html"))
    baseURL = baseURL.replace("index.html", "");

settingsJSON = "?settingsJson=" + baseURL + "settings.json";

const lastSlashIndex = baseURL.lastIndexOf("/");
let widgetURL = "&widgetURL=" + baseURL.replace("/settings", "");

console.debug("Window Ref: " + window.location.href);
console.debug("Base URL: " + baseURL);
console.debug("Settings JSON: " + settingsJSON);
console.debug("Widget URL: " + widgetURL);

widgetContainer.src = settingsPageURL + settingsJSON + widgetURL;

// Je nach Flockenart nur die passende Größe anzeigen.
// settings-core kann "showIf" nur an Checkboxen knüpfen, deshalb wird das hier im iframe nachgezogen.
widgetContainer.addEventListener('load', () => {
    const iframeDoc = widgetContainer.contentDocument;

    function UpdateSizeVisibility() {
        const styleSelect = iframeDoc.getElementById('snowflakeStyle');
        const flakeSizeItem = iframeDoc.getElementById('item-snowflakeSize');
        const crystalSizeItem = iframeDoc.getElementById('item-crystalSize');

        if (!styleSelect || !flakeSizeItem || !crystalSizeItem)
            return;

        const useCrystals = styleSelect.value === 'crystals';
        flakeSizeItem.style.display = useCrystals ? 'none' : 'flex';
        crystalSizeItem.style.display = useCrystals ? 'flex' : 'none';
    }

    // Die Einstellungen werden erst nach dem Laden von settings.json aufgebaut und bei
    // "Standardeinstellungen laden" neu erzeugt, deshalb auf Änderungen im DOM reagieren
    new MutationObserver(UpdateSizeVisibility).observe(iframeDoc.body, { childList: true, subtree: true });
    iframeDoc.addEventListener('input', UpdateSizeVisibility);
    UpdateSizeVisibility();
});
