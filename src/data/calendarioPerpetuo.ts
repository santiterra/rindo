/**
 * Calendario Perpetuo de Parciales y Exámenes — Facultad de Ingeniería (FING - UdelaR)
 *
 * Estructura pensada para ser fácil de leer, mantener y actualizar cuando Bedelía
 * publique cambios o nuevos períodos:
 *
 * 1. `COURSES`: diccionario canónico de materias (nombre, nombre corto, alias de búsqueda
 *    y color de paleta pastel 0..7). Cada materia se define una sola vez.
 * 2. `SCHEDULES`: cada período mapea `Día perpetuo (1..N) -> lista de IDs de COURSES`.
 *    - Los 4 períodos de Parciales provienen de la Propuesta de Calendario Perpetuo FING 808/25.
 *    - Los 3 períodos de Exámenes (Febrero–Marzo, Julio, Diciembre) provienen del
 *      Calendario Perpetuo oficial de Bedelía FING.
 *
 * Para mover una materia de día: cambiar su ID de un día a otro en la tabla correspondiente.
 * Para agregar una materia nueva: agregar su entrada en `COURSES` y referenciar su ID en el día.
 */

export type EvaluationMode = 'parciales' | 'examenes';
export type Semester = 1 | 2;
export type PartialNumber = 1 | 2;
export type ExamPeriod = 'febrero' | 'julio' | 'diciembre';

export type ScheduleKey =
  | 'parciales-s1-p1'
  | 'parciales-s1-p2'
  | 'parciales-s2-p1'
  | 'parciales-s2-p2'
  | 'examenes-febrero'
  | 'examenes-julio'
  | 'examenes-diciembre';

export interface CoursePalette {
  id: string;
  bg: string;
  bgHover: string;
  accent: string;
  text: string;
  subtext: string;
  ring: string;
}

export interface PerpetualCourseItem {
  id: string;
  name: string;
  shortName: string;
  perpetualDay: number;
  colorIndex: number;
  aliases?: string[];
  code?: string;
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  room?: string;
}

export interface ScheduleMetadata {
  key: ScheduleKey;
  title: string;
  subtitle: string;
  sourceLabel: string;
  isOfficialPerpetual: boolean;
  suggestedStartDate: string;
  suggestedHint: string;
  items: PerpetualCourseItem[];
}

/**
 * 8 paletas pastel inspiradas en Apple HIG con barra lateral acentuada.
 * No representan áreas académicas: solo distinguen materias visualmente.
 */
export const COURSE_PALETTES: readonly CoursePalette[] = [
  {
    id: 'sky',
    bg: 'var(--course-sky-bg, #EBF5FF)',
    bgHover: 'var(--course-sky-bg-hover, #DFEEFF)',
    accent: 'var(--course-sky-accent, #0A84FF)',
    text: 'var(--course-sky-text, #0B3A6E)',
    subtext: 'var(--course-sky-subtext, #2B5E99)',
    ring: 'var(--course-sky-ring, rgba(10, 132, 255, 0.28))',
  },
  {
    id: 'mint',
    bg: 'var(--course-mint-bg, #EAF9F1)',
    bgHover: 'var(--course-mint-bg-hover, #DCF4E7)',
    accent: 'var(--course-mint-accent, #28B463)',
    text: 'var(--course-mint-text, #114A2B)',
    subtext: 'var(--course-mint-subtext, #2C6E49)',
    ring: 'var(--course-mint-ring, rgba(40, 180, 99, 0.28))',
  },
  {
    id: 'lavender',
    bg: 'var(--course-lavender-bg, #F3EEFF)',
    bgHover: 'var(--course-lavender-bg-hover, #E9E0FF)',
    accent: 'var(--course-lavender-accent, #8E5CF6)',
    text: 'var(--course-lavender-text, #3D1E78)',
    subtext: 'var(--course-lavender-subtext, #5E3DA0)',
    ring: 'var(--course-lavender-ring, rgba(142, 92, 246, 0.28))',
  },
  {
    id: 'peach',
    bg: 'var(--course-peach-bg, #FFF2E8)',
    bgHover: 'var(--course-peach-bg-hover, #FFE7D6)',
    accent: 'var(--course-peach-accent, #F97316)',
    text: 'var(--course-peach-text, #732D09)',
    subtext: 'var(--course-peach-subtext, #9B461A)',
    ring: 'var(--course-peach-ring, rgba(249, 115, 22, 0.28))',
  },
  {
    id: 'rose',
    bg: 'var(--course-rose-bg, #FFF0F4)',
    bgHover: 'var(--course-rose-bg-hover, #FFE2EA)',
    accent: 'var(--course-rose-accent, #F43F6E)',
    text: 'var(--course-rose-text, #7A1634)',
    subtext: 'var(--course-rose-subtext, #A22E50)',
    ring: 'var(--course-rose-ring, rgba(244, 63, 110, 0.28))',
  },
  {
    id: 'aqua',
    bg: 'var(--course-aqua-bg, #E8F8FA)',
    bgHover: 'var(--course-aqua-bg-hover, #D8F2F5)',
    accent: 'var(--course-aqua-accent, #06A5B8)',
    text: 'var(--course-aqua-text, #0C4A54)',
    subtext: 'var(--course-aqua-subtext, #236B77)',
    ring: 'var(--course-aqua-ring, rgba(6, 165, 184, 0.28))',
  },
  {
    id: 'butter',
    bg: 'var(--course-butter-bg, #FEF7E6)',
    bgHover: 'var(--course-butter-bg-hover, #FDEFD0)',
    accent: 'var(--course-butter-accent, #D99100)',
    text: 'var(--course-butter-text, #664300)',
    subtext: 'var(--course-butter-subtext, #8C600A)',
    ring: 'var(--course-butter-ring, rgba(217, 145, 0, 0.28))',
  },
  {
    id: 'periwinkle',
    bg: 'var(--course-periwinkle-bg, #EEF1FF)',
    bgHover: 'var(--course-periwinkle-bg-hover, #E1E6FF)',
    accent: 'var(--course-periwinkle-accent, #5865F2)',
    text: 'var(--course-periwinkle-text, #232B78)',
    subtext: 'var(--course-periwinkle-subtext, #424DA3)',
    ring: 'var(--course-periwinkle-ring, rgba(88, 101, 242, 0.28))',
  },
] as const;

export const DEFAULT_SELECTED_COURSE_IDS: readonly string[] = ['cdiv', 'gal1', 'prog1'];

export interface CourseDefinition {
  id: string;
  name: string;
  shortName: string;
  colorIndex: number;
  aliases?: readonly string[];
  code?: string;
}

/**
 * Catálogo canónico y plano de materias de la FING.
 * Cada ID es único y se reutiliza entre parciales y exámenes.
 */
