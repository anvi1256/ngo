import fs from 'fs';
import path from 'path';

const dirsToScan = [
  path.join(process.cwd(), 'src/pages'),
  path.join(process.cwd(), 'src/components')
];

// Removed \b before/after bracketed classes because \b won't match after ']'
const regexReplacements = [
  // Typography overrides
  { from: /text-\[\#dae2fd\]/g, to: 'text-slate-900' },
  { from: /text-\[\#bcc9c6\]\/50/g, to: 'text-slate-500/50' },
  { from: /text-\[\#bcc9c6\]/g, to: 'text-slate-600' },
  { from: /text-\[\#6bd8cb\]/g, to: 'text-teal-600' },
  
  // Background overrides
  { from: /bg-\[\#0b1326\]/g, to: 'bg-slate-50' },
  { from: /bg-\[\#131b2e\]/g, to: 'bg-white' },
  { from: /bg-\[\#222a3d\]/g, to: 'bg-white' },
  { from: /bg-\[\#2d3449\]\/40/g, to: 'bg-white shadow-xl' },
  { from: /bg-\[\#2d3449\]/g, to: 'bg-slate-100' },
  { from: /bg-\[\#060e20\]/g, to: 'bg-blue-50' },
  { from: /bg-\[\#171f33\]/g, to: 'bg-white' },
  { from: /bg-\[\#3d4947\]\/30/g, to: 'bg-slate-200' },
  { from: /bg-\[\#29a195\]/g, to: 'bg-teal-500' },
  
  // Hover & specific borders
  { from: /hover:bg-\[\#222a3d\]/g, to: 'hover:bg-slate-100' },
  { from: /hover:bg-\[\#29a195\]\/20/g, to: 'hover:bg-teal-50' },
  { from: /outline-\[\#3d4947\]\/15/g, to: 'outline-slate-200' },
  { from: /border-\[\#6bd8cb\]\/10/g, to: 'border-teal-200' },
  { from: /hover:outline-\[\#6bd8cb\]\/40/g, to: 'hover:outline-teal-400' },
  
  // Selection
  { from: /selection:text-\[\#6bd8cb\]/g, to: 'selection:text-teal-900' },
  
  // Make gradients colorful
  { from: /from-\[\#6bd8cb\] via-\[\#6bd8cb\] to-\[\#7bd0ff\]/g, to: 'from-teal-500 via-blue-500 to-indigo-500' },
  { from: /from-\[\#6bd8cb\]\/10 to-\[\#7bd0ff\]\/10/g, to: 'from-teal-100 to-blue-100' },
  
  // Colors for icons/logo empty states
  { from: /text-\[\#003732\]/g, to: 'text-white' }
];

function processDirectory(dirPath) {
  const files = fs.readdirSync(dirPath);

  files.forEach(file => {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDirectory(fullPath);
    } else if (file.endsWith('.jsx')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      let original = content;

      regexReplacements.forEach(({ from, to }) => {
        content = content.replace(from, to);
      });

      if (content !== original) {
        fs.writeFileSync(fullPath, content);
        console.log(`Updated ${file}`);
      }
    }
  });
}

dirsToScan.forEach(dir => processDirectory(dir));
console.log('Conversion complete!');
