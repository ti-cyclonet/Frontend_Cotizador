/**
 * Direcciones del ecosistema CycloNet.
 * - authoriza: termina antes de "/auth" (local http://localhost:3000/api;
 *   producción https://api.cyclonet.com.co/api/auth, igual que InOut y Magenta).
 * - factonet: donde el negocio ve su contrato y paga sus facturas.
 */
export const config = {
  api: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4400/api',
  authoriza: (process.env.NEXT_PUBLIC_AUTHORIZA_URL || 'http://localhost:3000/api').replace(/\/$/, ''),
  factonet: process.env.NEXT_PUBLIC_FACTONET_URL || 'http://localhost:4202',
  aplicacion: 'Kotiza',
}
