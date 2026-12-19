const Stripe = require("stripe");

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

function checkoutBaseUrl() {
  if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL &&
      /^[a-z0-9.-]+\.vercel\.app$/i.test(process.env.VERCEL_URL)) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return 'https://www.audeladesdys.fr';
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Méthode non autorisée" });
  }

  if (!req.body || req.body.legalConsent !== true) {
    return res.status(400).json({ error: "L’acceptation des CGV et de la politique de confidentialité est obligatoire." });
  }

  const { attemptId } = req.body;
  if (typeof attemptId !== "string" || !/^[a-f0-9]{32}$/.test(attemptId)) {
    return res.status(400).json({ error: "Rechargez la page pour reprendre le paiement." });
  }
  res.setHeader("Cache-Control", "no-store");
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      locale: "fr",
      payment_method_types: ["card"],
      line_items: [
        {
          price: process.env.NEXT_PUBLIC_STRIPE_PRICE_ID,
          quantity: 1,
        },
      ],
      success_url: `${checkoutBaseUrl()}/?paiement=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${checkoutBaseUrl()}/?paiement=cancel`,
    }, { idempotencyKey: "addys-checkout-v1-" + attemptId });

    res.status(200).json({ url: session.url });
  } catch (error) {
    console.error("Création Checkout impossible", error.type || "stripe_error");
    res.status(500).json({ error: "Erreur création session Stripe" });
  }
};

module.exports.checkoutBaseUrl = checkoutBaseUrl;
