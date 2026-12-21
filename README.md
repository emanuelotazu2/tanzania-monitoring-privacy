# Medir sin exponer a nadie: una experiencia en Tanzania

**En línea (previsto):** https://tanzania.emanuelotazu.com

Caso de estudio corto (unos 4 minutos de lectura) sobre mi pasantía de verano de 2023 en SHIVYAWATA, una federación de organizaciones de personas con discapacidad en Dar es Salaam, Tanzania. Ahí propuse herramientas de monitoreo y evaluación (M&E) y recomendaciones para recolectar datos demográficos con ética. La página explica:

- la cadena objetivo → actividades → indicadores;
- una lista de verificación de privacidad para recorrer;
- cómo se aplica a un programa municipal y a la LGPD de Brasil;
- plantillas genéricas para descargar.

La página es estática (HTML, CSS y JS, sin librerías ni fuentes externas) y está en `site/`.

## Contenido y privacidad

- El texto sale de mis dos guías de 2023 (M&E y datos demográficos). El repositorio **no** incluye esas guías, ni capturas de la planilla o de los formularios, ni el plan estratégico de la organización, ni datos o nombres de sus miembros.
- Los ejemplos (formación laboral, transporte accesible) son ilustrativos y se presentan como tales. La página no tiene cifras de resultados.
- La sección sobre la LGPD es orientación general, no asesoría legal, y lo dice.

## Accesibilidad

El tema es la discapacidad, así que la página tiene que ser ejemplar:

- **Contraste:** al menos 7:1 en todo el texto, en modo claro y oscuro.
- **Estructura:** un solo `h1`, sin saltos de nivel en los encabezados, y un enlace para saltar al contenido.
- **Teclado:** toda la página se recorre con el teclado, con el foco siempre visible.
- **Lista de verificación:** son casillas nativas con su etiqueta; el contador se anuncia con `aria-live`.
- **Diagrama y tabla:** el diagrama es una lista ordenada y el ejemplo municipal es una tabla con `caption` y encabezados de fila.
- **Color:** nada depende solo del color.
- **Movimiento:** se respeta `prefers-reduced-motion`, y la animación de la portada es decorativa (`aria-hidden`).
- **Otros:** funciona sin JavaScript (en español) y se puede imprimir solo la lista.

## Ver en local

```bash
python3 -m http.server 8771 --directory site
```

## Estructura

- `site/`: la página tal como se publica (`index.html`, `styles.css`, `app.js`, `favicon.svg`, `og.png`, `_headers`, `robots.txt`, `sitemap.xml`).
- `site/i18n/{es,pt,en}.json`: textos por idioma.
- `site/descargas/`: plantillas en tres idiomas: `matriz-indicadores-*.xlsx` y `*.csv`, y `lista-privacidad-*.txt`.
- `tools/i18n_extract.py`: actualiza `es.json` a partir de `index.html`.
- `tools/i18n_translations.py`: textos en PT y EN, y metadatos de los tres idiomas.
- `tools/make_templates.py`: genera las plantillas a partir de los JSON (necesita `openpyxl`).
- `tools/og.html`: fuente de `site/og.png`; el comando para regenerarla está en el archivo.

Después de editar el texto en español:

```bash
python3 tools/i18n_extract.py && python3 tools/i18n_translations.py && python3 tools/make_templates.py
```

## Idiomas y botón "Volver"

- El idioma inicial sale de `?desde=es|pt|en`; sin el parámetro, español.
- "Volver al portafolio" es un enlace directo a `https://emanuelotazu.com/` (o `/pt/`, `/en/`) + `#tanzania`. Si viene `pag=todos`, va a `archive.html#tanzania`. Al cambiar de idioma se conserva `pag`.

## Publicación

Cloudflare Workers con assets estáticos (`wrangler.jsonc`), como los otros proyectos del portfolio: cada push a `main` publica `site/` tal cual, sin build. El dominio es `tanzania.emanuelotazu.com`, con Cloudflare Web Analytics (sin cookies).
