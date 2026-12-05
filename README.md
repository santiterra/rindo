# Rindo

Calendario perpetuo interactivo de **Parciales** y **Exámenes** de la Facultad de Ingeniería (**FING · UdelaR**).

## Qué podés hacer

- **Calcular fechas reales al instante:** elegís un período y su fecha de inicio para pasar del listado perpetuo (`Día 1` a `Día N`) al calendario mensual con las fechas reales.
- **Saltear domingos y feriados automáticamente:** descuenta domingos, feriados fijos de Uruguay, Carnaval, Semana de Turismo y feriados trasladables por Ley 16.805.
- **Armar _Mis materias_:** buscá materias por nombre o sigla (`GAL 1`, `CDIV`, `PyE`, `AGPI`), filtrá la vista para ver solo las tuyas y detectá al instante si dos o más se solapan el mismo día.
- **Sincronizar tu calendario:** Con un código autogenerado mantené sincronizado tu calendario entre dispositivos.
- **Exportar a tu calendario:** descargá tus fechas en formato `.ics`, compatible con Google Calendar, Apple Calendar y Outlook.

## Períodos incluidos

- **Parciales:** 1er y 2do semestre (1er y 2do parcial), según el calendario perpetuo FING (Res. 808/25).
- **Exámenes:** Febrero, Julio y Diciembre, según el calendario perpetuo oficial de Bedelía FING.

## Actualización de datos

Todas las materias y sus días perpetuos se encuentran centralizados en [`src/data/calendarioPerpetuo.ts`](src/data/calendarioPerpetuo.ts), lo que permite actualizar cualquier período rápidamente ante cambios de Bedelía.
