# Procesando Ando

Guía de estudio interactiva de **Arquitectura de Computadores** (UTN-FRT).

![Portada de la guía](capturas/portada.png)

Procesando Ando ordena el material de la cátedra para hacerlo más fácil de estudiar: recorre los once trabajos prácticos en el orden de la materia, del bit al procesador, con gráficos interactivos y ejercicios para practicar.

Se puede usar online en [alejandrocol-dev.github.io/procesando](https://alejandrocol-dev.github.io/procesando/) y también forma parte de [UTN Ando](https://utn-ando.github.io/), el proyecto iniciado por [Franco704](https://github.com/Franco704) que reúne guías de distintas materias de Ingeniería en Sistemas de Información.

## Las lecciones

![Lección con un mapa de Karnaugh interactivo](capturas/leccion.png)

31 lecciones cortas con teoría, gráficos interactivos y práctica con autocorrección: mapas de Karnaugh, complemento a dos, memoria caché y señales de la Unidad de Control.

## El plano de ARCH-32

![El plano completo del procesador](capturas/plano.png)

El camino de datos completo del procesador que usa la cátedra: cada bloque y cada cable se puede tocar para ver qué recibe, qué entrega y quién lo controla.

![La página del plano con sus tres modos](capturas/plano-pagina.png)

Tiene tres modos de uso: **Explorar** libre, **Recorrer** una instrucción paso a paso con los valores a la vista, y **Desafiar** sin ayudas.

## El machete

![Machete con las fórmulas de la materia](capturas/machete.png)

Todas las fórmulas juntas para repasar antes del parcial, más las diferencias y erratas encontradas entre los apuntes, los resúmenes y la práctica.

## Desarrollo local y tests

Es un sitio estático con módulos ES (sin paso de build ni dependencias externas):

```bash
# Levantar en local (http://localhost:8000)
npm run dev

# Correr los tests en Node.js
npm test
```

## ¿Viste algo para mejorar?

Si encontraste una errata, querés sumar un ejercicio nuevo o mejorar alguna explicación, podés mandar un PR o abrir un issue y lo revisamos.
