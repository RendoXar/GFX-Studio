import test from 'node:test';
import assert from 'node:assert/strict';
import '../desktop/i18n.js';
const {translate,normalize,keys}=globalThis.GFX_I18N;
test('Locale normalization and both language catalogs',()=>{
 assert.equal(normalize('de-DE'),'de');assert.equal(normalize('en-US'),'en');assert.equal(normalize('fr-FR'),'en');
 assert.equal(translate('KONVERTIERUNG STARTEN','en'),'START CONVERSION');assert.equal(translate('KONVERTIERUNG STARTEN','de'),'KONVERTIERUNG STARTEN');
 assert.ok(keys.length>100);assert.equal(new Set(keys).size,keys.length);
 for(const key of keys)assert.equal(typeof translate(key,'en'),'string');
});
test('Application errors translate without changing file names or unknown native messages',()=>{
 assert.equal(translate('Dateiprüfung fehlgeschlagen: abc.png','en'),'File verification failed: abc.png');
 assert.equal(translate("Error invoking remote method 'gfx:preview': Error: Bild nicht mehr ausgewählt.",'en'),'Image is no longer selected.');
 assert.equal(translate('Unsupported input format','en'),'Unsupported input format');
 assert.equal(translate('Dateiprüfung fehlgeschlagen: abc.png','de'),'Dateiprüfung fehlgeschlagen: abc.png');
});
