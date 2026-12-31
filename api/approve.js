/* =========================================================================
   PI NETWORK MAINNET - SERVER PAYMENT APPROVAL (api/approve.js)
   ========================================================================= */

export default async function handler(req, res) {
  // Ruhusu CORS kama inahitajika
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Ruhusu POST requests pekee
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method Not Allowed. Tumia POST."
    });
  }

  try {
    const { paymentId } = req.body;

    if (!paymentId) {
      return res.status(400).json({
        success: false,
        message: "paymentId inahitajika."
      });
    }

    const PI_API_KEY = process.env.PI_API_KEY;
    if (!PI_API_KEY) {
      console.error("PI_API_KEY haijawekwa kwenye Environment Variables.");
      return res.status(500).json({
        success: false,
        message: "Server configuration error: PI_API_KEY haipo."
      });
    }

    // 1. Pata maelezo ya malipo kutoka Pi Platform API (Mainnet)
    const paymentInfoRes = await fetch(
      `https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Key ${PI_API_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    if (!paymentInfoRes.ok) {
      const errText = await paymentInfoRes.text();
      console.error("Imeshindwa kupata taarifa za malipo:", errText);
      return res.status(paymentInfoRes.status).json({
        success: false,
        message: "Imeshindwa kuthibitisha malipo na Pi API."
      });
    }

    const paymentData = await paymentInfoRes.json();

    // Hakikisha malipo hayajaghairiwa au tayari hayajakamilika kwa namna isiyofaa
    if (paymentData.status && paymentData.status.cancelled) {
      return res.status(400).json({
        success: false,
        message: "Malipo haya yalishaghairiwa."
      });
    }

    // 2. Idhinisha malipo (Approve Payment) kwenye Pi Platform API
    const approveRes = await fetch(
      `https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}/approve`,
      {
        method: "POST",
        headers: {
          Authorization: `Key ${PI_API_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    if (!approveRes.ok) {
      const approveErr = await approveRes.text();
      console.error("Hitilafu wakati wa kuidhinisha malipo:", approveErr);
      return res.status(approveRes.status).json({
        success: false,
        message: "Imeshindwa kuidhinisha malipo kwenye Pi Network."
      });
    }

    const approvedPayment = await approveRes.json();

    return res.status(200).json({
      success: true,
      message: "Malipo yameidhinishwa kikamilifu.",
      paymentId: approvedPayment.identifier,
      payment: approvedPayment
    });

  } catch (error) {
    console.error("Server error ndani ya api/approve.js:", error);
    return res.status(500).json({
      success: false,
      message: "Hitilafu ya ndani ya server wakati wa kuidhinisha malipo."
    });
  }
}
