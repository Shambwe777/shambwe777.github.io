onReadyForServerApproval: async function (paymentId) {
    console.log("Malipo yako tayari kuidhinishwa na Server, ID:", paymentId);
    try {
        const res = await fetch("/api/approve", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ paymentId })
        });
        const data = await res.json();
        console.log("Jibu la /api/approve:", data);
    } catch (err) {
        console.error("Hitilafu kuita /api/approve:", err);
    }
},
