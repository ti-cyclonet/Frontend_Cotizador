/**
 * Documentos que acepta quien se registra en Kotiza o la activa en su cuenta
 * CycloNet: Términos y Condiciones de Uso de Kotiza y la Autorización para el
 * Tratamiento de Datos Personales de CycloNet S.A.S.
 *
 * La VERSIÓN se envía a Authoriza y queda guardada con la aceptación
 * (user_consents). Si cambia el texto, cambia la versión.
 *
 * - Términos de Kotiza: BORRADOR v1, pendiente de revisión legal.
 * - Autorización de datos: copia exacta de la versión cyclonet-datos-2026-09-25
 *   (la misma de Shotra y Magenta). No la edites aquí: si cambia, cambia en
 *   todas las apps con una versión nueva.
 */

export const LEGAL_VERSIONS = {
  terms: 'kotiza-terminos-2026-12-09',
  habeasData: 'cyclonet-datos-2026-09-25',
} as const

export type LegalDocKey = 'terminos' | 'datos'

export interface LegalSection {
  heading: string
  paragraphs?: string[]
  items?: string[]
}

export interface LegalDocument {
  title: string
  version: string
  intro: string
  sections: LegalSection[]
}

const CONTACT_EMAIL = 'ti.cyclonet@hotmail.com'

/** Lo que se envía a Authoriza al registrarse o activar Kotiza. */
export const consentimientos = () => ({
  acceptTerms: true,
  acceptHabeasData: true,
  termsVersion: LEGAL_VERSIONS.terms,
  habeasDataVersion: LEGAL_VERSIONS.habeasData,
})

export const KOTIZA_TERMS: LegalDocument = {
  title: 'Términos y Condiciones de Uso de Kotiza',
  version: LEGAL_VERSIONS.terms,
  intro:
    'Kotiza es una herramienta de CycloNet S.A.S. para que los negocios publiquen sus servicios con precios, reciban ' +
    'cotizaciones de sus clientes y negocien el precio final. Al crear tu cuenta o activar Kotiza, aceptas estos términos.',
  sections: [
    {
      heading: '1. Qué hace Kotiza',
      items: [
        'Te permite armar un catálogo con tus servicios y precios, compartirlo por un enlace o código QR, recibir las cotizaciones que hacen tus clientes y conversar con ellos para acordar el precio final.',
        'Los precios sugeridos por Kotiza son referencias del mercado: tú decides tus precios y eres responsable de ellos.',
        'CycloNet S.A.S. no presta los servicios que ofreces, no es parte de los acuerdos entre tú y tus clientes y no garantiza que se cierre ninguna cotización.',
      ],
    },
    {
      heading: '2. Tu cuenta',
      items: [
        'Debes ser mayor de 18 años y registrar información veraz, completa y actualizada.',
        'La cuenta se activa al confirmar tu correo electrónico. Es personal e intransferible y debes mantener tu contraseña en reserva.',
        'Tu cuenta es la misma para todo el ecosistema CycloNet (Authoriza).',
      ],
    },
    {
      heading: '3. Tu información y la de tus clientes',
      items: [
        'Eres responsable de la información que publicas en Kotiza y de tratar los datos de tus clientes conforme a la ley.',
        'Si tu negocio es del sector salud, no uses Kotiza para registrar historias clínicas ni diagnósticos: la cotización solo recoge lo necesario para darle un precio al cliente.',
      ],
    },
    {
      heading: '4. Contrato de uso, planes y pagos',
      items: [
        'Al activar Kotiza recibes un contrato de uso sin costo. Si más adelante eliges un plan de pago, sus condiciones y precio se te mostrarán antes de aceptarlo.',
        'Las facturas de Kotiza se emiten sobre tu contrato y se pagan por FactoNet. Si una factura no se paga a tiempo, se puede suspender y luego cancelar el acceso; conservas el acceso a FactoNet para pagar.',
      ],
    },
    {
      heading: '5. Conductas no permitidas',
      items: [
        'Publicar servicios o precios engañosos, o servicios que la ley no te permite prestar.',
        'Usar Kotiza para enviar publicidad no autorizada o para fines ilegales.',
        'Intentar acceder a información de otros usuarios o afectar el funcionamiento de la plataforma.',
      ],
    },
    {
      heading: '6. Disponibilidad y responsabilidad',
      items: [
        'CycloNet S.A.S. procura que Kotiza esté disponible y que tu información se conserve con medidas de seguridad razonables, pero no responde por la prestación, calidad o cobro de los servicios que acuerdes con tus clientes.',
        'CycloNet S.A.S. puede suspender o cancelar cuentas que incumplan estos términos o la ley.',
      ],
    },
    {
      heading: '7. Cambios, contacto y ley aplicable',
      paragraphs: [
        'Podemos actualizar estos términos; te avisaremos en la aplicación y cada aceptación queda registrada con su versión. ' +
        `Contacto: ${CONTACT_EMAIL}. Estos términos se rigen por las leyes de la República de Colombia.`,
      ],
    },
  ],
}

