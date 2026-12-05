# Calendario FING — Parciales y Exámenes (UdelaR)

Aplicación web interactiva para calcular las fechas reales de **Parciales** y **Exámenes** de la Facultad de Ingeniería (FING - UdelaR) a partir del calendario perpetuo.

## Características principales

- **Flujo perpetuo → calendario real:** arranca en el listado del calendario perpetuo (`Día 1` a `Día N`). Al elegir la fecha de inicio del período, calcula automáticamente las fechas reales en vista de calendario mensual, con opción de volver al listado perpetuo en cualquier momento.
- **Domingos y feriados de Uruguay siempre salteados:** saltea automáticamente domingos, feriados inamovibles, Carnaval, Semana de Turismo y feriados trasladables según la **Ley 16.805 / Ley 17.414** (19 de abril, 18 de mayo y 12 de octubre).
- **Detalle por día:** al hacer clic en cualquier fecha del calendario se despliega un popover (o hoja inferior en móvil) con todas las materias de esa jornada, búsqueda rápida en días cargados y selección directa.
- **Mis materias persistido en `localStorage`:** buscador insensible a tildes (por nombre completo o abreviatura como `GAL 1`, `CDIV`, `AGPI`, `PyE`, `CMM 1`), filtro rápido (`Todas` / `Solo mis materias`), **alerta automática de solapamientos** si coinciden 2 o más materias elegidas el mismo día, y exportación `.ics` compatible con Apple Calendar, Google Calendar y Outlook.
- **Datos oficiales de Parciales (Res. 808/25):** cargados los 4 períodos completos de parciales (1° y 2° semestre, 1° y 2° parcial) a partir de `808-25-calendario-perpetuo-parciales.pdf`, más períodos editables de ejemplo para Exámenes (Febrero, Agosto y Diciembre).

## Estructura del proyecto

```text
src/
├── data/
│   └── calendarioPerpetuo.ts   # Catálogo de materias y cronogramas perpetuos (fácil de editar)
├── utils/
│   ├── uruguayCalendar.ts      # Cálculo de fechas reales, feriados de Uruguay y exportación .ics
│   └── uruguayCalendar.test.ts # Tests unitarios (Vitest)
├── components/
│   ├── TopBar.tsx              # Barra superior con modo (Parciales/Exámenes) y fecha de inicio
│   ├── PerpetualListView.tsx   # Vista listado del calendario perpetuo
│   ├── MonthlyCalendarView.tsx # Vista mensual interactiva y responsiva
│   ├── DayPopover.tsx          # Popover/hoja de detalle diario
│   ├── OverlapBanner.tsx       # Alerta automática de solapamientos
│   └── MyCoursesSidebar.tsx    # Panel de "Mis materias", filtro y exportación .ics
├── App.tsx
├── index.css
└── main.tsx
```

## Cómo editar los datos del calendario

Toda la información de materias y días perpetuos vive centralizada en [`src/data/calendarioPerpetuo.ts`](src/data/calendarioPerpetuo.ts):

1. Agregá o modificá una materia en el diccionario `COURSES` (nombre, abreviatura, alias de búsqueda y tono de color).
2. Editá la asignación de días perpetuos (`1`, `2`, `3`, ...) en `SCHEDULES` para cualquiera de los períodos de parciales o exámenes.
3. Si Bedelía publica horarios o salones específicos, podés incluir los campos opcionales `startTime`, `endTime` y `room` en cada entrada y la interfaz los mostrará automáticamente.

## Desarrollo local

```bash
npm install
npm run dev
```

Otros comandos útiles:

```bash
npm run typecheck   # Verificación estricta de TypeScript
npm test            # Tests unitarios de feriados y cálculo de fechas
npm run build       # Compilación para producción
```
