import { ATLAS_DIR, CONTACT_SHEET_PATH, generateAll } from './textures/generate';

const manifest = generateAll();
const count = Object.keys(manifest.materials).length;
console.log(`Generated ${count} materials (${count * 3} PNGs) -> ${ATLAS_DIR}`);
console.log(`Contact sheet -> ${CONTACT_SHEET_PATH}`);
