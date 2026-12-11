import { defineConfig } from 'vite';
import editor from '@animatorkit/editor/vite';
import { fileURLToPath } from 'node:url';
export default defineConfig({ plugins: [editor()], build: { rollupOptions: { input: { main: fileURLToPath(new URL('./index.html', import.meta.url)), studio: fileURLToPath(new URL('./animation-studio.html', import.meta.url)) } } } });
