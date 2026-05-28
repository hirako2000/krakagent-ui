import { defineConfig } from '@rsbuild/core';
import { pluginVue } from '@rsbuild/plugin-vue';
import postcssImport from 'postcss-import';
import tailwindcss from '@tailwindcss/postcss';
import autoprefixer from 'autoprefixer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
    source: {
        entry: {
            index: './src/main.js',
        },
        tsconfigPath: './jsconfig.json',
    },
    resolve: {
        alias: {
            '@/': path.resolve(__dirname, './src'),
        },
    },
    html: {
        template: './index.html',
    },
    output: {
        distPath: {
            root: 'dist'
        },
        cleanDistPath: true,
    },
    output: {
            cleanDistPath: true, // Cleans the output directory before each build
            copy: [
                // Copy assets 
                {
                    from: path.resolve(__dirname, './src/assets/'),
                    to: path.resolve(__dirname, './dist/assets/'),
                },
            ],
        },
    plugins: [
        pluginVue()
    ],
    server: {
        port: 3009,
    },
    tools: {
        postcss: (config, { addPlugins }) => {
            addPlugins([
                postcssImport,
                tailwindcss,
                autoprefixer,
            ]);
        }
    },
});