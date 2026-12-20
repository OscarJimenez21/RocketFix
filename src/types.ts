/** Código de cada sección de la tienda (igual que en la tienda original) */
export type TiendaId = "pc" | "comp" | "per" | "con" | "tv" | "cel" | "tab" | "rel" | "aud" | "par" | "acc" | "mov";

/** Estado del equipo. La tienda original usa estos valores; un producto sin estado es "Nuevo". */
export type EstadoProducto = "Nuevo" | "CPO" | "Usado" | "Open box";

export interface Opcion {
  /** Nombre de la versión (ej.: "256 GB"). Vacío cuando el producto tiene un solo precio. */
  nombre: string;
  /** Precio de venta en pesos colombianos, sin decimales */
  precio: number;
}

export interface Producto {
  id: string;
  tienda: TiendaId;
  /** Tipo de producto dentro de la sección (los celulares no lo tienen) */
  categoria?: string;
  marca?: string;
  nombre: string;
  specs: string[];
  /** Línea corta para las tarjetas cuando no hay specs (ej.: 6,9" · 48 MP · 5G). Sale de las cifras de la ficha con
      .trabajo\fichas\lineas-tarjeta.mjs (20/11/2026) */
  linea?: string;
  /** Teclados y combos (20/12/2026): si el teclado es mecánico o de membrana. Sale en la tarjeta, en el producto y
      como filtro «Tipo de teclado». Se pone con .trabajo\teclados\tipo-teclado.mjs */
  teclado?: "Mecánico" | "Membrana";
  /** Siempre hay al menos una versión (scripts/verificar-catalogo.mjs lo comprueba): por eso opciones[0] existe sin tener que jurarlo con «!» */
  opciones: [Opcion, ...Opcion[]];
  estado: EstadoProducto | string;
  /** No sale en las listas de precios de los proveedores: la página muestra «Preguntar disponibilidad» en vez del
      precio y no deja agregarlo al carrito. El precio se conserva para cuando vuelva a estar en una lista. */
  consultar?: boolean;
  /** Ruta de la foto principal dentro de public/ (ej.: "fotos/sa07.jpg") */
  imagen?: string;
  /** Dibujo para cuando no hay foto */
  ilustracion?: string;
  /** Texto destacado, ej.: "Obsequio: audífonos" */
  nota?: string;
  /** Nombre del selector de versiones (ej.: "Color"); por defecto "Versión" */
  etiqueta?: string;
  destacado?: boolean;
  garantia?: string;
  stock?: number;
  ejemplo?: boolean;
}

export interface Categoria {
  id: string;
  nombre: string;
}

export interface Descripcion {
  /** Texto del proveedor o escrito para la tienda */
  resumen?: string;
  /** Ficha técnica: pares [característica, valor] */
  ficha?: [string, string][];
  /** 19/11/2026: párrafos que amplían el resumen (qué es, para quién, qué lo distingue) */
  parrafos?: string[];
  /** 19/11/2026: ficha técnica completa por secciones: [«Pantalla», [[«Tamaño», «6,9"»], …]] */
  secciones?: [string, [string, string][]][];
  /** 19/11/2026: qué trae la caja, cuando la fuente lo dice */
  caja?: string[];
  /** 19/11/2026: cifras clave para la franja oscura: [valor, unidad, qué es], p. ej. ["6,9", "pulgadas", "Pantalla OLED a 120 Hz"] */
  cifras?: [string, string, string][];
  /** 19/11/2026: bloques destacados con foto: título, texto y número de foto de la galería (0 = la principal) */
  destacados?: { titulo: string; texto: string; foto?: number }[];
  /** 26/11/2026: posiciones de las fotos que se ven distintas entre sí (0 = la principal), para no repetir fotos */
  distintas?: number[];
}

export interface Envio {
  costo: number;
  gratisDesde: number;
}

export type ZonaEntrega = "bogota" | "nacional";

export interface Turno {
  etiqueta: string;
  dias: number[];
  abre: string | null;
  cierra: string | null;
}

