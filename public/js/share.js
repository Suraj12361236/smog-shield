import { planToShareText } from "./plan-model.js";
import { t } from "./i18n.js";

const WHATSAPP_SHARE_URL = "https://wa.me/?text=";

/**
 * Shares a short version of the plan. Uses the phone's share sheet when there is one, otherwise opens WhatsApp.
 * @param {import("./types.js").AppContext} ctx
 * @returns {Promise<"shared" | "cancelled" | "whatsapp">}
 */
export async function sharePlan(ctx) {
  const text = planToShareText(ctx.plan, ctx.air, { top: t("shareTop"), disclaimer: t("shareDisclaimer") });
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return "shared";
    } catch (e) {
      if (e.name === "AbortError") return "cancelled"; // the person closed the share sheet
    }
  }
  window.open(`${WHATSAPP_SHARE_URL}${encodeURIComponent(text)}`, "_blank", "noopener");
  return "whatsapp";
}