export const COURSES = {
  // --- Matemática y Ciencias Básicas ---
  cdiv: {
    id: 'cdiv',
    name: 'Cálculo Diferencial e Integral en Una Variable',
    shortName: 'Cálculo DIV',
    colorIndex: 0,
    aliases: ['CDIV', 'Cálculo DIV', 'Calculo 1', 'Cálculo 1', 'DIV'],
  },
  cdivv: {
    id: 'cdivv',
    name: 'Cálculo Diferencial e Integral en Varias Variables',
    shortName: 'Cálculo DIVV',
    colorIndex: 7,
    aliases: ['CDIVV', 'Cálculo DIVV', 'Calculo 2', 'Cálculo 2', 'DIVV'],
  },
  gal1: {
    id: 'gal1',
    name: 'Geometría y Álgebra Lineal 1',
    shortName: 'GAL 1',
    colorIndex: 1,
    aliases: ['GAL 1', 'GAL1', 'Álgebra 1', 'Algebra Lineal 1'],
  },
  gal2: {
    id: 'gal2',
    name: 'Geometría y Álgebra Lineal 2',
    shortName: 'GAL 2',
    colorIndex: 5,
    aliases: ['GAL 2', 'GAL2', 'Álgebra 2', 'Algebra Lineal 2'],
  },
  mi: {
    id: 'mi',
    name: 'Matemática Inicial',
    shortName: 'Matemática Inicial',
    colorIndex: 6,
    aliases: ['MI', 'Mat Inicial', 'Inicial'],
  },
  calvec: {
    id: 'calvec',
    name: 'Cálculo Vectorial',
    shortName: 'Cálculo Vectorial',
    colorIndex: 3,
    aliases: ['CV', 'CalVec', 'Vectorial'],
  },
  fvc: {
    id: 'fvc',
    name: 'Funciones de Variable Compleja',
    shortName: 'Variable Compleja',
    colorIndex: 2,
    aliases: ['FVC', 'Compleja', 'Variable Compleja'],
  },
  ecudif: {
    id: 'ecudif',
    name: 'Introducción a las Ecuaciones Diferenciales',
    shortName: 'Ecuaciones Dif.',
    colorIndex: 2,
    aliases: ['IED', 'EcuDif', 'Ecuaciones Diferenciales', 'EDO'],
  },
  md1: {
    id: 'md1',
    name: 'Matemática Discreta 1',
    shortName: 'Discreta 1',
    colorIndex: 4,
    aliases: ['MD1', 'MD 1', 'Discreta 1', 'Mat Discreta 1'],
  },
  md2: {
    id: 'md2',
    name: 'Matemática Discreta 2',
    shortName: 'Discreta 2',
    colorIndex: 6,
    aliases: ['MD2', 'MD 2', 'Discreta 2', 'Mat Discreta 2'],
  },
  pye: {
    id: 'pye',
    name: 'Probabilidad y Estadística',
    shortName: 'Prob. y Estad.',
    colorIndex: 5,
    aliases: ['PyE', 'P y E', 'Probabilidad', 'Estadística'],
  },
  metnum: {
    id: 'metnum',
    name: 'Métodos Numéricos',
    shortName: 'Métodos Numéricos',
    colorIndex: 4,
    aliases: ['MN', 'MetNum', 'Numérico', 'Calculo Numerico'],
  },
  fis1: {
    id: 'fis1',
    name: 'Física 1',
    shortName: 'Física 1',
    colorIndex: 3,
    aliases: ['F1', 'Fis 1', 'Fis1'],
  },
  fis2: {
    id: 'fis2',
    name: 'Física 2',
    shortName: 'Física 2',
    colorIndex: 4,
    aliases: ['F2', 'Fis 2', 'Fis2'],
  },
  fis3: {
    id: 'fis3',
    name: 'Física 3',
    shortName: 'Física 3',
    colorIndex: 1,
    aliases: ['F3', 'Fis 3', 'Fis3'],
  },
  mecnewt: {
    id: 'mecnewt',
    name: 'Mecánica Newtoniana',
    shortName: 'Mec. Newtoniana',
    colorIndex: 5,
    aliases: ['Newtoniana', 'Mecánica Newtoniana', 'MNewt'],
  },
  electro: {
    id: 'electro',
    name: 'Electromagnetismo',
    shortName: 'Electromagnetismo',
    colorIndex: 6,
    aliases: ['EM', 'Electro', 'Magnetismo'],
  },
  fisterm: {
    id: 'fisterm',
    name: 'Física Térmica',
    shortName: 'Física Térmica',
    colorIndex: 3,
    aliases: ['FT', 'Térmica', 'FisTerm'],
  },
  vibondas: {
    id: 'vibondas',
    name: 'Vibraciones y Ondas',
    shortName: 'Vibrac. y Ondas',
    colorIndex: 7,
    aliases: ['VyO', 'Ondas', 'Vibraciones'],
  },
  quim_gen: {
    id: 'quim_gen',
    name: 'Principios de Química General',
    shortName: 'Química General',
    colorIndex: 6,
    aliases: ['PQG', 'Química', 'Quimica General'],
  },

  // --- Computación e Investigación de Operaciones ---
  prog1: {
    id: 'prog1',
    name: 'Programación 1',
    shortName: 'Programación 1',
    colorIndex: 2,
    aliases: ['P1', 'Prog 1', 'Prog1'],
  },
  prog2: {
    id: 'prog2',
    name: 'Programación 2',
    shortName: 'Programación 2',
    colorIndex: 7,
    aliases: ['P2', 'Prog 2', 'Prog2'],
  },
  prog3: {
    id: 'prog3',
    name: 'Programación 3',
    shortName: 'Programación 3',
    colorIndex: 0,
    aliases: ['P3', 'Prog 3', 'Prog3'],
  },
  prog4: {
    id: 'prog4',
    name: 'Programación 4',
    shortName: 'Programación 4',
    colorIndex: 3,
    aliases: ['P4', 'Prog 4', 'Prog4'],
  },
  progfunc: {
    id: 'progfunc',
    name: 'Programación Funcional',
    shortName: 'Prog. Funcional',
    colorIndex: 1,
    aliases: ['PF', 'Funcional', 'Haskell'],
  },
  proglog: {
    id: 'proglog',
    name: 'Programación Lógica',
    shortName: 'Prog. Lógica',
    colorIndex: 5,
    aliases: ['PL', 'Prolog', 'Prog Logica'],
  },
  progie: {
    id: 'progie',
    name: 'Programación para Ingeniería Eléctrica',
    shortName: 'Prog. Ing. Eléct.',
    colorIndex: 7,
    aliases: ['PIE', 'Prog Eléctrica', 'Prog Electrica'],
  },
  comp1: {
    id: 'comp1',
    name: 'Computación 1',
    shortName: 'Computación 1',
    colorIndex: 2,
    aliases: ['Comp 1', 'Comp1'],
  },
  logica: {
    id: 'logica',
    name: 'Lógica',
    shortName: 'Lógica',
    colorIndex: 7,
    aliases: ['Log', 'Logica'],
  },
  teoleng: {
    id: 'teoleng',
    name: 'Teoría de Lenguajes',
    shortName: 'Teoría Lenguajes',
    colorIndex: 0,
    aliases: ['TL', 'TeoLeng', 'Lenguajes', 'Autómatas'],
  },
  dislog: {
    id: 'dislog',
    name: 'Diseño Lógico',
    shortName: 'Diseño Lógico',
    colorIndex: 0,
    aliases: ['DL', 'DisLog', 'Diseno Logico'],
  },
  arq: {
    id: 'arq',
    name: 'Arquitectura de Computadoras',
    shortName: 'Arquitectura Comp.',
    colorIndex: 2,
    aliases: ['Arqui', 'ArqComp', 'AC', 'Arquitectura'],
  },
  so: {
    id: 'so',
    name: 'Sistemas Operativos',
    shortName: 'Sistemas Op.',
    colorIndex: 3,
    aliases: ['SO', 'SisOp', 'Operativos'],
  },
  bd: {
    id: 'bd',
    name: 'Fundamentos de Bases de Datos',
    shortName: 'Bases de Datos',
    colorIndex: 1,
    aliases: ['FBD', 'BD', 'BBDD', 'Bases de Datos', 'SQL'],
  },
  redes: {
    id: 'redes',
    name: 'Redes de Computadoras',
    shortName: 'Redes de Comp.',
    colorIndex: 5,
    aliases: ['RC', 'Redes', 'Redes Comp'],
  },
  ingsoft: {
    id: 'ingsoft',
    name: 'Introducción a la Ingeniería de Software',
    shortName: 'Ing. de Software',
    colorIndex: 6,
    aliases: ['IIS', 'IngSoft', 'Software'],
  },
  iop: {
    id: 'iop',
    name: 'Introducción a la Investigación de Operaciones',
    shortName: 'Inv. Operaciones',
    colorIndex: 4,
    aliases: ['IIO', 'IOP', 'IO', 'Investigación de Operaciones'],
  },
  faa: {
    id: 'faa',
    name: 'Fundamentos de Aprendizaje Automático',
    shortName: 'Aprendizaje Aut.',
    colorIndex: 1,
    aliases: ['FAA', 'ML', 'Machine Learning', 'Aprendizaje Automático'],
  },
  pln: {
    id: 'pln',
    name: 'Introducción al Procesamiento del Lenguaje Natural',
    shortName: 'Intro. PLN',
    colorIndex: 2,
    aliases: ['PLN', 'NLP', 'Lenguaje Natural', 'Procesamiento Lenguaje Natural'],
  },

  // --- Eléctrica, Electrónica, Telecomunicaciones y Biomédica ---
  antenas: {
    id: 'antenas',
    name: 'Antenas y Propagación',
    shortName: 'Antenas y Prop.',
    colorIndex: 0,
    aliases: ['AyP', 'Antenas', 'Propagación'],
  },
  electrotec: {
    id: 'electrotec',
    name: 'Electrotécnica',
    shortName: 'Electrotécnica',
    colorIndex: 4,
    aliases: ['Electrotecnica'],
  },
  electrotec1: {
    id: 'electrotec1',
    name: 'Electrotécnica 1',
    shortName: 'Electrotécnica 1',
    colorIndex: 1,
    aliases: ['ET1', 'Electrotecnica 1'],
  },
  electrotec2: {
    id: 'electrotec2',
    name: 'Electrotécnica 2',
    shortName: 'Electrotécnica 2',
    colorIndex: 3,
    aliases: ['ET2', 'Electrotecnica 2'],
  },
  reddat1: {
    id: 'reddat1',
    name: 'Redes de Datos 1',
    shortName: 'Redes de Datos 1',
    colorIndex: 0,
    aliases: ['RD1', 'Redes Datos 1'],
  },
  reddat2: {
    id: 'reddat2',
    name: 'Redes de Datos 2',
    shortName: 'Redes de Datos 2',
    colorIndex: 5,
    aliases: ['RD2', 'Redes Datos 2'],
  },
  elec_pot: {
    id: 'elec_pot',
    name: 'Electrónica de Potencia',
    shortName: 'Electr. Potencia',
    colorIndex: 3,
    aliases: ['EP', 'Potencia', 'Electrónica Potencia'],
  },
  elec_fund: {
    id: 'elec_fund',
    name: 'Electrónica Fundamental',
    shortName: 'Electr. Fund.',
    colorIndex: 0,
    aliases: ['EF', 'Electrónica Fundamental'],
  },
  elec_av1: {
    id: 'elec_av1',
    name: 'Electrónica Avanzada 1',
    shortName: 'Electr. Avanz. 1',
    colorIndex: 4,
    aliases: ['EA1', 'Electrónica Avanzada 1'],
  },
  elec_av2: {
    id: 'elec_av2',
    name: 'Electrónica Avanzada 2',
    shortName: 'Electr. Avanz. 2',
    colorIndex: 7,
    aliases: ['EA2', 'Electrónica Avanzada 2'],
  },
  subest: {
    id: 'subest',
    name: 'Subestaciones de Media Tensión',
    shortName: 'Subestaciones MT',
    colorIndex: 6,
    aliases: ['SMT', 'Subestaciones', 'Media Tensión'],
  },
  med_elec: {
    id: 'med_elec',
    name: 'Medidas Eléctricas',
    shortName: 'Medidas Eléct.',
    colorIndex: 5,
    aliases: ['Medidas', 'Medidas Eléctricas'],
  },
  inst_ind: {
    id: 'inst_ind',
    name: 'Instrumentación Industrial',
    shortName: 'Instrum. Ind.',
    colorIndex: 6,
    aliases: ['Instrumentación', 'Instr Industrial'],
  },
  redes_tel: {
    id: 'redes_tel',
    name: 'Tecnologías de Redes y Servicios de Telecomunicaciones',
    shortName: 'Redes Telecom.',
    colorIndex: 7,
    aliases: ['TRST', 'Telecomunicaciones', 'Telecom'],
  },
  sen_sist: {
    id: 'sen_sist',
    name: 'Señales y Sistemas',
    shortName: 'Señales y Sist.',
    colorIndex: 0,
    aliases: ['SyS', 'Señales', 'Senales y Sistemas'],
  },
  red_elec: {
    id: 'red_elec',
    name: 'Redes Eléctricas',
    shortName: 'Redes Eléctricas',
    colorIndex: 2,
    aliases: ['RE', 'Redes Electricas'],
  },
  com_dig: {
    id: 'com_dig',
    name: 'Comunicaciones Digitales',
    shortName: 'Com. Digitales',
    colorIndex: 3,
    aliases: ['ComDig', 'Comunicaciones', 'Digitales'],
  },
  microproc: {
    id: 'microproc',
    name: 'Introducción a los Microprocesadores',
    shortName: 'Microprocesadores',
    colorIndex: 4,
    aliases: ['Micros', 'Microprocesadores', 'IM'],
  },
  ctrl_ind: {
    id: 'ctrl_ind',
    name: 'Introducción al Control Industrial',
    shortName: 'Control Industrial',
    colorIndex: 1,
    aliases: ['ICI', 'Control Ind'],
  },
  sist_ctrl: {
    id: 'sist_ctrl',
    name: 'Sistemas y Control',
    shortName: 'Sistemas y Control',
    colorIndex: 2,
    aliases: ['SyC', 'Control'],
  },
  teo_circ: {
    id: 'teo_circ',
    name: 'Teoría de Circuitos',
    shortName: 'Teoría Circuitos',
    colorIndex: 5,
    aliases: ['TC', 'Circuitos'],
  },
  dis_med: {
    id: 'dis_med',
    name: 'Diseño de Sistemas Médicos Implantables Activos',
    shortName: 'Sist. Méd. Impl.',
    colorIndex: 4,
    aliases: ['DSMIA', 'Implantables', 'Sistemas Médicos'],
  },
  inst_elec: {
    id: 'inst_elec',
    name: 'Instalaciones Eléctricas',
    shortName: 'Inst. Eléctricas',
    colorIndex: 6,
    aliases: ['IE', 'Instalaciones Eléctricas'],
  },
  maq_elec: {
    id: 'maq_elec',
    name: 'Máquinas Eléctricas',
    shortName: 'Máquinas Eléct.',
    colorIndex: 0,
    aliases: ['MaqElec', 'Máquinas Eléctricas'],
  },
  sen_al: {
    id: 'sen_al',
    name: 'Señales Aleatorias y Modulación',
    shortName: 'Señales Aleat.',
    colorIndex: 7,
    aliases: ['SAM', 'Señales Aleatorias', 'Modulación'],
  },
  ing_clin: {
    id: 'ing_clin',
    name: 'Ingeniería Clínica',
    shortName: 'Ing. Clínica',
    colorIndex: 4,
    aliases: ['Clínica', 'Ingeniería Clínica'],
  },
  ing_biom: {
    id: 'ing_biom',
    name: 'Ingeniería Biomédica',
    shortName: 'Ing. Biomédica',
    colorIndex: 1,
    aliases: ['IB', 'Biomédica', 'Ingeniería Biomédica'],
  },

  // --- Civil, Estructuras, Sanitaria, Transporte y Fluidos ---
  mat_ens: {
    id: 'mat_ens',
    name: 'Materiales y Ensayos',
    shortName: 'Mat. y Ensayos',
    colorIndex: 3,
    aliases: ['MyE', 'Materiales', 'Ensayos'],
  },
  cal_aguas: {
    id: 'cal_aguas',
    name: 'Calidad de Aguas',
    shortName: 'Calidad de Aguas',
    colorIndex: 5,
    aliases: ['Aguas', 'Calidad Aguas'],
  },
  horm1: {
    id: 'horm1',
    name: 'Hormigón 1',
    shortName: 'Hormigón 1',
    colorIndex: 6,
    aliases: ['H1', 'Hormigon 1'],
  },
  est_acero: {
    id: 'est_acero',
    name: 'Estructuras de Acero',
    shortName: 'Estruct. Acero',
    colorIndex: 7,
    aliases: ['Acero', 'Estructuras Acero'],
  },
  elast: {
    id: 'elast',
    name: 'Elasticidad',
    shortName: 'Elasticidad',
    colorIndex: 1,
    aliases: ['Elast'],
  },
  tec_horm: {
    id: 'tec_horm',
    name: 'Tecnología del Hormigón',
    shortName: 'Tec. Hormigón',
    colorIndex: 3,
    aliases: ['TH', 'Tecnología Hormigón'],
  },
  mec_est: {
    id: 'mec_est',
    name: 'Mecánica Estructural',
    shortName: 'Mec. Estructural',
    colorIndex: 4,
    aliases: ['Estructural', 'Mecánica Estructural'],
  },
  pat_est: {
    id: 'pat_est',
    name: 'Patología de las Estructuras',
    shortName: 'Patología Estruct.',
    colorIndex: 7,
    aliases: ['Patología', 'Patología Estructuras'],
  },
  mec_suelos: {
    id: 'mec_suelos',
    name: 'Introducción a la Mecánica de Suelos',
    shortName: 'Mec. de Suelos',
    colorIndex: 6,
    aliases: ['IMS', 'Suelos', 'Mecánica de Suelos'],
  },
  ing_san: {
    id: 'ing_san',
    name: 'Introducción a la Ingeniería Sanitaria',
    shortName: 'Ing. Sanitaria',
    colorIndex: 5,
    aliases: ['Sanitaria', 'Ingeniería Sanitaria'],
  },
  res_mat1: {
    id: 'res_mat1',
    name: 'Resistencia de Materiales 1',
    shortName: 'Res. Materiales 1',
    colorIndex: 7,
    aliases: ['RM1', 'Resistencia 1'],
  },
  res_mat2: {
    id: 'res_mat2',
    name: 'Resistencia de Materiales 2',
    shortName: 'Res. Materiales 2',
    colorIndex: 2,
    aliases: ['RM2', 'Resistencia 2'],
  },
  transporte: {
    id: 'transporte',
    name: 'Introducción al Transporte',
    shortName: 'Intro. Transporte',
    colorIndex: 6,
    aliases: ['Transporte'],
  },
  geologia: {
    id: 'geologia',
    name: 'Geología de Ingeniería',
    shortName: 'Geología de Ing.',
    colorIndex: 3,
    aliases: ['Geología', 'Geo'],
  },
  met_comp_est: {
    id: 'met_comp_est',
    name: 'Métodos Computacionales Aplicados al Cálculo Estructural',
    shortName: 'Mét. Comp. Estr.',
    colorIndex: 7,
    aliases: ['MCACE', 'Cálculo Estructural', 'Elementos Finitos'],
  },
  mec_fluidos: {
    id: 'mec_fluidos',
    name: 'Mecánica de los Fluidos',
    shortName: 'Mec. Fluidos',
    colorIndex: 5,
    aliases: ['MF', 'Fluidos', 'Mecánica de Fluidos'],
  },
  elem_fluidos: {
    id: 'elem_fluidos',
    name: 'Elementos de Mecánica de los Fluidos',
    shortName: 'Elem. Mec. Fluidos',
    colorIndex: 5,
    aliases: ['EMF', 'Elem Fluidos'],
  },

  // --- Mecánica, Energía y Materiales ---
  cien_mat: {
    id: 'cien_mat',
    name: 'Introducción a la Ciencia de Materiales',
    shortName: 'Ciencia Materiales',
    colorIndex: 2,
    aliases: ['ICM', 'Ciencia de Materiales'],
  },
  trans_cal1: {
    id: 'trans_cal1',
    name: 'Transferencia de Calor 1',
    shortName: 'Transf. Calor 1',
    colorIndex: 4,
    aliases: ['TC1', 'Calor 1'],
  },
  trans_cal2: {
    id: 'trans_cal2',
    name: 'Transferencia de Calor 2',
    shortName: 'Transf. Calor 2',
    colorIndex: 4,
    aliases: ['TC2', 'Calor 2'],
  },
  trans_cm1: {
    id: 'trans_cm1',
    name: 'Transferencia de Calor y Masa 1',
    shortName: 'Calor y Masa 1',
    colorIndex: 3,
    aliases: ['TCM1', 'Calor y Masa 1'],
  },
  trans_cm2: {
    id: 'trans_cm2',
    name: 'Transferencia de Calor y Masa 2',
    shortName: 'Calor y Masa 2',
    colorIndex: 3,
    aliases: ['TCM2', 'Calor y Masa 2'],
  },
  cmm1: {
    id: 'cmm1',
    name: 'Comportamiento Mecánico de Materiales 1',
    shortName: 'CMM 1',
    colorIndex: 2,
    aliases: ['CMM 1', 'CMM1', 'Comportamiento Mecánico 1'],
  },
  cmm2: {
    id: 'cmm2',
    name: 'Comportamiento Mecánico de Materiales 2',
    shortName: 'CMM 2',
    colorIndex: 6,
    aliases: ['CMM 2', 'CMM2', 'Comportamiento Mecánico 2'],
  },
  met_trans: {
    id: 'met_trans',
    name: 'Metalurgia de Transformación',
    shortName: 'Met. Transform.',
    colorIndex: 4,
    aliases: ['Metalurgia Transformación', 'MetTrans'],
  },
  met_fis: {
    id: 'met_fis',
    name: 'Metalurgia Física',
    shortName: 'Metalurgia Física',
    colorIndex: 0,
    aliases: ['Metalurgia Fisica', 'MetFis'],
  },
  energia1: {
    id: 'energia1',
    name: 'Energía 1',
    shortName: 'Energía 1',
    colorIndex: 0,
    aliases: ['E1', 'Energia 1'],
  },
  energia2: {
    id: 'energia2',
    name: 'Energía 2',
    shortName: 'Energía 2',
    colorIndex: 6,
    aliases: ['E2', 'Energia 2'],
  },
  energia_ind: {
    id: 'energia_ind',
    name: 'Energía Aplicada a la Industria',
    shortName: 'Energía Industrial',
    colorIndex: 0,
    aliases: ['EAI', 'Energía Industria'],
  },
  elem_maq: {
    id: 'elem_maq',
    name: 'Elementos de Máquinas',
    shortName: 'Elem. Máquinas',
    colorIndex: 5,
    aliases: ['Elementos Máquinas', 'ElemMaq'],
  },
  maq_fl1: {
    id: 'maq_fl1',
    name: 'Máquinas para Fluidos 1',
    shortName: 'Máq. Fluidos 1',
    colorIndex: 0,
    aliases: ['MF1', 'Máquinas Fluidos 1'],
  },
  maq_fl2: {
    id: 'maq_fl2',
    name: 'Máquinas para Fluidos 2',
    shortName: 'Máq. Fluidos 2',
    colorIndex: 5,
    aliases: ['MF2', 'Máquinas Fluidos 2'],
  },
  termo_ap: {
    id: 'termo_ap',
    name: 'Termodinámica Aplicada',
    shortName: 'Termodinámica Ap.',
    colorIndex: 1,
    aliases: ['TA', 'Termo', 'Termodinámica'],
  },
  mci: {
    id: 'mci',
    name: 'Motores de Combustión Interna',
    shortName: 'Motores Comb. Int.',
    colorIndex: 3,
    aliases: ['MCI', 'Motores', 'Combustión Interna'],
  },
  gen_vapor: {
    id: 'gen_vapor',
    name: 'Generadores de Vapor',
    shortName: 'Gen. de Vapor',
    colorIndex: 6,
    aliases: ['GV', 'Vapor', 'Calderas'],
  },
  oleo_neum: {
    id: 'oleo_neum',
    name: 'Sistemas Óleo-Hidráulicos y Neumáticos',
    shortName: 'Óleo-Hid. y Neum.',
    colorIndex: 1,
    aliases: ['SOHN', 'Hidráulica', 'Neumática', 'Oleo'],
  },
  refrig: {
    id: 'refrig',
    name: 'Refrigeración',
    shortName: 'Refrigeración',
    colorIndex: 5,
    aliases: ['Refrig', 'Refrigeracion'],
  },
  din_maq_vib: {
    id: 'din_maq_vib',
    name: 'Dinámica de Máquinas y Vibraciones',
    shortName: 'Din. Máq. y Vib.',
    colorIndex: 4,
    aliases: ['DMV', 'Dinámica de Máquinas', 'Vibraciones'],
  },
  din_maq: {
    id: 'din_maq',
    name: 'Dinámica de Máquinas',
    shortName: 'Dinámica Máquinas',
    colorIndex: 4,
    aliases: ['DM', 'Dinámica de Máquinas'],
  },
  mec_ap: {
    id: 'mec_ap',
    name: 'Mecánica Aplicada',
    shortName: 'Mecánica Aplicada',
    colorIndex: 2,
    aliases: ['MA', 'Mecánica Aplicada'],
  },

  // --- Química, Procesos, Bioquímica y Alimentos ---
  fen_trans: {
    id: 'fen_trans',
    name: 'Fenómenos de Transporte',
    shortName: 'Fenóm. Transporte',
    colorIndex: 2,
    aliases: ['FT', 'Fenómenos Transporte'],
  },
  ing_bioq: {
    id: 'ing_bioq',
    name: 'Ingeniería Bioquímica',
    shortName: 'Ing. Bioquímica',
    colorIndex: 5,
    aliases: ['IBQ', 'Bioquímica'],
  },
  intro_ing_bioq: {
    id: 'intro_ing_bioq',
    name: 'Introducción a la Ingeniería Bioquímica',
    shortName: 'Intro. Ing. Bioq.',
    colorIndex: 5,
    aliases: ['IIB', 'Intro Bioquímica'],
  },
  reac_q1: {
    id: 'reac_q1',
    name: 'Ingeniería de las Reacciones Químicas 1',
    shortName: 'Reacc. Químicas 1',
    colorIndex: 0,
    aliases: ['IRQ1', 'Reacciones 1', 'Reacciones Químicas 1'],
  },
  reac_q2: {
    id: 'reac_q2',
    name: 'Ingeniería de las Reacciones Químicas 2',
    shortName: 'Reacc. Químicas 2',
    colorIndex: 0,
    aliases: ['IRQ2', 'Reacciones 2', 'Reacciones Químicas 2'],
  },
  tec_serv1: {
    id: 'tec_serv1',
    name: 'Tecnología y Servicios Industriales 1',
    shortName: 'Tec. Serv. Ind. 1',
    colorIndex: 6,
    aliases: ['TSI1', 'TSI 1', 'Servicios Industriales 1'],
  },
  tec_serv2: {
    id: 'tec_serv2',
    name: 'Tecnología y Servicios Industriales 2',
    shortName: 'Tec. Serv. Ind. 2',
    colorIndex: 6,
    aliases: ['TSI2', 'TSI 2', 'Servicios Industriales 2'],
  },
  trat_efl: {
    id: 'trat_efl',
    name: 'Tratamiento de Efluentes y Residuos Sólidos',
    shortName: 'Efluentes y Res.',
    colorIndex: 1,
    aliases: ['TERS', 'Efluentes', 'Residuos Sólidos'],
  },
  dis_proc_q: {
    id: 'dis_proc_q',
    name: 'Diseño de Procesos Químicos',
    shortName: 'Diseño Proc. Quím.',
    colorIndex: 7,
    aliases: ['DPQ', 'Procesos Químicos'],
  },
  din_ctrl_proc: {
    id: 'din_ctrl_proc',
    name: 'Dinámica y Control de Procesos',
    shortName: 'Din. y Ctrl. Proc.',
    colorIndex: 2,
    aliases: ['DCP', 'Control de Procesos'],
  },
  ing_amb_proc: {
    id: 'ing_amb_proc',
    name: 'Ingeniería Ambiental para la Industria de Procesos',
    shortName: 'Ing. Amb. Procesos',
    colorIndex: 1,
    aliases: ['IAIP', 'Ambiental Procesos'],
  },
  cel_papel: {
    id: 'cel_papel',
    name: 'Fundamentos de la Producción de Celulosa y Papel',
    shortName: 'Celulosa y Papel',
    colorIndex: 6,
    aliases: ['FPCP', 'Celulosa', 'Papel'],
  },
  fluidodin: {
    id: 'fluidodin',
    name: 'Fluidodinámica',
    shortName: 'Fluidodinámica',
    colorIndex: 5,
    aliases: ['Fluidodinamica'],
  },
  intro_proc: {
    id: 'intro_proc',
    name: 'Introducción a la Ingeniería de Procesos',
    shortName: 'Intro. Ing. Proc.',
    colorIndex: 1,
    aliases: ['IIP', 'Ingeniería de Procesos'],
  },
  hig_alim: {
    id: 'hig_alim',
    name: 'Higiene y Servicios Industriales de Plantas Procesadoras de Alimentos',
    shortName: 'Higiene Alimentos',
    colorIndex: 4,
    aliases: ['HSIPPA', 'Alimentos', 'Higiene'],
  },

  // --- Gestión, Producción y Economía ---
  agpi: {
    id: 'agpi',
    name: 'Administración General para Ingenieros',
    shortName: 'AGPI',
    colorIndex: 5,
    aliases: ['AGPI', 'Administración General', 'Admin Ingenieros'],
  },
  logistica: {
    id: 'logistica',
    name: 'Elementos de Gestión Logística',
    shortName: 'Gestión Logística',
    colorIndex: 5,
    aliases: ['EGL', 'Logística', 'Logistica'],
  },
  adm_op: {
    id: 'adm_op',
    name: 'Administración de Operaciones',
    shortName: 'Admin. Operaciones',
    colorIndex: 2,
    aliases: ['AO', 'Operaciones', 'Administración Operaciones'],
  },
  gest_cal: {
    id: 'gest_cal',
    name: 'Gestión de Calidad',
    shortName: 'Gestión Calidad',
    colorIndex: 1,
    aliases: ['GC', 'Calidad'],
  },
  ctrl_cal: {
    id: 'ctrl_cal',
    name: 'Control de Calidad',
    shortName: 'Control Calidad',
    colorIndex: 1,
    aliases: ['CC', 'Calidad'],
  },
  rrhh: {
    id: 'rrhh',
    name: 'Gestión de Recursos Humanos',
    shortName: 'Recursos Humanos',
    colorIndex: 4,
    aliases: ['RRHH', 'GRH', 'Gestión RRHH'],
  },
  intro_ing_ind: {
    id: 'intro_ing_ind',
    name: 'Introducción a la Ingeniería Industrial',
    shortName: 'Intro. Ing. Ind.',
    colorIndex: 2,
    aliases: ['III', 'Ingeniería Industrial'],
  },
  prev_riesgos: {
    id: 'prev_riesgos',
    name: 'Introducción a la Prevención de Riesgos Laborales',
    shortName: 'Prev. Riesgos Lab.',
    colorIndex: 3,
    aliases: ['IPRL', 'Riesgos Laborales', 'Prevención'],
  },
  plan_estrat: {
    id: 'plan_estrat',
    name: 'Planeamiento Estratégico y Estrategia Competitiva',
    shortName: 'Plan. Estratégico',
    colorIndex: 7,
    aliases: ['PEEC', 'Planeamiento', 'Estrategia'],
  },
  costos: {
    id: 'costos',
    name: 'Costos para Ingeniería',
    shortName: 'Costos Ingeniería',
    colorIndex: 3,
    aliases: ['Costos', 'CPI'],
  },
  tiempos_met: {
    id: 'tiempos_met',
    name: 'Tiempos y Métodos',
    shortName: 'Tiempos y Métodos',
    colorIndex: 4,
    aliases: ['TyM', 'Tiempos', 'Métodos'],
  },
  teo_rest: {
    id: 'teo_rest',
    name: 'Teoría de las Restricciones',
    shortName: 'Teoría Restricc.',
    colorIndex: 6,
    aliases: ['TOC', 'TR', 'Restricciones'],
  },

  // --- Materias adicionales del Calendario Perpetuo de Exámenes (Bedelía FING) ---
  agrim_leg1: {
    id: 'agrim_leg1',
    name: 'Agrimensura Legal 1',
    shortName: 'Agrim. Legal 1',
    colorIndex: 0,
    aliases: ['Agrimensura 1'],
  },
  agrim_leg2: {
    id: 'agrim_leg2',
    name: 'Agrimensura Legal 2',
    shortName: 'Agrim. Legal 2',
    colorIndex: 3,
    aliases: ['Agrimensura 2'],
  },
  agrim_leg3: {
    id: 'agrim_leg3',
    name: 'Agrimensura Legal 3',
    shortName: 'Agrim. Legal 3',
    colorIndex: 6,
    aliases: ['Agrimensura 3'],
  },
  agrim_leg4: {
    id: 'agrim_leg4',
    name: 'Agrimensura Legal 4',
    shortName: 'Agrim. Legal 4',
    colorIndex: 7,
    aliases: ['Agrimensura 4'],
  },
  alist_naval: {
    id: 'alist_naval',
    name: 'Alistamiento Naval',
    shortName: 'Alistamiento Naval',
    colorIndex: 3,
    aliases: ['Naval'],
  },
  ap_alg_lin: {
    id: 'ap_alg_lin',
    name: 'Aplicaciones del Álgebra Lineal',
    shortName: 'Ap. Álgebra Lin.',
    colorIndex: 0,
    aliases: ['AAL', 'Álgebra Lineal'],
  },
  asp_redes: {
    id: 'asp_redes',
    name: 'Aspectos Básicos de Redes de Computadoras',
    shortName: 'Asp. Bás. Redes',
    colorIndex: 5,
    aliases: ['ABRC', 'Aspectos Básicos Redes'],
  },
  aval1: {
    id: 'aval1',
    name: 'Avaluaciones 1',
    shortName: 'Avaluaciones 1',
    colorIndex: 5,
    aliases: ['Aval 1'],
  },
  aval2: {
    id: 'aval2',
    name: 'Avaluaciones 2',
    shortName: 'Avaluaciones 2',
    colorIndex: 5,
    aliases: ['Aval 2'],
  },
  aval3: {
    id: 'aval3',
    name: 'Avaluaciones 3',
    shortName: 'Avaluaciones 3',
    colorIndex: 0,
    aliases: ['Aval 3'],
  },
  bd_ing: {
    id: 'bd_ing',
    name: 'Bases de Datos para Ingeniería',
    shortName: 'BD para Ing.',
    colorIndex: 6,
    aliases: ['BDI', 'Bases de Datos Ing'],
  },
  calc_ajuste: {
    id: 'calc_ajuste',
    name: 'Cálculo y Ajuste de las Observaciones',
    shortName: 'Cálc. y Ajuste',
    colorIndex: 1,
    aliases: ['CAO', 'Ajuste Observaciones'],
  },
  caminos1: {
    id: 'caminos1',
    name: 'Caminos y Calles 1',
    shortName: 'Caminos y Calles 1',
    colorIndex: 3,
    aliases: ['CyC 1', 'Caminos 1'],
  },
  caminos2: {
    id: 'caminos2',
    name: 'Caminos y Calles 2',
    shortName: 'Caminos y Calles 2',
    colorIndex: 4,
    aliases: ['CyC 2', 'Caminos 2'],
  },
  perc_remota: {
    id: 'perc_remota',
    name: 'Captura de Datos por Percepción Remota',
    shortName: 'Percepción Remota',
    colorIndex: 2,
    aliases: ['CDPR', 'Teledetección'],
  },
  cart_mat: {
    id: 'cart_mat',
    name: 'Cartografía Matemática',
    shortName: 'Cartografía Mat.',
    colorIndex: 7,
    aliases: ['Cartografía'],
  },
  cart_tem: {
    id: 'cart_tem',
    name: 'Cartografía Temática',
    shortName: 'Cartografía Tem.',
    colorIndex: 0,
    aliases: ['Cartografía'],
  },
  cart_tem_area: {
    id: 'cart_tem_area',
    name: 'Cartografía Temática (Área)',
    shortName: 'Cart. Tem. (Área)',
    colorIndex: 5,
    aliases: ['Cartografía Área'],
  },
  catastro: {
    id: 'catastro',
    name: 'Catastro',
    shortName: 'Catastro',
    colorIndex: 4,
  },
  cts: {
    id: 'cts',
    name: 'Ciencia, Tecnología y Sociedad',
    shortName: 'CTS',
    colorIndex: 0,
    aliases: ['CTS', 'Ciencia Tecnología Sociedad'],
  },
  cts_area: {
    id: 'cts_area',
    name: 'Ciencia, Tecnología y Sociedad (Área)',
    shortName: 'CTS (Área)',
    colorIndex: 3,
    aliases: ['CTS Área'],
  },
  comercializ: {
    id: 'comercializ',
    name: 'Comercialización',
    shortName: 'Comercialización',
    colorIndex: 2,
    aliases: ['Marketing'],
  },
  compl_arq: {
    id: 'compl_arq',
    name: 'Complementos de Arquitectura de Computadoras',
    shortName: 'Compl. Arq. Comp.',
    colorIndex: 6,
    aliases: ['CAC', 'Complementos Arqui'],
  },
  end_calidad: {
    id: 'end_calidad',
    name: 'Control de Calidad mediante Ensayos No Destructivos',
    shortName: 'Ensayos No Destr.',
    colorIndex: 7,
    aliases: ['END', 'Ensayos No Destructivos'],
  },
  coord_geod: {
    id: 'coord_geod',
    name: 'Coordenadas y Sistemas de Referencia en Geodesia',
    shortName: 'Coord. Geodesia',
    colorIndex: 2,
    aliases: ['CSRG', 'Geodesia'],
  },
  costos_gral: {
    id: 'costos_gral',
    name: 'Costos',
    shortName: 'Costos',
    colorIndex: 2,
  },
  dis_catast: {
    id: 'dis_catast',
    name: 'Diseño Catastral',
    shortName: 'Diseño Catastral',
    colorIndex: 7,
    aliases: ['Catastral'],
  },
  red_cond_san: {
    id: 'red_cond_san',
    name: 'Diseño de Redes de Conducción en Ingeniería Sanitaria',
    shortName: 'Redes Cond. San.',
    colorIndex: 7,
    aliases: ['DRCIS', 'Redes Sanitaria'],
  },
  dis_hidrol: {
    id: 'dis_hidrol',
    name: 'Diseño Hidrológico',
    shortName: 'Diseño Hidrológico',
    colorIndex: 4,
    aliases: ['Hidrología'],
  },
  redes_geod: {
    id: 'redes_geod',
    name: 'Diseño y Cálculo de Redes Geodésicas',
    shortName: 'Redes Geodésicas',
    colorIndex: 0,
    aliases: ['DCRG', 'Geodésicas'],
  },
  dis_mont_proc: {
    id: 'dis_mont_proc',
    name: 'Diseño y Montaje de las Industrias de Procesos',
    shortName: 'Diseño y Montaje',
    colorIndex: 7,
    aliases: ['DMIP', 'Montaje Procesos'],
  },
  economia: {
    id: 'economia',
    name: 'Economía',
    shortName: 'Economía',
    colorIndex: 2,
    aliases: ['Econ'],
  },
  economia_area: {
    id: 'economia_area',
    name: 'Economía (Área)',
    shortName: 'Economía (Área)',
    colorIndex: 4,
    aliases: ['Econ Área'],
  },
  ej_ing_san: {
    id: 'ej_ing_san',
    name: 'Ejercicios de Ingeniería Sanitaria',
    shortName: 'Ej. Ing. Sanitaria',
    colorIndex: 3,
    aliases: ['EIS', 'Ejercicios Sanitaria'],
  },
  elem_amb: {
    id: 'elem_amb',
    name: 'Elementos de Ingeniería Ambiental',
    shortName: 'Elem. Ing. Amb.',
    colorIndex: 1,
    aliases: ['EIA', 'Ambiental'],
  },
  elem_nav: {
    id: 'elem_nav',
    name: 'Elementos de Navegación',
    shortName: 'Elem. Navegación',
    colorIndex: 1,
    aliases: ['Navegación'],
  },
  elem_topo: {
    id: 'elem_topo',
    name: 'Elementos de Topografía',
    shortName: 'Elem. Topografía',
    colorIndex: 3,
    aliases: ['Topografía'],
  },
  ensayos_mt: {
    id: 'ensayos_mt',
    name: 'Ensayos Eléctricos y Equipos de Media Tensión',
    shortName: 'Ensayos Elec. MT',
    colorIndex: 6,
    aliases: ['EEEMT', 'Media Tensión'],
  },
  est_buques: {
    id: 'est_buques',
    name: 'Estructuras de Buques',
    shortName: 'Estruct. Buques',
    colorIndex: 0,
    aliases: ['Buques', 'Naval'],
  },
  est_madera1: {
    id: 'est_madera1',
    name: 'Estructuras de Madera 1',
    shortName: 'Estruct. Madera 1',
    colorIndex: 5,
    aliases: ['Madera 1'],
  },
  fotogram: {
    id: 'fotogram',
    name: 'Fotogrametría',
    shortName: 'Fotogrametría',
    colorIndex: 6,
  },
  salud_amb: {
    id: 'salud_amb',
    name: 'Fundamentos de Ingeniería y Salud Ambiental',
    shortName: 'Salud Ambiental',
    colorIndex: 2,
    aliases: ['FISA', 'Salud Ambiental'],
  },
  combinatoria: {
    id: 'combinatoria',
    name: 'Fundamentos de la Combinatoria',
    shortName: 'Combinatoria',
    colorIndex: 7,
    aliases: ['FC'],
  },
  robotica_ind: {
    id: 'robotica_ind',
    name: 'Fundamentos de Robótica Industrial',
    shortName: 'Robótica Ind.',
    colorIndex: 4,
    aliases: ['FRI', 'Robótica'],
  },
  gen_elec: {
    id: 'gen_elec',
    name: 'Generación de Energía Eléctrica',
    shortName: 'Gen. Energía Eléc.',
    colorIndex: 4,
    aliases: ['GEE', 'Generación Eléctrica'],
  },
  geodesia2: {
    id: 'geodesia2',
    name: 'Geodesia 2',
    shortName: 'Geodesia 2',
    colorIndex: 6,
  },
  geod_astr: {
    id: 'geod_astr',
    name: 'Geodesia Astronómica',
    shortName: 'Geodesia Astron.',
    colorIndex: 1,
    aliases: ['Astronómica'],
  },
  geod_fis: {
    id: 'geod_fis',
    name: 'Geodesia Física',
    shortName: 'Geodesia Física',
    colorIndex: 1,
  },
  geod_geom: {
    id: 'geod_geom',
    name: 'Geodesia Geométrica',
    shortName: 'Geodesia Geom.',
    colorIndex: 7,
  },
  geod_sat: {
    id: 'geod_sat',
    name: 'Geodesia Satelital',
    shortName: 'Geodesia Satelital',
    colorIndex: 0,
    aliases: ['GPS', 'GNSS'],
  },
  geoestad: {
    id: 'geoestad',
    name: 'Geoestadística Aplicada',
    shortName: 'Geoestadística',
    colorIndex: 0,
  },
  gest_cal_amb: {
    id: 'gest_cal_amb',
    name: 'Gestión de Calidad Ambiental',
    shortName: 'Calidad Ambiental',
    colorIndex: 4,
    aliases: ['GCA'],
  },
  gest_cal_aguas: {
    id: 'gest_cal_aguas',
    name: 'Gestión de Calidad de Aguas',
    shortName: 'Gest. Cal. Aguas',
    colorIndex: 6,
    aliases: ['GCDA', 'Calidad de Aguas'],
  },
  gest_mant: {
    id: 'gest_mant',
    name: 'Gestión de Mantenimiento',
    shortName: 'Mantenimiento',
    colorIndex: 4,
    aliases: ['GM'],
  },
  herr_mod: {
    id: 'herr_mod',
    name: 'Herramientas de Modelización y Análisis',
    shortName: 'Herr. Modeliz.',
    colorIndex: 7,
    aliases: ['HMA', 'Modelización'],
  },
  hidr_fluv: {
    id: 'hidr_fluv',
    name: 'Hidráulica Fluvial y Marítima',
    shortName: 'Hidr. Fluvial',
    colorIndex: 3,
    aliases: ['HFM', 'Hidráulica'],
  },
  hidrodin_nav: {
    id: 'hidrodin_nav',
    name: 'Hidrodinámica Naval',
    shortName: 'Hidrodin. Naval',
    colorIndex: 0,
    aliases: ['Naval'],
  },
  hidrol_av2: {
    id: 'hidrol_av2',
    name: 'Hidrología Avanzada 2',
    shortName: 'Hidrología Av. 2',
    colorIndex: 6,
    aliases: ['HA2', 'Hidrología Avanzada II'],
  },
  hidrol_hidr: {
    id: 'hidrol_hidr',
    name: 'Hidrología e Hidráulica Aplicadas',
    shortName: 'Hidrol. e Hidr.',
    colorIndex: 3,
    aliases: ['HHA'],
  },
  horm2: {
    id: 'horm2',
    name: 'Hormigón Estructural 2',
    shortName: 'Hormigón 2',
    colorIndex: 5,
    aliases: ['H2', 'Hormigón 2'],
  },
  horm3: {
    id: 'horm3',
    name: 'Hormigón Estructural 3',
    shortName: 'Hormigón 3',
    colorIndex: 7,
    aliases: ['H3', 'Hormigón 3'],
  },
  proc_electroq: {
    id: 'proc_electroq',
    name: 'Ingeniería de los Procesos Electroquímicos',
    shortName: 'Proc. Electroquím.',
    colorIndex: 3,
    aliases: ['IPE', 'Electroquímicos'],
  },
  ing_legal: {
    id: 'ing_legal',
    name: 'Ingeniería Legal',
    shortName: 'Ingeniería Legal',
    colorIndex: 4,
    aliases: ['Legal'],
  },
  intro_const: {
    id: 'intro_const',
    name: 'Introducción a la Construcción',
    shortName: 'Intro. Constr.',
    colorIndex: 0,
    aliases: ['Construcción'],
  },
  corr_horm: {
    id: 'corr_horm',
    name: 'Introducción a la Corrosión del Hormigón Armado',
    shortName: 'Corr. Hormigón',
    colorIndex: 2,
    aliases: ['ICHA', 'Corrosión Hormigón'],
  },
  eval_inf_geo: {
    id: 'eval_inf_geo',
    name: 'Introducción a la Evaluación de la Calidad de la Información Geográfica',
    shortName: 'Eval. Inf. Geog.',
    colorIndex: 3,
    aliases: ['IECIG', 'Calidad Geográfica'],
  },
  eval_inf_geo_area: {
    id: 'eval_inf_geo_area',
    name: 'Introducción a la Evaluación de la Calidad de la Información Geográfica (Área)',
    shortName: 'Eval. Geog. (Área)',
    colorIndex: 4,
    aliases: ['IECIG Área'],
  },
  eval_gest_amb: {
    id: 'eval_gest_amb',
    name: 'Introducción a la Evaluación y Gestión Ambiental',
    shortName: 'Eval. Gest. Amb.',
    colorIndex: 3,
    aliases: ['IEGA', 'Gestión Ambiental'],
  },
  fis_mod: {
    id: 'fis_mod',
    name: 'Introducción a la Física Moderna',
    shortName: 'Física Moderna',
    colorIndex: 6,
    aliases: ['IFM', 'Física Moderna'],
  },
  intro_naval: {
    id: 'intro_naval',
    name: 'Introducción a la Ingeniería Naval',
    shortName: 'Intro. Ing. Naval',
    colorIndex: 5,
    aliases: ['IIN', 'Naval'],
  },
  soldadura: {
    id: 'soldadura',
    name: 'Introducción a la Soldadura',
    shortName: 'Soldadura',
    colorIndex: 2,
    aliases: ['IS'],
  },
  prot_sep: {
    id: 'prot_sep',
    name: 'Introducción a los Sistemas de Protección de Sistemas Eléctricos de Potencia',
    shortName: 'Prot. Sist. Pot.',
    colorIndex: 7,
    aliases: ['ISPSEP', 'Protecciones Eléctricas'],
  },
  anal_rural: {
    id: 'anal_rural',
    name: 'Introducción al Análisis Rural',
    shortName: 'Análisis Rural',
    colorIndex: 5,
    aliases: ['IAR'],
  },
  intro_der: {
    id: 'intro_der',
    name: 'Introducción al Derecho',
    shortName: 'Intro. Derecho',
    colorIndex: 2,
    aliases: ['Derecho'],
  },
  sist_clim: {
    id: 'sist_clim',
    name: 'Introducción al Sistema Climático',
    shortName: 'Sistema Climático',
    colorIndex: 1,
    aliases: ['ISC', 'Clima'],
  },
  lab_mod_met: {
    id: 'lab_mod_met',
    name: 'Laboratorio de Modelado de Procesos Térmicos Metalúrgicos',
    shortName: 'Lab. Proc. Metal.',
    colorIndex: 5,
    aliases: ['LMPTM', 'Metalúrgicos'],
  },
  lab_horm: {
    id: 'lab_horm',
    name: 'Laboratorio de Tecnología del Hormigón',
    shortName: 'Lab. Hormigón',
    colorIndex: 3,
    aliases: ['LTH'],
  },
  leg_terr: {
    id: 'leg_terr',
    name: 'Legislación Territorial',
    shortName: 'Leg. Territorial',
    colorIndex: 7,
    aliases: ['LT'],
  },
  leg_rel_ind: {
    id: 'leg_rel_ind',
    name: 'Legislación y Relaciones Industriales',
    shortName: 'Leg. y Rel. Ind.',
    colorIndex: 0,
    aliases: ['LRI'],
  },
  mamposteria: {
    id: 'mamposteria',
    name: 'Mampostería Estructural',
    shortName: 'Mampostería',
    colorIndex: 5,
    aliases: ['ME'],
  },
  mant_buques: {
    id: 'mant_buques',
    name: 'Mantenimiento de Buques',
    shortName: 'Mant. Buques',
    colorIndex: 0,
    aliases: ['Buques', 'Naval'],
  },
  manuf_mec: {
    id: 'manuf_mec',
    name: 'Manufactura Mecánica',
    shortName: 'Manuf. Mecánica',
    colorIndex: 7,
    aliases: ['MM'],
  },
  maq_naval: {
    id: 'maq_naval',
    name: 'Maquinaria Naval',
    shortName: 'Maquinaria Naval',
    colorIndex: 1,
    aliases: ['Naval'],
  },
  med_elec_proc: {
    id: 'med_elec_proc',
    name: 'Medidas Eléctricas en Ingeniería de Procesos',
    shortName: 'Med. Eléc. Proc.',
    colorIndex: 0,
    aliases: ['MEIP'],
  },
  meteo_din: {
    id: 'meteo_din',
    name: 'Meteorología Dinámica y Sinóptica',
    shortName: 'Meteorología Din.',
    colorIndex: 0,
    aliases: ['MDS', 'Meteorología'],
  },
  taller_amb1: {
    id: 'taller_amb1',
    name: 'Módulo Taller Extensión Ingeniería Ambiental 1',
    shortName: 'Taller Amb. 1',
    colorIndex: 0,
    aliases: ['MTEIA 1', 'Extensión Ambiental 1'],
  },
  taller_amb2: {
    id: 'taller_amb2',
    name: 'Módulo Taller Extensión Ingeniería Ambiental 2',
    shortName: 'Taller Amb. 2',
    colorIndex: 7,
    aliases: ['MTEIA 2', 'Extensión Ambiental 2'],
  },
  obras_hidr: {
    id: 'obras_hidr',
    name: 'Obras Hidráulicas',
    shortName: 'Obras Hidráulicas',
    colorIndex: 4,
    aliases: ['OH'],
  },
  optica: {
    id: 'optica',
    name: 'Óptica',
    shortName: 'Óptica',
    colorIndex: 0,
    aliases: ['Optica'],
  },
  ord_terr1: {
    id: 'ord_terr1',
    name: 'Ordenamiento Territorial 1',
    shortName: 'Ord. Territ. 1',
    colorIndex: 3,
    aliases: ['OT1'],
  },
  ord_terr2: {
    id: 'ord_terr2',
    name: 'Ordenamiento Territorial 2',
    shortName: 'Ord. Territ. 2',
    colorIndex: 0,
    aliases: ['OT2'],
  },
  potab_aguas: {
    id: 'potab_aguas',
    name: 'Potabilización de Aguas',
    shortName: 'Potab. de Aguas',
    colorIndex: 5,
    aliases: ['Potabilización'],
  },
  prac_agpi: {
    id: 'prac_agpi',
    name: 'Práctica de Administración para Ingenieros',
    shortName: 'Prác. Admin. Ing.',
    colorIndex: 3,
    aliases: ['PAI', 'Práctica AGPI'],
  },
  prac_topo1: {
    id: 'prac_topo1',
    name: 'Práctica Topográfica 1',
    shortName: 'Prác. Topog. 1',
    colorIndex: 2,
    aliases: ['PT1', 'Topográfica 1'],
  },
  prac_topo2: {
    id: 'prac_topo2',
    name: 'Práctica Topográfica 2',
    shortName: 'Prác. Topog. 2',
    colorIndex: 1,
    aliases: ['PT2', 'Topográfica 2'],
  },
  proc_viales: {
    id: 'proc_viales',
    name: 'Procedimientos Constructivos de Obras Viales y Suelo',
    shortName: 'Proc. Obras Viales',
    colorIndex: 0,
    aliases: ['PCOVS', 'Obras Viales'],
  },
  proc_estruct: {
    id: 'proc_estruct',
    name: 'Procedimientos Constructivos para Estructuras',
    shortName: 'Proc. Estructuras',
    colorIndex: 1,
    aliases: ['PCE'],
  },
  proc_cuant: {
    id: 'proc_cuant',
    name: 'Procesamiento Cuántico de la Información',
    shortName: 'Proc. Cuántico',
    colorIndex: 3,
    aliases: ['PCI', 'Computación Cuántica'],
  },
  prod_cart: {
    id: 'prod_cart',
    name: 'Producción Cartográfica',
    shortName: 'Prod. Cartográfica',
    colorIndex: 7,
    aliases: ['Cartografía'],
  },
  prog_imp: {
    id: 'prog_imp',
    name: 'Programación Imperativa',
    shortName: 'Prog. Imperativa',
    colorIndex: 4,
    aliases: ['PI', 'Imperativa'],
  },
  prop_alim: {
    id: 'prop_alim',
    name: 'Propiedades Físicas de los Alimentos',
    shortName: 'Prop. Fís. Alim.',
    colorIndex: 5,
    aliases: ['PFA', 'Alimentos'],
  },
  proyecto: {
    id: 'proyecto',
    name: 'Proyecto',
    shortName: 'Proyecto',
    colorIndex: 2,
  },
  puentes: {
    id: 'puentes',
    name: 'Puentes',
    shortName: 'Puentes',
    colorIndex: 6,
  },
  red_acceso: {
    id: 'red_acceso',
    name: 'Red de Acceso',
    shortName: 'Red de Acceso',
    colorIndex: 5,
    aliases: ['RA'],
  },
  repr_graf_proc: {
    id: 'repr_graf_proc',
    name: 'Representación Gráfica para Industrias de Procesos',
    shortName: 'Repr. Gráf. Proc.',
    colorIndex: 6,
    aliases: ['RGIP'],
  },
  seg_const: {
    id: 'seg_const',
    name: 'Seguridad en la Construcción',
    shortName: 'Seg. Construcción',
    colorIndex: 7,
    aliases: ['SC'],
  },
  sist_cond_san: {
    id: 'sist_cond_san',
    name: 'Sistemas de Conducción en Ingeniería Sanitaria',
    shortName: 'Sist. Cond. San.',
    colorIndex: 4,
    aliases: ['SCIS'],
  },
  sig_av: {
    id: 'sig_av',
    name: 'Sistemas de Información Geográfica Avanzado',
    shortName: 'SIG Avanzado',
    colorIndex: 7,
    aliases: ['SIG', 'SIGA', 'GIS'],
  },
  sist_ref_geod: {
    id: 'sist_ref_geod',
    name: 'Sistemas de Referencia en Geodesia',
    shortName: 'Sist. Ref. Geod.',
    colorIndex: 4,
    aliases: ['SRG'],
  },
  taller_cal_geo: {
    id: 'taller_cal_geo',
    name: 'Taller de Calidad de Datos Geográficos',
    shortName: 'Taller Datos Geog.',
    colorIndex: 6,
    aliases: ['TCDG'],
  },
  taller_sig: {
    id: 'taller_sig',
    name: 'Taller de Datos Espaciales y Sistemas de Información Geográfica',
    shortName: 'Taller Datos SIG',
    colorIndex: 2,
    aliases: ['TDESIG', 'Taller SIG'],
  },
  taller_rcg_civil: {
    id: 'taller_rcg_civil',
    name: 'Taller de Representación y Comunicación Gráfica (Módulo Civil)',
    shortName: 'Taller RCG Civil',
    colorIndex: 6,
    aliases: ['TRCG', 'Módulo Civil'],
  },
  gases_comb: {
    id: 'gases_comb',
    name: 'Tecnología y Utilización de Gases Combustibles',
    shortName: 'Gases Combust.',
    colorIndex: 2,
    aliases: ['TUGC'],
  },
  teo_los_circ: {
    id: 'teo_los_circ',
    name: 'Teoría de los Circuitos',
    shortName: 'Teoría los Circ.',
    colorIndex: 6,
    aliases: ['TLC', 'Circuitos'],
  },
  teo_buque: {
    id: 'teo_buque',
    name: 'Teoría del Buque',
    shortName: 'Teoría del Buque',
    colorIndex: 1,
    aliases: ['Buque', 'Naval'],
  },
  teo_errores: {
    id: 'teo_errores',
    name: 'Teoría y Análisis de Errores',
    shortName: 'Teoría Errores',
    colorIndex: 0,
    aliases: ['TAE', 'Errores'],
  },
  topo_alt: {
    id: 'topo_alt',
    name: 'Topografía Altimétrica',
    shortName: 'Topog. Altimétrica',
    colorIndex: 6,
    aliases: ['Altimetría'],
  },
  topo_plan: {
    id: 'topo_plan',
    name: 'Topografía Planimétrica',
    shortName: 'Topog. Planimét.',
    colorIndex: 7,
    aliases: ['Planimetría'],
  },
  topometria: {
    id: 'topometria',
    name: 'Topometría',
    shortName: 'Topometría',
    colorIndex: 2,
  },
  transp_aereo: {
    id: 'transp_aereo',
    name: 'Transporte Aéreo',
    shortName: 'Transporte Aéreo',
    colorIndex: 7,
    aliases: ['Aéreo'],
  },
  transp_elec: {
    id: 'transp_elec',
    name: 'Transporte de Energía Eléctrica',
    shortName: 'Transp. Energía',
    colorIndex: 7,
    aliases: ['TEE'],
  },
  transp_ferr: {
    id: 'transp_ferr',
    name: 'Transporte Ferroviario',
    shortName: 'Transp. Ferrov.',
    colorIndex: 1,
    aliases: ['Ferroviario'],
  },
  transp_fluv: {
    id: 'transp_fluv',
    name: 'Transporte Fluvial y Marítimo',
    shortName: 'Transp. Fluvial',
    colorIndex: 4,
    aliases: ['Fluvial', 'Marítimo'],
  },
  transp_ind: {
    id: 'transp_ind',
    name: 'Transporte Industrial',
    shortName: 'Transp. Industrial',
    colorIndex: 0,
  },
  transp_carr: {
    id: 'transp_carr',
    name: 'Transporte por Carretera',
    shortName: 'Transp. Carretera',
    colorIndex: 1,
    aliases: ['Carretera'],
  },
  transp_urb: {
    id: 'transp_urb',
    name: 'Transporte Urbano',
    shortName: 'Transporte Urbano',
    colorIndex: 7,
    aliases: ['Urbano'],
  },
  trat_efluentes: {
    id: 'trat_efluentes',
    name: 'Tratamiento de Efluentes',
    shortName: 'Trat. Efluentes',
    colorIndex: 7,
    aliases: ['Efluentes'],
  },
  aguas_resid: {
    id: 'aguas_resid',
    name: 'Tratamiento y Valorización de Aguas Residuales',
    shortName: 'Aguas Residuales',
    colorIndex: 0,
    aliases: ['TVAR'],
  },
  res_solidos: {
    id: 'res_solidos',
    name: 'Tratamiento y Valorización de Residuos Sólidos',
    shortName: 'Residuos Sólidos',
    colorIndex: 2,
    aliases: ['TVRS'],
  },
} as const satisfies Record<string, CourseDefinition>;

