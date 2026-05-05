const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

const replaceRules = [
  { search: /text-teal-/g, replace: 'text-blue-' },
  { search: /bg-teal-/g, replace: 'bg-blue-' },
  { search: /border-teal-/g, replace: 'border-blue-' },
  { search: /from-teal-/g, replace: 'from-blue-' },
  { search: /to-teal-/g, replace: 'to-blue-' },
  { search: /ring-teal-/g, replace: 'ring-blue-' },
  
  // Custom hex codes used in index.css and Navbar
  { search: /#0D9488/g, replace: '#3B82F6' }, // Primary
  { search: /#29a195/g, replace: '#60A5FA' }, // Gradient stop
  { search: /#0A7A70/g, replace: '#2563EB' }, // Darker
  { search: /#6bd8cb/g, replace: '#93C5FD' }, // Lightest
];

function processDirectory(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDirectory(fullPath);
    } else {
      if (fullPath.endsWith('.jsx') || fullPath.endsWith('.js') || fullPath.endsWith('.css')) {
        let content = fs.readFileSync(fullPath, 'utf8');
        let modified = false;
        
        for (const rule of replaceRules) {
          if (rule.search.test(content)) {
            content = content.replace(rule.search, rule.replace);
            modified = true;
          }
        }
        
        if (modified) {
          fs.writeFileSync(fullPath, content);
          console.log(`Updated: ${fullPath}`);
        }
      }
    }
  }
}

processDirectory(srcDir);
console.log('Done!');
