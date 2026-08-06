export async function notifyAdminWhatsApp(message: string): Promise<void> {
  const provider = process.env.WHATSAPP_PROVIDER?.toLowerCase();
  const adminPhone = process.env.WHATSAPP_ADMIN_PHONE || "447441922326";

  if (!provider || provider === "none") {
    console.log("[whatsapp disabled]", message);
    return;
  }

  try {
    if (provider === "callmebot") {
      const apiKey = process.env.WHATSAPP_API_KEY;
      if (!apiKey) return;
      const url =
        "https://api.callmebot.com/whatsapp.php" +
        `?phone=${encodeURIComponent(adminPhone)}` +
        `&text=${encodeURIComponent(message)}` +
        `&apikey=${encodeURIComponent(apiKey)}`;
      await fetch(url, { signal: AbortSignal.timeout(10_000) });
      return;
    }

    if (provider === "meta") {
      const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
      const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
      const apiVersion = process.env.WHATSAPP_API_VERSION || "v20.0";
      if (!phoneNumberId || !accessToken) return;

      await fetch(
        `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: adminPhone,
            type: "text",
            text: { body: message },
          }),
          signal: AbortSignal.timeout(10_000),
        },
      );
    }
  } catch (error) {
    console.error("[whatsapp] فشل إرسال الإشعار", error);
  }
}