export type CourseId = keyof typeof COURSES;

type DayMap = Record<number, readonly CourseId[]>;

function buildScheduleItems(days: DayMap): PerpetualCourseItem[] {
  const items: PerpetualCourseItem[] = [];

  const sortedDays = Object.keys(days)
    .map(Number)
    .sort((a, b) => a - b);

  for (const perpetualDay of sortedDays) {
    const seenInDay = new Set<CourseId>();
    const courseIds = days[perpetualDay];
    for (const id of courseIds) {
      if (seenInDay.has(id)) {
        continue;
      }
      seenInDay.add(id);
      const def: CourseDefinition = COURSES[id];
      items.push({
        id: def.id,
        name: def.name,
        shortName: def.shortName,
        perpetualDay,
        colorIndex: def.colorIndex,
        ...(def.aliases ? { aliases: [...def.aliases] } : {}),
        ...(def.code ? { code: def.code } : {}),
      });
    }
  }

  return items;
}

// ============================================================================
// PARCIALES — Propuesta Calendario Perpetuo FING 808/25
// ============================================================================

const PARCIALES_S1_P1_DAYS: DayMap = {
  1: ['gal2', 'antenas', 'mat_ens', 'cal_aguas', 'cien_mat', 'trans_cal2', 'tec_serv1', 'trat_efl'],
  2: ['gal1', 'calvec', 'electrotec', 'teoleng', 'horm1', 'est_acero', 'fen_trans', 'ing_bioq'],
  3: ['mi', 'reddat2', 'elec_pot', 'logica', 'elast', 'cmm1', 'met_trans', 'energia2', 'reac_q1', 'logistica'],
  4: ['cdiv', 'cdivv', 'pye', 'ingsoft', 'tec_horm', 'ctrl_ind'],
  5: ['subest', 'prog2', 'iop', 'electrotec1', 'elem_maq', 'energia_ind'],
  6: ['quim_gen', 'med_elec', 'prog1', 'mec_est', 'energia1'],
  7: ['fis3', 'inst_ind', 'so', 'pat_est', 'adm_op'],
  8: ['redes_tel', 'sen_sist', 'md2', 'gest_cal', 'elem_fluidos', 'fis1', 'rrhh'],
  9: [
    'mecnewt',
    'red_elec',
    'elec_av2',
    'md1',
    'fis2',
    'mec_suelos',
    'maq_fl1',
    'intro_ing_ind',
    'termo_ap',
    'trans_cm2',
    'dis_proc_q',
  ],
  10: ['fvc', 'agpi'],
};

