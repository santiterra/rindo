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
 *    - Los 3 períodos de Exámenes (Febrero, Agosto, Diciembre) contienen datos de ejemplo
 *      fácilmente reemplazables editando los arrays por día en `EXAMENES_*_DAYS`.
 *
 * Para mover una materia de día: cambiar su ID de un día a otro en la tabla correspondiente.
 * Para agregar una materia nueva: agregar su entrada en `COURSES` y referenciar su ID en el día.
 */

export type EvaluationMode = 'parciales' | 'examenes';
export type Semester = 1 | 2;
export type PartialNumber = 1 | 2;
export type ExamPeriod = 'febrero' | 'agosto' | 'diciembre';

export type ScheduleKey =
  | 'parciales-s1-p1'
  | 'parciales-s1-p2'
  | 'parciales-s2-p1'
  | 'parciales-s2-p2'
  | 'examenes-febrero'
  | 'examenes-agosto'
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
    bg: '#EBF5FF',
    bgHover: '#DFEEFF',
    accent: '#0A84FF',
    text: '#0B3A6E',
    subtext: '#2B5E99',
    ring: 'rgba(10, 132, 255, 0.28)',
  },
  {
    id: 'mint',
    bg: '#EAF9F1',
    bgHover: '#DCF4E7',
    accent: '#28B463',
    text: '#114A2B',
    subtext: '#2C6E49',
    ring: 'rgba(40, 180, 99, 0.28)',
  },
  {
    id: 'lavender',
    bg: '#F3EEFF',
    bgHover: '#E9E0FF',
    accent: '#8E5CF6',
    text: '#3D1E78',
    subtext: '#5E3DA0',
    ring: 'rgba(142, 92, 246, 0.28)',
  },
  {
    id: 'peach',
    bg: '#FFF2E8',
    bgHover: '#FFE7D6',
    accent: '#F97316',
    text: '#732D09',
    subtext: '#9B461A',
    ring: 'rgba(249, 115, 22, 0.28)',
  },
  {
    id: 'rose',
    bg: '#FFF0F4',
    bgHover: '#FFE2EA',
    accent: '#F43F6E',
    text: '#7A1634',
    subtext: '#A22E50',
    ring: 'rgba(244, 63, 110, 0.28)',
  },
  {
    id: 'aqua',
    bg: '#E8F8FA',
    bgHover: '#D8F2F5',
    accent: '#06A5B8',
    text: '#0C4A54',
    subtext: '#236B77',
    ring: 'rgba(6, 165, 184, 0.28)',
  },
  {
    id: 'butter',
    bg: '#FEF7E6',
    bgHover: '#FDEFD0',
    accent: '#D99100',
    text: '#664300',
    subtext: '#8C600A',
    ring: 'rgba(217, 145, 0, 0.28)',
  },
  {
    id: 'periwinkle',
    bg: '#EEF1FF',
    bgHover: '#E1E6FF',
    accent: '#5865F2',
    text: '#232B78',
    subtext: '#424DA3',
    ring: 'rgba(88, 101, 242, 0.28)',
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
} as const satisfies Record<string, CourseDefinition>;

export type CourseId = keyof typeof COURSES;

type DayMap = Record<number, readonly CourseId[]>;

function buildScheduleItems(days: DayMap): PerpetualCourseItem[] {
  const seen = new Set<CourseId>();
  const items: PerpetualCourseItem[] = [];

  const sortedDays = Object.keys(days)
    .map(Number)
    .sort((a, b) => a - b);

  for (const perpetualDay of sortedDays) {
    const courseIds = days[perpetualDay];
    for (const id of courseIds) {
      if (seen.has(id)) {
        continue;
      }
      seen.add(id);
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
// EXÁMENES — Datos de ejemplo editables con fechas de Bedelía
// ============================================================================

const EXAMENES_FEBRERO_DAYS: DayMap = {
  1: ['gal1', 'so', 'electro'],
  2: ['cdiv', 'arq', 'metnum'],
  3: ['prog1', 'fis2', 'iop'],
  4: ['gal2', 'bd', 'logica'],
  5: ['cdivv', 'prog3', 'fis3'],
  6: ['fis1', 'md1', 'ingsoft'],
  7: ['pye', 'prog2', 'dislog'],
  8: ['mi', 'redes', 'ecudif'],
  9: ['md2', 'prog4', 'calvec'],
  10: ['mecnewt', 'teoleng', 'progfunc'],
};

const EXAMENES_AGOSTO_DAYS: DayMap = {
  1: ['gal2', 'bd', 'mecnewt'],
  2: ['gal1', 'fis2', 'teoleng'],
  3: ['mi', 'prog2', 'electro'],
  4: ['cdiv', 'md1', 'ingsoft'],
  5: ['cdivv', 'so', 'ecudif'],
  6: ['prog1', 'fis3', 'iop'],
  7: ['fis1', 'arq', 'progfunc'],
  8: ['pye', 'redes', 'calvec'],
  9: ['md2', 'prog3', 'dislog'],
  10: ['prog4', 'metnum', 'logica'],
};

const EXAMENES_DICIEMBRE_DAYS: DayMap = {
  1: ['gal1', 'ecudif', 'prog4'],
  2: ['gal2', 'pye', 'so'],
  3: ['fis1', 'logica', 'redes'],
  4: ['cdiv', 'arq', 'iop'],
  5: ['fis2', 'md1', 'ingsoft'],
  6: ['cdivv', 'bd', 'electro'],
  7: ['prog1', 'dislog', 'calvec'],
  8: ['mi', 'prog3', 'metnum'],
  9: ['md2', 'fis3'],
  10: ['prog2', 'teoleng'],
  11: ['mecnewt', 'progfunc'],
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
    title: 'Exámenes · Período Febrero',
    subtitle: '10 días hábiles perpetuos',
    sourceLabel: 'Datos de ejemplo · Editable con Bedelía',
    isOfficialPerpetual: false,
    suggestedStartDate: '2026-02-09',
    suggestedHint: '9 feb 2026 (cruza Carnaval)',
    items: buildScheduleItems(EXAMENES_FEBRERO_DAYS),
  },
  'examenes-agosto': {
    key: 'examenes-agosto',
    title: 'Exámenes · Período Agosto',
    subtitle: '10 días hábiles perpetuos',
    sourceLabel: 'Datos de ejemplo · Editable con Bedelía',
    isOfficialPerpetual: false,
    suggestedStartDate: '2026-08-17',
    suggestedHint: '17 ago 2026 (cruza 25 de Agosto)',
    items: buildScheduleItems(EXAMENES_AGOSTO_DAYS),
  },
  'examenes-diciembre': {
    key: 'examenes-diciembre',
    title: 'Exámenes · Período Diciembre',
    subtitle: '11 días hábiles perpetuos',
    sourceLabel: 'Datos de ejemplo · Editable con Bedelía',
    isOfficialPerpetual: false,
    suggestedStartDate: '2026-12-14',
    suggestedHint: '14 dic 2026 (cruza 25 de Diciembre)',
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
