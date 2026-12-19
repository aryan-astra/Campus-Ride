import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// The same build can be served over HTTP or opened from a file without a web server.
export default defineConfig({plugins: [viteSingleFile()], build: {target: 'es2022'}})