export const CYCLONET_HABEAS_DATA: LegalDocument = {
  title: 'Autorización para el Tratamiento de Datos Personales',
  version: LEGAL_VERSIONS.habeasData,
  intro:
    'En cumplimiento de la Ley Estatutaria 1581 de 2012 y sus decretos reglamentarios, al marcar la casilla de autorización ' +
    'otorgas tu consentimiento previo, expreso e informado para que CycloNet S.A.S. trate tus datos personales en los términos de este documento.',
  sections: [
    {
      heading: '1. Responsable',
      paragraphs: [
        `CycloNet S.A.S., operador del ecosistema CycloNet (Authoriza, InOut, FactoNet, SHOTRA y Kiri Finance). Contacto para asuntos de datos personales: ${CONTACT_EMAIL}.`,
      ],
    },
    {
      heading: '2. Datos que tratamos',
      items: [
        'Identificación: nombres, apellidos, tipo y número de documento, fecha de nacimiento, sexo y estado civil; para empresas, razón social, NIT y datos de contacto.',
        'Contacto: correo electrónico, teléfono y dirección.',
        'Cuenta y seguridad: credenciales (la contraseña se guarda cifrada), roles, registros de acceso, dirección IP y navegador.',
        'Contratación y facturación: planes, contratos, facturas, pagos y estado de cartera.',
        'Según la aplicación que uses: en SHOTRA, tu ubicación cuando la compartes, tu perfil, portafolio, propuestas, mensajes, calificaciones y declaraciones de pago; en InOut, la información de inventario, ventas y clientes que registres.',
        'No solicitamos datos sensibles ni datos de niñas, niños o adolescentes.',
      ],
    },
    {
      heading: '3. Finalidades',
      items: [
        'Crear y administrar tu cuenta, confirmar tu correo y permitirte el acceso a las aplicaciones que contrates o uses.',
        'Prestar los servicios de cada aplicación, incluido, en SHOTRA, mostrar tu perfil y propuestas a la contraparte y conectar servicios cercanos.',
        'Gestionar contratos, facturación, cobro de planes y comisiones, y el recaudo de cartera.',
        'Enviarte notificaciones operativas (verificación, facturas, vencimientos, cambios del servicio).',
        'Atender peticiones, quejas y reclamos; prevenir fraude y proteger la seguridad de la plataforma.',
        'Cumplir obligaciones legales, contables y tributarias, y requerimientos de autoridades.',
        'Elaborar estadísticas internas para mejorar las aplicaciones. El envío de publicidad requiere una autorización adicional y separada.',
      ],
    },
    {
      heading: '4. Con quién se comparten',
      items: [
        'Con otros usuarios, en lo necesario para cada servicio (por ejemplo, tu perfil con la contraparte en SHOTRA, o el negocio que te registró como usuario o cliente en InOut).',
        'Con proveedores que nos prestan servicios de nube, correo electrónico y almacenamiento de imágenes, que actúan como encargados.',
        'Con autoridades, cuando la ley lo exija.',
      ],
    },
    {
      heading: '5. Tus derechos',
      items: [
        'Conocer, actualizar y rectificar tus datos.',
        'Solicitar prueba de esta autorización.',
        'Ser informado sobre el uso que se ha dado a tus datos.',
        'Revocar la autorización y/o pedir la supresión de tus datos cuando no exista un deber legal o contractual de conservarlos.',
        'Acceder gratuitamente a tus datos.',
        'Presentar quejas ante la Superintendencia de Industria y Comercio.',
      ],
    },
    {
      heading: '6. Cómo ejercerlos',
      paragraphs: [
        `Escríbenos a ${CONTACT_EMAIL} indicando tu nombre, documento, correo de la cuenta y tu solicitud. Las consultas se atienden en máximo 10 días hábiles (prorrogables 5) y los reclamos en máximo 15 días hábiles (prorrogables 8), conforme a los artículos 14 y 15 de la Ley 1581 de 2012.`,
      ],
    },
    {
      heading: '7. Almacenamiento, transmisión y seguridad',
      paragraphs: [
        'Los datos se almacenan en infraestructura de nube ubicada fuera de Colombia (Estados Unidos). Al autorizar, aceptas esa transmisión internacional a nuestros proveedores, que solo los tratan para las finalidades descritas y con medidas de seguridad técnicas y administrativas razonables.',
      ],
    },
    {
      heading: '8. Vigencia',
      paragraphs: [
        'Tratamos los datos mientras tengas una cuenta activa y durante el tiempo necesario para cumplir las finalidades y los deberes legales de conservación. Esta autorización queda registrada con su versión, fecha, IP y navegador como prueba.',
      ],
    },
    {
      heading: '9. Declaración',
      paragraphs: [
        'Declaro que leí y comprendí esta autorización, que la información que suministro es veraz, y que autorizo de manera previa, expresa e informada a CycloNet S.A.S. para tratar mis datos personales conforme a lo aquí descrito.',
      ],
    },
  ],
};

export function legalDocument(key: string | null): LegalDocument | null {
  if (key === 'terminos') return KOTIZA_TERMS
  if (key === 'datos') return CYCLONET_HABEAS_DATA
  return null
}