const PARCIALES_S1_P2_DAYS: DayMap = {
  1: ['gal2', 'progie', 'iop', 'cal_aguas', 'met_trans', 'reac_q1', 'trat_efl'],
  2: ['gal1', 'pye', 'red_elec', 'com_dig', 'electrotec1'],
  3: ['microproc', 'redes_tel', 'progfunc', 'mat_ens', 'horm1', 'energia1', 'energia2'],
  4: ['mi', 'calvec', 'prog4', 'logistica', 'din_ctrl_proc'],
  5: ['cdivv', 'cdiv', 'inst_ind', 'antenas', 'pat_est', 'cmm1', 'elem_maq', 'termo_ap'],
  6: ['elec_fund', 'elec_av2', 'subest', 'elast', 'adm_op', 'prev_riesgos', 'agpi'],
  7: ['mecnewt', 'elec_pot', 'md2', 'teoleng', 'proglog', 'mec_suelos', 'trans_cal2', 'gest_cal'],
  8: ['md1', 'sen_sist', 'reddat2', 'trans_cm2'],
  9: ['fis1', 'cien_mat', 'rrhh'],
  10: ['fis2', 'med_elec', 'prog2', 'so', 'mec_est', 'ctrl_ind', 'ing_bioq'],
  11: ['prog1', 'quim_gen', 'elem_fluidos', 'mci', 'plan_estrat', 'tec_serv1'],
  12: ['fis3', 'ingsoft', 'tec_horm', 'maq_fl1', 'fen_trans', 'electrotec', 'logica'],
};

