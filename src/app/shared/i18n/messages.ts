/**
 * User-facing copy that lives in TypeScript instead of a template. Going
 * through `$localize` keeps it in the same catalog as the templates, so
 * `ng extract-i18n` picks it up and `ng build --localize` translates it.
 *
 * Values are evaluated once per app instance (module load), which is enough
 * because the build is produced per locale.
 */

/** Message prefilled in the WhatsApp conversation when ordering. */
export const ORDER_MESSAGE = $localize`:@@whatsapp.orderMessage:Olá, gostaria de fazer um pedido.`
