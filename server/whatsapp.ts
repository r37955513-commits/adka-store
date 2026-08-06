export async function notifyAdminWhatsApp(message: string): Promise<void> {
  const provider = process.env.WHATSAPP_PROVIDER;
  const adminPhone = process.env.WHATSAPP_ADMIN_PHONE;
  if (!provider || !adminPhone) return;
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
    } else if (provider === "meta") {
      const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
      const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
      if (!phoneNumberId || !accessToken) return;
      await fetch(
        "https://graph.facebook.com/v20.0/" + phoneNumberId + "/messages",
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
  } catch (err) {
    console.error("[whatsapp] فشل إرسال الإشعار:", err);
  }
}
