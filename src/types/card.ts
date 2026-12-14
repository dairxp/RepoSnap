export type CardFormat = 'horizontal' | 'cuadrado' | 'compacto'

export type CardStyle = 'oscuro' | 'formal' | 'elegante' | 'futurista'

export interface CardFormatOption {
  value: CardFormat
  label: string
  ratioLabel: string
  description: string
}

export interface CardStyleOption {
  value: CardStyle
  label: string
  backgroundColor: string
  accentColor: string
  description: string
}

export const CARD_FORMAT_OPTIONS: readonly CardFormatOption[] = [
  {
    value: 'horizontal',
    label: 'Horizontal (1200x630)',
    ratioLabel: 'Proporcion 1200x630',
    description: 'Distribucion dividida con informacion a la izquierda y estadisticas a la derecha.',
  },
  {
    value: 'cuadrado',
    label: 'Cuadrado (1080x1080)',
    ratioLabel: 'Proporcion 1080x1080',
    description: 'Elementos apilados y centrados con estadisticas en una fila inferior.',
  },
  {
    value: 'compacto',
    label: 'Compacto (Minimalista)',
    ratioLabel: 'Formato reducido',
    description: 'Diseno directo enfocado en nombre, descripcion y estrellas.',
  },
]

export const CARD_STYLE_OPTIONS: readonly CardStyleOption[] = [
  {
    value: 'oscuro',
    label: 'Oscuro',
    backgroundColor: '#0d1117',
    accentColor: '#007bff',
    description: 'Tema tecnico oscuro con alto contraste y acento azul solido.',
  },
  {
    value: 'formal',
    label: 'Formal',
    backgroundColor: '#ffffff',
    accentColor: '#007bff',
    description: 'Estilo corporativo claro sobre fondo blanco y bordes grises.',
  },
  {
    value: 'elegante',
    label: 'Elegante',
    backgroundColor: '#f8f5ef',
    accentColor: '#8f6732',
    description: 'Acabado editorial en marfil calido, grafito y acento bronce.',
  },
  {
    value: 'futurista',
    label: 'Futurista',
    backgroundColor: '#050914',
    accentColor: '#00d4ff',
    description: 'Estetica de telemetria en azul medianoche y cian electrico.',
  },
]
