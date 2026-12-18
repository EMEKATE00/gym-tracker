// Loaded on demand (dynamic import) the first time the scanner opens: Safari on
// iPhone has no native BarcodeDetector, so we use ZXing compiled to WebAssembly.
// The .wasm file is served from our own site, not from a CDN.
import { BarcodeDetector, prepareZXingModule } from 'barcode-detector/ponyfill';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) =>
      path.endsWith('.wasm') ? wasmUrl : prefix + path,
  },
});

export const createDetector = () =>
  new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