export interface Config {
  ejemplo: boolean;
  nombre: string;
  whatsapp: string;
  whatsappVisible: string;
  atencion: string;
  moneda: string;
  idioma: string;
  pagos: Record<ZonaEntrega, string[]>;
  domicilio: string;
  /** Hora límite para la entrega el mismo día en Bogotá (texto, ej. «3:00 p. m.») */
  corteMismoDia: string;
  /** Valor máximo del pedido para pagar contra entrega en Bogotá; por encima, el pago es anticipado */
  contraEntregaHasta: number;
  envio: string;
  envios: Record<ZonaEntrega, Envio>;
  /** Bold: la "llave de identidad" es pública. firmaUrl es el servicio que firma el total (opcional). */
  bold: { llave: string; firmaUrl: string };
  /** 03/12/2026: servicio de calificaciones en Cloudflare (rocketfix-resenas). Vacío = solo WhatsApp y resenas.json */
  /** 09/12/2026: turnstile = llave pública (sitekey) de Cloudflare Turnstile para pedidos y calificaciones; vacía = sin Turnstile */
  resenas?: { url: string; turnstile?: string };
  redes: { instagram: string; facebook: string; tiktok: string };
  /** Medición de visitas sin cookies (Cloudflare Web Analytics): token público; vacío = no se mide */
  analitica: { cloudflare: string };
  horario: Turno[];
}

export interface Articulo {
  id: string;
  etiqueta: string;
  titulo: string;
  resumen: string;
  ilustracion: string;
  minutos: number;
  tono: string;
}

export interface Servicio {
  id: string;
  titulo: string;
  ilustracion: string;
  articulo: string;
  tono: string;
  texto: string;
  trabajos: string[];
  equipo?: string;
  detalle: string;
  camaras?: boolean;
}

export interface Paquete {
  nombre: string;
  ilustracion: string;
  /** Foto de referencia en public/fotos (14/11/2026: fotos oficiales de Dahua); sin foto se usa la ilustración */
  foto?: string;
  specs: string[];
  desde: number;
}

export interface NotaCabecera {
  titulo: string;
  texto: string;
  enlace: string;
  /** Enlace interno (vista) o null */
  href: string | null;
  /** Mensaje de WhatsApp ("" = chat sin mensaje; null = no es de WhatsApp) */
  whatsapp: string | null;
}

export interface Cabecera {
  titulo: string;
  lead: string;
  nota: NotaCabecera | null;
}

export interface FormaPago {
  nombre: string;
  archivo: string | null;
  icono: string | null;
  alt: string | null;
}

/** Calificación de un cliente real. Rocket Fix la recibe por WhatsApp y la agrega solo si el cliente autorizó publicarla. */
export interface Resena {
  /** Nombre con la inicial del apellido (ej.: "Laura M."), nunca teléfono ni correo */
  nombre: string;
  /** De 1 a 5 */
  estrellas: number;
  texto: string;
  /** Qué compró o qué servicio recibió (ej.: "Reparación de celular · iPhone 13") */
  compra?: string;
  /** AAAA-MM-DD */
  fecha: string;
}

/** Una línea del carrito: un producto en una versión */
export interface LineaCarrito {
  producto: Producto;
  opcion: Opcion;
  indice: number;
  clave: string;
  cantidad: number;
}

/** Rutas de la aplicación (se escriben después de #, igual que en la tienda original) */
export type Ruta =
  | { tipo: "inicio"; ancla?: string }
  | { tipo: "tienda"; vista: string; tienda: TiendaId }
  | { tipo: "producto"; id: string }
  | { tipo: "buscar"; q: string }
  | { tipo: "marca"; marca: string }
  | { tipo: "blog" }
  | { tipo: "favoritos" }
  /** Herramienta interna de Rocket Fix: compara un pedido pegado de WhatsApp con los precios de la tienda */
  | { tipo: "verificar" }
  | { tipo: "articulo"; id: string }
  | { tipo: "politica"; id: string }
  /** Páginas de ayuda (data/ayuda.json): preguntas frecuentes, glosario, busca por uso, empresas… */
  | { tipo: "info"; id: string }
  | { tipo: "no-encontrada"; hash: string };
