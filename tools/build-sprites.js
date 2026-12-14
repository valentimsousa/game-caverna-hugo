// Regenera js/sprites.js a partir de assets/sprites.svg
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const svg = fs.readFileSync(path.join(root, 'assets/sprites.svg'), 'utf8');
fs.writeFileSync(path.join(root, 'js/sprites.js'),
  '/* Gerado a partir de assets/sprites.svg (node tools/build-sprites.js) */\nwindow.UGO_SPRITES = ' + JSON.stringify(svg) + ';\n');
console.log('js/sprites.js atualizado');

// ícone do separador (fogueira)
const defs = svg.slice(svg.indexOf('<defs>') + 6, svg.lastIndexOf('</defs>'));
fs.writeFileSync(path.join(root, 'assets/icon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 112 112"><defs>${defs}</defs><rect x="-6" y="-6" width="112" height="112" rx="24" fill="#2b211c"/><use href="#fogueira" width="100" height="100"/></svg>`);
console.log('assets/icon.svg atualizado');