const PARCIALES_S2_P1_DAYS: DayMap = {
  1: ['gal1', 'ecudif', 'cmm2', 'intro_ing_bioq'],
  2: ['gal2', 'sist_ctrl', 'prog3', 'ing_san', 'costos', 'ing_amb_proc'],
  3: ['fis1', 'teo_circ', 'fis3', 'comp1', 'gen_vapor', 'tiempos_met'],
  4: [
    'vibondas',
    'faa',
    'dis_med',
    'inst_elec',
    'md1',
    'md2',
    'redes',
    'res_mat2',
    'electrotec2',
    'reac_q2',
    'cel_papel',
  ],
  5: ['fis2', 'maq_elec', 'arq', 'res_mat1', 'transporte', 'fisterm', 'oleo_neum', 'fluidodin'],
  6: [
    'mecnewt',
    'reddat1',
    'sen_al',
    'prog2',
    'geologia',
    'trans_cal1',
    'refrig',
    'plan_estrat',
    'intro_proc',
    'hig_alim',
    'tec_serv2',
  ],
  7: ['pye', 'ing_clin', 'prog1', 'ctrl_cal'],
  8: [
    'cdiv',
    'mi',
    'electro',
    'bd',
    'met_comp_est',
    'mec_fluidos',
    'din_maq_vib',
    'trans_cm1',
    'din_ctrl_proc',
    'energia_ind',
  ],
  9: ['cdivv', 'ing_biom', 'met_fis', 'calvec', 'metnum', 'mec_ap'],
};

