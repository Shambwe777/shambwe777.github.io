onReadyForServerCompletion: async function (paymentId, txid) {
    console.log("Malipo yamekamilika kwenye Blockchain! TXID:", txid);
    try {
        const res = await fetch("/api/complete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ paymentId, txid })
        });
        const data = await res.json();
        console.log("Jibu la /api/complete:", data);

        if (data.success) {
            alert(`Malipo ya ${piAmount} π yamekamilika kwa ufanisi!\nTXID: ${txid.substring(0, 12)}...`);
            if (typeof showServiceDetails === "function") {
                showServiceDetails(serviceName, contentKey);
            }
        } else {
            alert("Malipo yameonekana kwenye blockchain lakini uthibitisho wa server umepata changamoto. Wasiliana nasi.");
        }
    } catch (err) {
        console.error("Hitilafu kuita /api/complete:", err);
    }
},
