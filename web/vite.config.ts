import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    base: '/catalogo/',
    plugins: [react()],
    server: {
        port: 5174,
        strictPort: true,
        // todo lo que no es el catalogo lo sigue atendiendo Express
        proxy: { '^/(?!catalogo)': 'http://localhost:3030' }
    },
    test: { environment: 'jsdom', setupFiles: './tests/preparar.ts' }
});