const PARCIALES_S2_P2_DAYS: DayMap = {
  1: ['gal2', 'ecudif', 'faa', 'cmm2', 'intro_ing_bioq'],
  2: ['gal1', 'pye'],
  3: ['reddat1', 'elec_av1', 'pln', 'ing_san', 'met_fis', 'ctrl_cal', 'fluidodin'],
  4: ['fis2', 'dislog', 'md1', 'arq', 'maq_fl2', 'reac_q2'],
  5: ['fisterm', 'sen_al', 'fis1', 'dis_med', 'redes', 'res_mat1', 'teo_rest'],
  6: [
    'electro',
    'md2',
    'res_mat2',
    'electrotec2',
    'din_maq',
    'gen_vapor',
    'intro_proc',
    'din_ctrl_proc',
    'hig_alim',
  ],
  7: ['cdivv', 'maq_elec', 'ing_clin', 'prog3', 'progfunc', 'transporte', 'costos', 'trans_cm1'],
  8: ['mi', 'cdiv', 'calvec'],
  9: ['teo_circ', 'metnum', 'ing_biom', 'geologia', 'trans_cal1', 'oleo_neum', 'tiempos_met', 'mec_ap'],
  10: ['prog1', 'bd', 'comp1', 'met_comp_est', 'cel_papel'],
  11: ['mecnewt', 'mec_fluidos', 'inst_elec', 'prog2'],
  12: ['sist_ctrl', 'fis3', 'vibondas', 'refrig', 'tec_serv2'],
};

