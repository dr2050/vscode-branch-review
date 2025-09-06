#!/usr/bin/env bun

const production = process.argv.includes('--production');
const watch = process.argv.includes('--watch');

console.log(`Building extension (${production ? 'production' : 'development'}${watch ? ' with watch' : ''})...`);

// Build main extension
const extensionResult = await Bun.build({
  entrypoints: ['./src/extension.ts'],
  outdir: './out',
  target: 'node',
  format: 'cjs',
  minify: production,
  sourcemap: production ? 'none' : 'external',
  external: ['vscode'], // VSCode API is provided by the runtime
  splitting: false, // VSCode extensions need single file
});

// Build standalone MCP server
const mcpResult = await Bun.build({
  entrypoints: ['./src/mcp/standalone-server.ts'],
  outdir: './out/mcp',
  target: 'node',
  format: 'cjs',
  minify: production,
  sourcemap: production ? 'none' : 'external',
  external: [
    // Only exclude Node.js built-in modules and VSCode API
    'vscode', // Exclude vscode API from MCP server
    'fs',
    'path',
    'child_process',
    'os',
    'util',
    'crypto',
    'events',
    'stream',
    'buffer',
    'url',
    'querystring',
    'http',
    'https',
    'net',
    'tls',
    'zlib',
  ],
  splitting: false,
});

const result = {
  success: extensionResult.success && mcpResult.success,
  outputs: [...extensionResult.outputs, ...mcpResult.outputs],
  logs: [...extensionResult.logs, ...mcpResult.logs],
};

if (!result.success) {
  console.error('Build failed:');
  for (const message of result.logs) {
    console.error(message);
  }
  process.exit(1);
}

console.log('✅ Extension bundled successfully!');
console.log(`📦 Output: ${result.outputs.length} file(s) in ./out/`);

// Show bundle size
for (const output of result.outputs) {
  const size = (await output.arrayBuffer()).byteLength;
  const sizeKB = (size / 1024).toFixed(1);
  console.log(`   ${output.path} (${sizeKB} KB)`);
}

if (watch) {
  console.log('👀 Watching for changes... (Press Ctrl+C to stop)');
  // Simple file watcher for development
  const fs = require('fs');

  function watchDirectory(dir) {
    fs.watch(dir, { recursive: true }, async (eventType, filename) => {
      if (filename && filename.endsWith('.ts')) {
        console.log(`🔄 File changed: ${filename}, rebuilding...`);
        try {
          // Rebuild both extension and MCP server
          const newExtensionResult = await Bun.build({
            entrypoints: ['./src/extension.ts'],
            outdir: './out',
            target: 'node',
            format: 'cjs',
            minify: false, // Faster rebuilds in watch mode
            sourcemap: 'external',
            external: ['vscode'],
            splitting: false,
          });

          const newMcpResult = await Bun.build({
            entrypoints: ['./src/mcp/standalone-server.ts'],
            outdir: './out/mcp',
            target: 'node',
            format: 'cjs',
            minify: false,
            sourcemap: 'external',
            external: ['@modelcontextprotocol/sdk', 'vscode'],
            splitting: false,
          });

          if (newExtensionResult.success && newMcpResult.success) {
            console.log('✅ Rebuild complete!');
          } else {
            console.error('❌ Rebuild failed');
          }
        } catch (error) {
          console.error('❌ Rebuild error:', error.message);
        }
      }
    });
  }

  watchDirectory('./src');
}
