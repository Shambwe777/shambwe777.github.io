/* =========================================================================
   PI NETWORK MAINNET - SERVER PAYMENT COMPLETION (api/complete.js)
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
    const { paymentId, txid } = req.body;

    if (!paymentId || !txid) {
      return res.status(400).json({
        success: false,
        message: "paymentId na txid vinahitajika."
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

    // 1. Hakikisha malipo yapo na yanalingana na txid iliyotumwa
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
      console.error("Imeshindwa kupata taarifa za malipo kabla ya kukamilisha:", errText);
      return res.status(paymentInfoRes.status).json({
        success: false,
        message: "Imeshindwa kuthibitisha malipo na Pi API."
      });
    }

    const paymentData = await paymentInfoRes.json();

    if (paymentData.status && paymentData.status.cancelled) {
      return res.status(400).json({
        success: false,
        message: "Malipo haya yalishaghairiwa, hayawezi kukamilishwa."
      });
    }

    // 2. Kamilisha malipo (Complete Payment) kwenye Pi Platform API ukitumia txid
    const completeRes = await fetch(
      `https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}/complete`,
      {
        method: "POST",
        headers: {
          Authorization: `Key ${PI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ txid })
      }
    );

    if (!completeRes.ok) {
      const completeErr = await completeRes.text();
      console.error("Hitilafu wakati wa kukamilisha malipo:", completeErr);
      return res.status(completeRes.status).json({
        success: false,
        message: "Imeshindwa kukamilisha malipo kwenye Pi Network."
      });
    }

    const completedPayment = await completeRes.json();

    return res.status(200).json({
      success: true,
      message: "Malipo yamekamilishwa kikamilifu kwenye Pi Mainnet.",
      paymentId: completedPayment.identifier,
      txid: txid,
      payment: completedPayment
    });

  } catch (error) {
    console.error("Server error ndani ya api/complete.js:", error);
    return res.status(500).json({
      success: false,
      message: "Hitilafu ya ndani ya server wakati wa kukamilisha malipo."
    });
  }
}