// ============================================================================
// EXÁMENES — Calendario Perpetuo Oficial de Bedelía FING
// ============================================================================

const EXAMENES_FEBRERO_DAYS: DayMap = {
  1: ['agpi', 'elem_topo', 'gest_cal_aguas', 'gest_mant', 'eval_gest_amb'],
  2: ['costos_gral', 'hidrodin_nav', 'leg_terr', 'potab_aguas', 'proc_viales', 'reddat1', 'taller_rcg_civil'],
  3: ['geod_sat', 'ing_legal', 'anal_rural', 'intro_der', 'leg_rel_ind', 'med_elec_proc', 'ord_terr1', 'pye', 'puentes', 'red_acceso', 'transp_urb', 'trat_efluentes'],
  4: ['ap_alg_lin', 'aval1', 'aval2', 'aval3', 'caminos1', 'cart_mat', 'catastro', 'cts', 'cts_area', 'com_dig', 'elem_nav', 'intro_naval', 'ing_san', 'ctrl_ind', 'sist_clim', 'maq_naval', 'pat_est', 'sist_cond_san', 'teo_circ', 'teoleng'],
  5: ['gal2', 'prop_alim', 'lab_mod_met', 'aguas_resid'],
  6: ['agrim_leg1', 'agrim_leg2', 'agrim_leg3', 'agrim_leg4', 'asp_redes', 'caminos2', 'comercializ', 'est_buques', 'combinatoria', 'geod_astr', 'geod_fis', 'rrhh', 'reac_q1', 'proc_electroq', 'inst_elec', 'transporte', 'md1', 'met_fis', 'redes', 'termo_ap', 'transp_fluv'],
  7: ['salud_amb', 'horm3', 'manuf_mec', 'metnum', 'quim_gen', 'proc_estruct', 'subest', 'topo_alt'],
  8: ['alist_naval', 'red_cond_san', 'electrotec1', 'energia2', 'gen_elec', 'hidrol_hidr', 'eval_inf_geo', 'eval_inf_geo_area', 'prev_riesgos', 'lab_horm', 'met_comp_est', 'prog2', 'red_elec', 'tec_serv2', 'topo_plan', 'transp_ind', 'transp_carr'],
  9: ['calvec', 'din_maq_vib', 'electrotec', 'electrotec2', 'est_acero', 'fluidodin', 'gen_vapor', 'gest_cal_amb', 'herr_mod', 'hidr_fluv', 'corr_horm', 'prog3', 'tiempos_met'],
  10: ['calc_ajuste', 'coord_geod', 'dis_proc_q', 'dislog', 'elec_av1', 'ensayos_mt', 'gest_cal', 'horm2', 'intro_const', 'microproc', 'mant_buques', 'maq_elec', 'maq_fl1', 'maq_fl2', 'obras_hidr', 'optica', 'prac_topo1', 'prac_topo2', 'prog4', 'sist_ref_geod', 'teo_errores'],
  11: ['redes_geod', 'fisterm', 'geod_geom', 'hig_alim', 'md2', 'prod_cart', 'sig_av', 'redes_tel'],
  12: ['adm_op', 'bd_ing', 'end_calidad', 'electro', 'fis1', 'bd', 'mec_ap', 'mec_fluidos', 'mec_est', 'sist_ctrl', 'taller_cal_geo'],
  13: ['dis_hidrol', 'est_madera1', 'fis2', 'cien_mat', 'intro_proc', 'logica', 'mat_ens', 'taller_amb1', 'taller_amb2', 'sen_sist', 'oleo_neum', 'topometria', 'transp_elec'],
  14: ['antenas', 'cart_tem', 'cart_tem_area', 'comp1', 'logistica', 'cel_papel', 'inst_ind', 'med_elec', 'proc_cuant', 'tec_horm', 'teo_buque', 'transp_ferr'],
  15: ['arq', 'compl_arq', 'dis_catast', 'hidrol_av2', 'reac_q2', 'mamposteria', 'mecnewt', 'proyecto', 'trans_cal1', 'trans_cal2', 'transp_aereo'],
  16: ['cdiv', 'costos', 'elem_amb', 'elem_fluidos', 'fen_trans', 'fvc', 'horm1', 'fis_mod', 'soldadura', 'mi', 'seg_const', 'res_solidos', 'vibondas'],
  17: ['cdivv', 'geodesia2', 'iop', 'meteo_din', 'ing_legal', 'intro_der'],
  18: ['ctrl_cal', 'elem_maq', 'reddat2', 'gases_comb', 'trans_cm2', 'costos_gral', 'hidrodin_nav', 'intro_naval', 'lab_horm', 'maq_naval', 'potab_aguas', 'transp_ferr'],
  19: ['cmm1', 'elec_av2', 'elec_fund', 'ing_amb_proc', 'mec_suelos', 'prac_agpi', 'prog_imp', 'prog1', 'res_mat1', 'res_mat2', 'taller_sig', 'eval_gest_amb', 'leg_terr', 'proc_viales', 'transp_carr'],
  20: ['dis_mont_proc', 'economia', 'economia_area', 'elast', 'elec_pot', 'fis3', 'fotogram', 'robotica_ind', 'geoestad', 'ing_bioq', 'plan_estrat', 'refrig', 'caminos1', 'intro_const', 'transp_fluv'],
  21: ['perc_remota', 'cmm2', 'ej_ing_san', 'ecudif', 'prot_sep', 'mci', 'repr_graf_proc', 'so', 'tec_serv1', 'caminos2', 'elem_nav', 'elem_topo', 'gest_cal_aguas', 'horm3', 'prac_topo1', 'prac_topo2'],
  22: ['energia1', 'geologia', 'gal1', 'intro_ing_bioq', 'ord_terr2', 'sen_al', 'trans_cm1', 'agrim_leg4', 'aval3', 'dis_catast', 'gest_cal_amb', 'red_acceso', 'topo_plan', 'transp_urb'],
  23: ['alist_naval', 'calc_ajuste', 'est_buques', 'gest_mant', 'leg_rel_ind', 'ord_terr1', 'teo_errores'],
  24: ['salud_amb', 'geod_fis', 'horm2', 'corr_horm', 'topo_alt'],
  25: ['cart_mat', 'mamposteria', 'obras_hidr', 'puentes', 'seg_const'],
  26: ['est_madera1', 'hidrol_av2', 'pat_est', 'transp_aereo'],
  27: ['redes_geod', 'hidrol_hidr', 'proc_estruct', 'sist_cond_san', 'taller_cal_geo', 'teo_buque', 'topometria', 'trat_efluentes'],
};

const EXAMENES_JULIO_DAYS: DayMap = {
  1: ['agrim_leg2', 'cart_tem', 'cart_tem_area', 'catastro', 'elem_amb', 'gest_cal_amb', 'intro_naval', 'transporte', 'leg_rel_ind', 'met_fis', 'taller_amb1', 'puentes', 'reddat1', 'refrig', 'tec_serv2', 'transp_elec'],
  2: ['comercializ', 'geologia', 'herr_mod', 'intro_proc', 'metnum'],
  3: ['bd_ing', 'caminos2', 'cmm2', 'red_cond_san', 'dis_mont_proc', 'elem_topo', 'bd', 'inst_elec', 'eval_inf_geo', 'eval_inf_geo_area', 'maq_naval', 'med_elec_proc', 'prac_topo2', 'prog3', 'repr_graf_proc', 'taller_cal_geo', 'trans_cm1', 'trat_efluentes'],
  4: ['aval3', 'elem_nav', 'ensayos_mt', 'fotogram', 'fvc', 'gest_mant', 'intro_ing_bioq', 'prac_agpi', 'taller_rcg_civil', 'vibondas'],
  5: ['comp1', 'ctrl_cal', 'est_buques', 'cel_papel', 'geod_astr', 'gal1', 'gal2', 'ing_amb_proc', 'corr_horm', 'eval_gest_amb', 'ing_san', 'iop', 'meteo_din', 'sen_al', 'taller_sig', 'teo_circ', 'transp_aereo'],
  6: ['ap_alg_lin', 'economia', 'economia_area', 'electrotec1', 'salud_amb', 'gen_vapor', 'sist_clim', 'mat_ens', 'pye', 'proc_viales', 'prod_cart', 'red_elec', 'gases_comb', 'topo_alt', 'transp_fluv', 'aguas_resid'],
  7: ['alist_naval', 'redes_geod', 'energia1', 'reac_q2', 'ecudif'],
  8: ['agrim_leg4', 'aval1', 'aval2', 'cart_mat', 'cts', 'cts_area', 'com_dig', 'dis_catast', 'logistica', 'energia2', 'gest_cal_aguas', 'proc_electroq', 'ing_legal', 'prot_sep', 'intro_der', 'lab_mod_met', 'proyecto', 'oleo_neum', 'teo_buque', 'transp_carr'],
  9: ['cdivv', 'caminos1', 'cmm1', 'elec_fund', 'elem_maq', 'fisterm', 'robotica_ind', 'hidrodin_nav', 'mec_ap', 'met_comp_est', 'plan_estrat', 'proc_estruct', 'prog4', 'sist_cond_san', 'sig_av', 'termo_ap'],
  10: ['arq', 'cdiv', 'calvec', 'perc_remota', 'compl_arq', 'coord_geod', 'dis_proc_q', 'elec_pot', 'geod_fis', 'horm3', 'lab_horm', 'mant_buques', 'manuf_mec', 'mi', 'ord_terr1', 'red_acceso', 'res_mat1', 'sist_ref_geod', 'sist_ctrl', 'tec_horm', 'tec_serv1', 'transp_urb'],
  11: ['antenas', 'elast', 'elec_av2', 'fluidodin', 'horm2', 'cien_mat', 'mec_suelos', 'ord_terr2', 'prac_topo1', 'prog2', 'subest', 'redes_tel', 'teoleng', 'trans_cal2'],
  12: ['agpi', 'agrim_leg1', 'agrim_leg3', 'din_maq_vib', 'dislog', 'ej_ing_san', 'est_madera1', 'fen_trans', 'combinatoria', 'gest_cal', 'hidrol_hidr', 'fis_mod', 'microproc', 'anal_rural', 'leg_terr', 'md1', 'mec_est', 'obras_hidr', 'quim_gen', 'topo_plan', 'topometria', 'trans_cal1', 'transp_ind', 'res_solidos'],
  13: ['asp_redes', 'end_calidad', 'costos_gral', 'elec_av1', 'hidr_fluv', 'prev_riesgos', 'maq_elec', 'md2', 'mecnewt', 'prop_alim', 'redes', 'reddat2'],
  14: ['costos', 'est_acero', 'fis1', 'fis2', 'gen_elec', 'geodesia2', 'geod_geom', 'geod_sat', 'reac_q1', 'ctrl_ind', 'taller_amb2', 'mci', 'potab_aguas', 'proc_cuant', 'res_mat2', 'seg_const', 'sen_sist', 'tiempos_met'],
  15: ['electro', 'elem_fluidos', 'geoestad', 'rrhh', 'hidrol_av2', 'horm1', 'inst_ind', 'soldadura', 'logica', 'mamposteria', 'mec_fluidos', 'med_elec', 'prog_imp', 'prog1', 'so', 'transp_ferr'],
  16: ['calc_ajuste', 'dis_hidrol', 'ing_bioq', 'intro_const', 'maq_fl1', 'maq_fl2', 'optica', 'pat_est', 'teo_errores'],
  17: ['adm_op', 'electrotec', 'electrotec2', 'fis3', 'hig_alim', 'trans_cm2'],
};

