#!/usr/bin/env node

/**
 * PrismJS Import Generator
 * Reads node_modules/prismjs/components.json and generates correct import order
 * Resolves dependencies automatically to avoid dependency hell
 */

const fs = require('fs');
const path = require('path');

// Read the PrismJS components.json file
const componentsPath = path.join(__dirname, '../node_modules/prismjs/components.json');
const components = JSON.parse(fs.readFileSync(componentsPath, 'utf8'));

// Top 50 programming languages on GitHub (2024)
// Based on GitHub statistics and usage data
const DESIRED_LANGUAGES = [
  // Top 10
  'javascript',
  'python',
  'java',
  'typescript',
  'cpp',
  'csharp',
  'php',
  'ruby',
  'go',
  'swift',

  // 11-20
  'kotlin',
  'rust',
  'objectivec',
  'bash', // shell
  'scala',
  'r',
  'dart',
  'lua',
  'haskell',
  'perl',

  // 21-30
  'elixir',
  'clojure',
  'matlab',
  'fsharp',
  'vbnet',
  'groovy',
  'markup', // html
  'css',
  'sql',
  'nasm', // assembly

  // 31-40
  'vba',
  'ada',
  'prolog',
  'julia',
  'cobol',
  'fortran',
  'lisp',
  'scheme',
  'pascal',
  'tcl',

  // 41-50
  'abap',
  'actionscript',
  'apex',
  'awk',
  'batch',
  'cmake',
  'coffeescript',
  'crystal',
  'docker', // dockerfile
  'erlang',

  // Additional essential languages for development
  'json',
  'yaml',
  'xml',
  'markdown',
  'scss',
  'less',
  'stylus',
  'jsx',
  'tsx',
  'nginx'
];

class PrismDependencyResolver {
  constructor(components) {
    this.components = components.languages;
    this.resolved = new Set();
    this.resolving = new Set();
    this.importOrder = [];
  }

  /**
   * Resolve dependencies for a language recursively
   */
  resolveDependencies(languageId) {
    if (this.resolved.has(languageId)) {
      return; // Already resolved
    }

    if (this.resolving.has(languageId)) {
      throw new Error(`Circular dependency detected: ${languageId}`);
    }

    const language = this.components[languageId];
    if (!language) {
      console.warn(`⚠️  Language '${languageId}' not found in components.json`);
      return;
    }

    this.resolving.add(languageId);

    // Handle 'require' dependencies (mandatory)
    if (language.require) {
      const dependencies = Array.isArray(language.require) ? language.require : [language.require];
      for (const dep of dependencies) {
        this.resolveDependencies(dep);
      }
    }

    // Handle 'modify' dependencies (languages that modify this one)
    if (language.modify) {
      const modifiers = Array.isArray(language.modify) ? language.modify : [language.modify];
      for (const modifier of modifiers) {
        this.resolveDependencies(modifier);
      }
    }

    // Add to import order
    if (!this.resolved.has(languageId)) {
      this.importOrder.push(languageId);
      this.resolved.add(languageId);
    }

    this.resolving.delete(languageId);
  }

  /**
   * Generate TypeScript import statements
   */
  generateImports() {
    const imports = [];

    for (const languageId of this.importOrder) {
      const language = this.components[languageId];
      const title = language.title || languageId;

      // Build comment with dependencies info
      let comment = `// ${title}`;
      if (language.require) {
        const deps = Array.isArray(language.require) ? language.require : [language.require];
        comment += ` (requires: ${deps.join(', ')})`;
      }

      imports.push(comment);
      imports.push(`import 'prismjs/components/prism-${languageId}';`);
    }

    return imports.join('\n');
  }

  /**
   * Generate summary statistics
   */
  generateSummary() {
    const summary = [
      `// Generated PrismJS imports with dependency resolution`,
      `// Total languages: ${this.importOrder.length}`,
      `// Desired languages: ${DESIRED_LANGUAGES.length}`,
      `// Languages with dependencies: ${this.importOrder.filter(id => this.components[id].require).length}`,
      `// Generated on: ${new Date().toISOString()}`,
      ``,
    ];

    return summary.join('\n');
  }
}

// Main execution
try {
  const isVerbose = process.argv.includes('--verbose');

  if (isVerbose) {
    console.log('🔍 Reading PrismJS components.json...');
    console.log(`📁 Components file: ${componentsPath}`);
    console.log(`📊 Total available languages: ${Object.keys(components.languages).length}`);
    console.log(`🎯 Desired languages: ${DESIRED_LANGUAGES.length}`);
    console.log('');
  }

  const resolver = new PrismDependencyResolver(components);

    // Resolve all desired languages
  if (isVerbose) console.log('🔄 Resolving dependencies...');
  const missingLanguages = [];
  const resolvedLanguages = [];

  for (const languageId of DESIRED_LANGUAGES) {
    try {
      if (!components.languages[languageId]) {
        missingLanguages.push(languageId);
        if (isVerbose) console.warn(`⚠️  Language '${languageId}' not found in PrismJS components`);
        continue;
      }
      resolver.resolveDependencies(languageId);
      resolvedLanguages.push(languageId);
    } catch (error) {
      console.error(`❌ Error resolving ${languageId}:`, error.message);
      missingLanguages.push(languageId);
    }
  }

  console.log(`✅ Generated PrismJS imports: ${resolver.importOrder.length} languages`);
  if (isVerbose) console.log('');

  // Generate the imports
  const summary = resolver.generateSummary();
  const imports = resolver.generateImports();
  const output = summary + imports;

  // Write to file
  const outputPath = path.join(__dirname, '../src/ui/generated-prism-imports.ts');
  fs.writeFileSync(outputPath, output);

    if (isVerbose) {
    console.log(`📝 Generated imports written to: ${outputPath}`);
    console.log('');

    if (missingLanguages.length > 0) {
      console.log(`⚠️  Missing languages (${missingLanguages.length}):`, missingLanguages.join(', '));
      console.log('');
    }

    console.log(`✅ Successfully resolved languages (${resolvedLanguages.length}):`, resolvedLanguages.join(', '));
    console.log('');
    console.log('Import order:');
    resolver.importOrder.forEach((lang, index) => {
      const language = resolver.components[lang];
      const deps = language.require ? ` (← ${Array.isArray(language.require) ? language.require.join(', ') : language.require})` : '';
      console.log(`  ${index + 1}. ${lang}${deps}`);
    });
  }

} catch (error) {
  console.error('❌ Error generating PrismJS imports:', error);
  process.exit(1);
}
