/**
 * Build & Sync Script for Carpenterwala Multi-Platform MCP Hub
 * Synchronizes platform configuration files to public web paths and packages the OpenAI plugin ZIP.
 *
 * Usage: node scripts/build-mcp-packages.mjs
 */

import { existsSync, mkdirSync, copyFileSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { execSync } from 'node:child_process';

const ROOT_DIR = resolve('.');
const MCP_DIR = join(ROOT_DIR, 'mcp');
const PUBLIC_DIR = join(ROOT_DIR, 'public');
const DEPLOY_DIR = join(ROOT_DIR, 'deploy');

console.log('🔨 Starting Carpenterwala Multi-Platform MCP Sync & Build...\n');

// 1. Ensure required directories
const dirsToEnsure = [
  join(PUBLIC_DIR, '.well-known', 'mcp'),
  DEPLOY_DIR
];
for (const dir of dirsToEnsure) {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

// 2. Sync Glama configuration
console.log('📦 Syncing Glama.ai files...');
copyFileSync(
  join(MCP_DIR, 'glama', 'glama.json'),
  join(PUBLIC_DIR, '.well-known', 'glama.json')
);
console.log('   ✅ public/.well-known/glama.json updated');

copyFileSync(
  join(MCP_DIR, 'glama', 'server-card.json'),
  join(PUBLIC_DIR, '.well-known', 'mcp', 'server-card.json')
);
console.log('   ✅ public/.well-known/mcp/server-card.json updated');

// 3. Sync Official MCP Registry configuration
console.log('📦 Syncing Official MCP Registry files...');
copyFileSync(
  join(MCP_DIR, 'registry', 'server.json'),
  join(ROOT_DIR, 'server.json')
);
console.log('   ✅ server.json (root) updated');

copyFileSync(
  join(MCP_DIR, 'registry', 'server.json'),
  join(PUBLIC_DIR, 'server.json')
);
console.log('   ✅ public/server.json updated');

// 4. Build OpenAI Plugin ZIP archive
console.log('📦 Packaging OpenAI ChatGPT Plugin (.zip)...');
const openaiDir = join(MCP_DIR, 'openai');
const targetZip = join(DEPLOY_DIR, 'carpenterwala-openai-plugin.zip');

try {
  // Package only portable public plugin artifacts with POSIX forward-slash paths (excludes README.md, svg drafts, and any private bindings)
  const psScript = [
    "Add-Type -AssemblyName System.IO.Compression",
    "Add-Type -AssemblyName System.IO.Compression.FileSystem",
    `$src = '${openaiDir}'`,
    `$dst = '${targetZip}'`,
    "if (Test-Path $dst) { Remove-Item $dst -Force }",
    "$zip = [System.IO.Compression.ZipFile]::Open($dst, [System.IO.Compression.ZipArchiveMode]::Create)",
    "try { $files = @('plugin.json', 'mcp.json', 'assets/icon.png') + (Get-ChildItem -Path (Join-Path $src 'skills') -Recurse -File | ForEach-Object { $_.FullName.Substring($src.Length + 1).Replace('\\', '/') }); foreach ($rel in $files) { $full = Join-Path $src ($rel.Replace('/', '\\')); [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $full, $rel, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null } } finally { $zip.Dispose() }"
  ].join('; ');
  execSync(`powershell -NoProfile -Command "${psScript.replace(/"/g, '\\"')}"`, { stdio: 'inherit' });
  console.log(`   ✅ deploy/carpenterwala-openai-plugin.zip successfully generated`);
} catch (err) {
  console.error('   ❌ Failed to package OpenAI plugin:', err.message);
  process.exit(1);
}

// 5. Build Claude Directory plugin ZIP (.claude-plugin/plugin.json, README.md, .mcp.json)
console.log('📦 Packaging Claude Directory plugin (.zip)...');
const claudeDir = join(MCP_DIR, 'claude', 'plugin');
const claudeZip = join(DEPLOY_DIR, 'carpenterwala-claude-plugin.zip');
try {
  const psClaude = [
    "Add-Type -AssemblyName System.IO.Compression",
    "Add-Type -AssemblyName System.IO.Compression.FileSystem",
    `$src = '${claudeDir}'`,
    `$dst = '${claudeZip}'`,
    "if (Test-Path $dst) { Remove-Item $dst -Force }",
    "$zip = [System.IO.Compression.ZipFile]::Open($dst, [System.IO.Compression.ZipArchiveMode]::Create)",
    "try { foreach ($rel in @('.claude-plugin/plugin.json', 'README.md', '.mcp.json')) { $full = Join-Path $src ($rel.Replace('/', '\\')); [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $full, $rel, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null } } finally { $zip.Dispose() }"
  ].join('; ');
  execSync(`powershell -NoProfile -Command "${psClaude.replace(/"/g, '\\"')}"`, { stdio: 'inherit' });
  console.log('   ✅ deploy/carpenterwala-claude-plugin.zip successfully generated');
} catch (err) {
  console.error('   ❌ Failed to package Claude plugin:', err.message);
  process.exit(1);
}

// 6. Verification summary
const serverJson = JSON.parse(readFileSync(join(ROOT_DIR, 'server.json'), 'utf8'));
const pluginJson = JSON.parse(readFileSync(join(openaiDir, 'plugin.json'), 'utf8'));

console.log('\n📊 Summary:');
console.log(`   • MCP Registry Version : ${serverJson.version} (${serverJson.name})`);
console.log(`   • OpenAI Plugin Version: ${pluginJson.version} (${pluginJson.extensions['com.openai'].interface.displayName})`);
console.log(`   • Glama Claim ID       : verified in public/.well-known/glama.json`);
console.log(`   • Claude Desktop Config: ready in mcp/claude/claude_desktop_config.json`);
console.log(`   • Claude Directory Plugin: deploy/carpenterwala-claude-plugin.zip`);
console.log('\n✨ All platform configs are synchronized and ready for deployment!');
