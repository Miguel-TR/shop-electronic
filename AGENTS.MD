# BikeJuy 

## Objetivo
Construir y validar el MVP de BikeJuy, tienda de equipamiento de ciclismo (aplicando revisión de código asistida por IA, tests automáticos, seguridad OWASP, documentación verificada y CI/CD.

## Stack
React y TypeScript (front, en `web/`), JavaScript, Node, Express, SQL (MySQL), Vitest, Testing Library y Supertest.

## Arquitectura y Reglas de Código
- Usar TypeScript en el front y JavaScript en el backend, nombres del dominio en español y props tipadas.
- Separar rutas, servicios y acceso a datos; mantener los datos y acceso en `api/data/`.
- Validar parámetros y payloads en la puerta (,estados, cantidades) y responder `{ error }` con el código HTTP correcto (`400`, `401`, `404`, `409`).
- **Control de acceso (A01):** Toda lectura o mutación privada (productos, estados de pedido, reportes) debe filtrar por el usuario autenticado: cada cliente accede solo a lo suyo y el administrador a todo; devolver `404` si el recurso no le pertenece.
- Usar SQL parametrizado (`$1, $2...`) y seleccionar solo las columnas que consume el frontend.
- Usar Redux Toolkit para estado compartido; cada thunk debe manejar estados de carga, éxito y error.
- Incluir dependencias completas en `useEffect` y no guardar datos derivados en el estado.
- Usar hooks tipados, keys estables, CSS Modules con diseño responsivo (pensado para celular en feria) y HTML accesible (`alt`, labels, roles).

## Calidad, Docs y Flujo Git
- Mantener tests unitarios (reglas de negocio y casos borde), de integración con Supertest y de componentes con Testing Library (no probar solo el render).
- Mantener actualizado el contrato en `docs/openapi.yaml`, el plan en `docs/plan.md` y la evidencia en `docs/bitacora.md` y `docs/impacto.md`.


## Revisión y Entrega
- Primero entender y revisar; no modificar archivos durante el análisis inicial.
- Cada hallazgo de revisión debe incluir evidencia y veredicto: `aceptar`, `ajustar` o `descartar`.
- Proteger cada cambio con un test, aplicar el cambio mínimo y volver a verificar.
- Ejecutar `npm run lint`, `npm test` y `npm run build` antes de dar por cerrada una historia.

## No hacer
- No aceptar `any`, `key={index}` ni props o respuestas sin tipo.
- No concatenar valores recibidos por HTTP dentro de SQL.
- No agregar dependencias externas sin justificarlo y verificarlas antes.
- No incluir secretos, tokens ni archivos `.env` en el repositorio ni en los workflows.