const EXAMENES_DICIEMBRE_DAYS: DayMap = {
  1: ['logistica', 'geod_fis', 'cien_mat', 'anal_rural', 'prog4', 'transp_aereo', 'transp_ind'],
  2: ['caminos1', 'fvc', 'gest_cal', 'gest_cal_amb', 'gest_mant', 'ing_amb_proc', 'reac_q1', 'intro_naval', 'lab_mod_met', 'leg_terr', 'logica', 'mci', 'taller_rcg_civil', 'topo_alt', 'transp_ferr'],
  3: ['antenas', 'cts', 'cts_area', 'electrotec1', 'elem_nav', 'proc_electroq', 'intro_const', 'fis_mod', 'prot_sep', 'ctrl_ind', 'meteo_din', 'optica', 'red_elec', 'sen_sist', 'gases_comb', 'teoleng', 'transp_urb'],
  4: ['caminos2', 'coord_geod', 'dis_hidrol', 'economia', 'economia_area', 'elec_fund', 'est_acero', 'fen_trans', 'salud_amb', 'geod_geom', 'horm1', 'manuf_mec', 'maq_naval', 'mat_ens', 'med_elec', 'proc_cuant', 'sist_ref_geod', 'taller_sig', 'redes_tel', 'transp_elec'],
  5: ['agpi', 'comercializ', 'elem_topo', 'fotogram', 'robotica_ind', 'eval_gest_amb', 'prac_topo2', 'quim_gen', 'reddat2', 'repr_graf_proc'],
  6: ['perc_remota', 'elast', 'elec_pot', 'energia1', 'gal1', 'gal2', 'hidrol_av2', 'ing_legal', 'iop', 'prev_riesgos', 'intro_der', 'lab_horm', 'mant_buques', 'met_comp_est', 'sen_al', 'tec_horm', 'aguas_resid'],
  7: ['adm_op', 'cart_tem', 'cart_tem_area', 'cmm2', 'redes_geod', 'ej_ing_san', 'elem_maq', 'energia2', 'fluidodin', 'geoestad', 'ing_bioq', 'inst_ind', 'intro_ing_bioq', 'mec_est', 'potab_aguas', 'pye', 'puentes', 'reddat1', 'taller_cal_geo', 'transp_carr'],
  8: ['asp_redes', 'calc_ajuste', 'cmm1', 'costos', 'dis_proc_q', 'elec_av1', 'elem_fluidos', 'combinatoria', 'gen_elec', 'geodesia2', 'hidr_fluv', 'ecudif', 'leg_rel_ind', 'maq_elec', 'md1', 'taller_amb1', 'taller_amb2', 'prod_cart', 'redes', 'tec_serv1', 'teo_buque', 'teo_errores', 'termo_ap'],
  9: ['ap_alg_lin', 'end_calidad', 'fis1', 'rrhh', 'prac_agpi', 'proc_estruct', 'prop_alim', 'res_mat1', 'trans_cal2', 'trans_cm2'],
  10: ['agrim_leg1', 'agrim_leg2', 'agrim_leg3', 'agrim_leg4', 'arq', 'compl_arq', 'red_cond_san', 'dislog', 'elem_amb', 'fis2', 'fisterm', 'hidrodin_nav', 'horm2', 'ing_san', 'microproc', 'sist_clim', 'md2', 'mec_fluidos', 'plan_estrat', 'res_solidos'],
  11: ['aval3', 'cdiv', 'dis_catast', 'elec_av2', 'ensayos_mt', 'herr_mod', 'reac_q2', 'maq_fl1', 'maq_fl2', 'mi', 'mecnewt', 'ord_terr1', 'red_acceso', 'topometria'],
  12: ['aval1', 'aval2', 'cdivv', 'cart_mat', 'catastro', 'est_buques', 'gen_vapor', 'gest_cal_aguas', 'hidrol_hidr', 'hig_alim', 'horm3', 'mec_suelos', 'soldadura', 'metnum', 'prac_topo1', 'trans_cal1'],
  13: ['bd_ing', 'calvec', 'bd', 'geod_sat', 'inst_elec', 'transporte', 'mec_ap', 'med_elec_proc', 'ord_terr2', 'proyecto', 'res_mat2', 'sist_ctrl', 'trat_efluentes'],
  14: ['alist_naval', 'comp1', 'din_maq_vib', 'dis_mont_proc', 'cel_papel', 'met_fis', 'pat_est', 'proc_viales', 'prog2', 'refrig', 'seg_const', 'sig_av', 'subest', 'teo_circ', 'teo_los_circ', 'tiempos_met', 'topo_plan'],
  15: ['ctrl_cal', 'costos_gral', 'geologia', 'intro_proc', 'prog_imp', 'prog1', 'tec_serv2', 'vibondas'],
  16: ['com_dig', 'electro', 'est_madera1', 'fis3', 'geod_astr', 'corr_horm', 'eval_inf_geo', 'eval_inf_geo_area', 'mamposteria', 'prog3', 'sist_cond_san', 'oleo_neum', 'trans_cm1', 'transp_fluv'],
  17: ['electrotec', 'electrotec2', 'obras_hidr', 'so'],
};

export const SCHEDULES: Record<ScheduleKey, ScheduleMetadata> = {
  'parciales-s1-p1': {
    key: 'parciales-s1-p1',
    title: '1er Semestre · 1er Parcial',
    subtitle: '10 días hábiles perpetuos',
    sourceLabel: 'Propuesta Calendario Perpetuo FING 808/25',
    isOfficialPerpetual: true,
    suggestedStartDate: '2026-04-27',
    suggestedHint: '27 abr 2026 (cruza 1° de Mayo)',
    items: buildScheduleItems(PARCIALES_S1_P1_DAYS),
  },
  'parciales-s1-p2': {
    key: 'parciales-s1-p2',
    title: '1er Semestre · 2do Parcial',
    subtitle: '12 días hábiles perpetuos',
    sourceLabel: 'Propuesta Calendario Perpetuo FING 808/25',
    isOfficialPerpetual: true,
    suggestedStartDate: '2026-06-15',
    suggestedHint: '15 jun 2026 (cruza 19 de Junio)',
    items: buildScheduleItems(PARCIALES_S1_P2_DAYS),
  },
  'parciales-s2-p1': {
    key: 'parciales-s2-p1',
    title: '2do Semestre · 1er Parcial',
    subtitle: '9 días hábiles perpetuos',
    sourceLabel: 'Propuesta Calendario Perpetuo FING 808/25',
    isOfficialPerpetual: true,
    suggestedStartDate: '2026-10-05',
    suggestedHint: '5 oct 2026 (cruza 12 de Octubre)',
    items: buildScheduleItems(PARCIALES_S2_P1_DAYS),
  },
  'parciales-s2-p2': {
    key: 'parciales-s2-p2',
    title: '2do Semestre · 2do Parcial',
    subtitle: '12 días hábiles perpetuos',
    sourceLabel: 'Propuesta Calendario Perpetuo FING 808/25',
    isOfficialPerpetual: true,
    suggestedStartDate: '2026-10-29',
    suggestedHint: '29 oct 2026 (cruza 2 de Noviembre)',
    items: buildScheduleItems(PARCIALES_S2_P2_DAYS),
  },
  'examenes-febrero': {
    key: 'examenes-febrero',
    title: 'Exámenes · Febrero',
    subtitle: '27 días hábiles perpetuos',
    sourceLabel: 'Calendario Perpetuo Bedelía FING',
    isOfficialPerpetual: true,
    suggestedStartDate: '2026-02-09',
    suggestedHint: '9 feb 2026',
    items: buildScheduleItems(EXAMENES_FEBRERO_DAYS),
  },
  'examenes-julio': {
    key: 'examenes-julio',
    title: 'Exámenes · Julio',
    subtitle: '17 días hábiles perpetuos',
    sourceLabel: 'Calendario Perpetuo Bedelía FING',
    isOfficialPerpetual: true,
    suggestedStartDate: '2026-07-13',
    suggestedHint: '13 jul 2026',
    items: buildScheduleItems(EXAMENES_JULIO_DAYS),
  },
  'examenes-diciembre': {
    key: 'examenes-diciembre',
    title: 'Exámenes · Diciembre',
    subtitle: '17 días hábiles perpetuos',
    sourceLabel: 'Calendario Perpetuo Bedelía FING',
    isOfficialPerpetual: true,
    suggestedStartDate: '2026-12-04',
    suggestedHint: '4 dic 2026',
    items: buildScheduleItems(EXAMENES_DICIEMBRE_DAYS),
  },
};

export function getCoursePalette(colorIndex: number): CoursePalette {
  const len = COURSE_PALETTES.length;
  const safeIndex = ((colorIndex % len) + len) % len;
  return COURSE_PALETTES[safeIndex];
}

export function getScheduleKey(
  mode: EvaluationMode,
  semester: Semester,
  partial: PartialNumber,
  examPeriod: ExamPeriod,
): ScheduleKey {
  if (mode === 'examenes') {
    return `examenes-${examPeriod}`;
  }
  return `parciales-s${semester}-p${partial}`;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Búsqueda insensible a mayúsculas y tildes sobre nombre, nombre corto, código y alias.
 * Soporta búsquedas de múltiples palabras (todas las palabras deben aparecer en alguno de los campos).
 */
export function matchesCourseQuery(course: PerpetualCourseItem, rawQuery: string): boolean {
  const normalizedQuery = normalizeSearchText(rawQuery);
  if (!normalizedQuery) {
    return true;
  }

  const haystack = normalizeSearchText(
    [course.name, course.shortName, course.code ?? '', ...(course.aliases ?? [])].join(' '),
  );

  const tokens = normalizedQuery.split(/\s+/);
  return tokens.every((token) => haystack.includes(token));
}
