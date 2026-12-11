This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Datos locales y clips

Los escenarios creados, las preferencias y el progreso quedan en `localStorage`. El GIF que adjuntas a un escenario se guarda en IndexedDB. Cada navegador mantiene sus propios datos. Desde el espacio adulto puedes exportar la biblioteca y el seguimiento como archivos JSON.

Para preparar el catálogo en otro equipo, usa Bun y Node.js 20 o posterior. Ejecuta estos comandos desde la raíz del proyecto.

```sh
bun install --frozen-lockfile
bun run dataset:descargar
bun run dev
```

El catálogo [emocontex-dataset-piloto.json](datasets/emocontex-dataset-piloto.json) incluye clips para las seis emociones. El comando guarda los MP4 en `public/datasets/media/` y omite los que ya están instalados. Si una descarga falla, vuelve a ejecutar el comando para completar las pendientes. Si tienes FFmpeg en el PATH, el mismo comando genera los GIF cortos de los escenarios base y sus miniaturas. También puedes indicar la ruta del ejecutable en `EMOCONTEX_FFMPEG`. Los MP4 funcionan como animación en bucle si el GIF todavía no está instalado. Si el servidor estaba abierto, reinícialo para que pueda servir los archivos nuevos.

En **Espacio adulto → Crear escenario**, el contexto y la emoción filtran la galería. Si esa combinación está vacía, puedes cambiar a un contexto con clips para la misma emoción. También puedes adjuntar un GIF propio de hasta 20 MB, que se guarda en el navegador donde creaste el escenario. La práctica reproduce los clips en bucle y el modo de movimiento reducido muestra el primer fotograma.

Comparte el repositorio con el catálogo y el comando de descarga. Los MP4 se obtienen de Pexels en cada equipo porque su licencia restringe la redistribución de los archivos originales. Las fichas incluyen autor, enlace y notas sobre las etiquetas propuestas. [Licencia de Pexels](https://www.pexels.com/license/) · [Términos](https://www.pexels.com/terms-of-service/)

## Pictogramas de la actividad infantil

Emocontex elige los pictogramas del porqué a partir del relato y de la causa que escribe el profesional. Tiene un conjunto de PNG locales para los casos habituales y un índice en español para reconocer otros términos. Si hace falta un pictograma adicional, el navegador solicita su imagen a ARASAAC por identificador. El relato y la causa se procesan en el navegador.

Los pictogramas son obra de **Sergio Palao** para **ARASAAC** y propiedad del **Gobierno de Aragón**. Se distribuyen bajo la licencia **CC BY-NC-SA**. [Condiciones de uso de ARASAAC](https://arasaac.org/terms-of-use)
