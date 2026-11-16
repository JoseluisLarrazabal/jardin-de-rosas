// Un poema ya abierto no se edita, no se borra ni se reordena: solo se añaden al final.
export type Poem = { title?: string; lines: string[] }

// PROVISIONAL: textos de prueba, se reemplazan por los definitivos.
export const poems: Poem[] = [
  { title: 'Prueba uno', lines: ['Primera línea de prueba', 'segunda línea de prueba', '', 'otra estrofa de prueba'] },
  { title: 'Prueba dos', lines: ['Texto provisional dos', 'texto provisional dos, de nuevo'] },
  { title: 'Prueba tres', lines: ['Texto provisional tres', 'cierre provisional'] },
]
