import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const suiteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const PRODUCT_WORKSPACES = Object.freeze({
  'Brightdesk-Database': 'database',
  'Brightdesk-Decks': 'decks',
  'Brightdesk-Forms': 'forms',
  'Brightdesk-Lists': 'lists',
  'Brightdesk-Notes': 'notes',
  'Brightdesk-Pages': 'pages',
  'Brightdesk-Planner': 'planner',
  'Brightdesk-Sheets': 'sheets',
  'Brightdesk-To-Do': 'todo',
  'Brightdesk-Workspace': 'workspace'
});

function createProductViteConfig(productFolder) {
  const workspace = PRODUCT_WORKSPACES[productFolder];
  if (!workspace) {
    throw new Error(`Unsupported Brightdesk product workspace: ${productFolder}`);
  }

  const workspaceRoot = path.join(suiteRoot, 'apps', workspace);
  const productSourceRoot = path.join(suiteRoot, productFolder, 'src');
  const productEntry = path.join(productSourceRoot, 'index.html');
  const sourceRoot = fs.existsSync(productEntry) ? productSourceRoot : workspaceRoot;

  return defineConfig({
    root: sourceRoot,
    base: './',
    server: {
      fs: {
        allow: [suiteRoot]
      }
    },
    build: {
      outDir: path.join(workspaceRoot, 'dist'),
      emptyOutDir: true,
      assetsDir: 'assets'
    }
  });
}

export { PRODUCT_WORKSPACES, createProductViteConfig };
