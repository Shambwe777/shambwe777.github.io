/* =========================================================================
   MENTAL HEALTH IN THE COMMUNITY - PI NETWORK MAINNET SDK (script.js)
   ========================================================================= */

// Hakikisha Pi SDK inapatikana kwenye window
const Pi = window.Pi;
let currentUser = null;

// Sanidi API na Mazingira ya Mainnet
const PI_CONFIG = {
    version: "2.0",
    sandbox: false // Weka 'false' kwa ajili ya Pi Mainnet halisi (si testnet)
};

// 1. Kuanzisha Pi SDK (Pi Init)
document.addEventListener("DOMContentLoaded", () => {
    if (typeof Pi !== "undefined") {
        try {
            Pi.init(PI_CONFIG);
            console.log("Pi Network SDK imefanikiwa kuanzishwa kwenye Pi Mainnet.");
            
            // Angalia kama mtumiaji alishajiunga awali ili asilazimike kubonyeza kitufe kila wakati
            autoCheckPiSession();
        } catch (error) {
            console.error("Hitilafu wakati wa Pi.init:", error);
        }
    } else {
        console.warn("Pi SDK haijapatikana. Tafadhali fungua app ndani ya Pi Browser.");
    }
    
    // Pakia na uoneshe machapisho/media za admin na trial status
    if (typeof checkTrialStatus === "function") checkTrialStatus();
    if (typeof renderMediaGallery === "function") renderMediaGallery();
});

// 2. Callback ya kushughulikia malipo yasiyokamilika (onIncompletePaymentFound)
// Hili ni hitaji la lazima la Pi SDK kabla ya kuruhusu malipo mapya
function onIncompletePaymentFound(payment) {
    console.warn("Malipo ambayo hayajakamilika yamegunduliwa:", payment);
    
    // Hapa unapaswa kutuma payment.identifier na transactionId kwenda kwenye server yako ili kuikamilisha
    // Kwa sasa tunampa taarifa mtumiaji
    alert(`Kuna malipo ya nyuma yasiyokamilika (ID: ${payment.identifier}). Tafadhali subiri yakamilishwe au wasiliana na uongozi.`);
    
    /* 
    Ikiwa una backend API:
    fetch("https://api.yako.com/pi/complete-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId: payment.identifier, txid: payment.transaction.txid })
    })
    .then(res => res.json())
    .then(data => console.log("Malipo yamekamilishwa na server:", data))
    .catch(err => console.error("Hitilafu ya kukamilisha malipo:", err));
    */
}

// 3. Pi Sign In & Authentication (Pi Authenticate)
async function authenticatePiUser() {
    if (typeof Pi === "undefined") {
        alert("Tafadhali fungua app hii ndani ya Pi Browser ili kutumia Pi Sign In na kufanya malipo.");
        return null;
    }

    const authBtn = document.getElementById("piAuthBtn");
    const userLabel = document.getElementById("piUserLabel");

    try {
        if (authBtn) {
            authBtn.disabled = true;
            authBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Inatafuta...';
        }

        // scopes zinazohitajika: 'username' kwa ajili ya utambulisho, na 'payments' kwa ajili ya malipo
        const scopes = ["username", "payments"];

        // Pi Authenticate Call
        const authResponse = await Pi.authenticate(scopes, onIncompletePaymentFound);
        
        currentUser = authResponse.user;
        console.log("Mtumiaji amethibitishwa Pi Mainnet:", currentUser);

        // Hifadhi session ya mtumiaji kwenye browser
        localStorage.setItem("pi_user_username", currentUser.username);
        localStorage.setItem("pi_user_uid", currentUser.uid);

        // Sasisha muonekano wa UI
        if (userLabel) userLabel.innerText = "@" + currentUser.username;
        if (authBtn) {
            authBtn.style.background = "#00897B";
            authBtn.style.color = "#ffffff";
            authBtn.innerHTML = `<i class="fas fa-check-circle"></i> @${currentUser.username}`;
        }

        return currentUser;

    } catch (error) {
        console.error("Hitilafu wakati wa Pi Authentication:", error);
        alert("Imeshindwa kuthibitisha akaunti ya Pi. Hakikisha uko ndani ya Pi Browser.");
        
        if (authBtn) {
            authBtn.disabled = false;
            authBtn.innerHTML = '<i class="fas fa-coins"></i> Pi Sign In';
        }
        return null;
    }
}

// Angalia Session ya awali ya mtumiaji
function autoCheckPiSession() {
    const savedUser = localStorage.getItem("pi_user_username");
    if (savedUser) {
        currentUser = { username: savedUser, uid: localStorage.getItem("pi_user_uid") };
        const userLabel = document.getElementById("piUserLabel");
        const authBtn = document.getElementById("piAuthBtn");
        
        if (userLabel) userLabel.innerText = "@" + savedUser;
        if (authBtn) {
            authBtn.style.background = "#00897B";
            authBtn.style.color = "#ffffff";
            authBtn.innerHTML = `<i class="fas fa-check-circle"></i> @${savedUser}`;
        }
    }
}

// 4. Mfumo wa Malipo ya Pi Mainnet (Pi Create Payment)
async function payWithPiMainnet(serviceName, piAmount, contentKey) {
    if (typeof Pi === "undefined") {
        alert("Tafadhali fungua app hii ndani ya Pi Browser ili kufanya malipo ya Pi.");
        return;
    }

    // 1. Hakikisha mtumiaji ameshaingia (Authenticate)
    if (!currentUser) {
        alert("Unahitaji kuingia kwa Pi kwanza ili kufanya malipo.");
        const authResult = await authenticatePiUser();
        if (!authResult) return; // Kama mtumiaji akighairi kuingia
    }

    try {
        console.log(`Kuanzisha malipo ya ${piAmount} π kwa ajili ya: ${serviceName}...`);

        // Tengeneza Payment Object kulingana na Pi SDK standard
        const paymentData = {
            amount: parseFloat(piAmount),
            memo: `Malipo ya huduma: ${serviceName} (Mental Health App - GCV Rate)`,
            metadata: {
                service: serviceName,
                contentKey: contentKey,
                network: "mainnet",
                timestamp: Date.now()
            }
        };

        // Callbacks za Malipo
        const paymentCallbacks = {
            // Hatua ya kwanza: Server yako (au Pi Developer Portal) inaruhusu malipo
            onReadyForServerApproval: function (paymentId) {
                console.log("Malipo yako tayari kuidhinishwa na Server, ID:", paymentId);
                
                // Kwenye Pi App halisi, hapa unatuma paymentId kwenye server yako ili iingize kwenye Pi Platform API
                // `/payments/${paymentId}/approve`
                // Kwa sasa tunaiambia Pi Network kuwa kila kitu kiko sawa:
                alert("Malipo yanatengenezwa, tafadhali thibitisha kwenye Pi Wallet yako...");
            },

            // Hatua ya pili: Mtumiaji ameweka siri ya Pi Wallet na kukamilisha muamala kwenye blockchain
            onReadyForServerCompletion: function (paymentId, txid) {
                console.log("Malipo yamekamilika kwenye Blockchain! TXID:", txid);
                
                // Mpe mtumiaji huduma mara moja
                alert(`Malipo ya ${piAmount} π yamekamilika kwa ufanisi!\nMuamala (TXID): ${txid.substring(0, 12)}...`);
                
                if (typeof showServiceDetails === "function") {
                    showServiceDetails(serviceName, contentKey);
                }
            },

            // Hatua ya tatu: Mtumiaji akighairi malipo
            onCancel: function (paymentId) {
                console.log("Malipo yamesitishwa na mtumiaji, ID:", paymentId);
                alert("Umesitisha malipo ya Pi Coin.");
            },

            // Hatua ya nne: Hitilafu ikitokea wakati wa malipo
            onError: function (error, payment) {
                console.error("Hitilafu katika Pi Payment:", error);
                alert(`Hitilafu imetokea wakati wa malipo: ${error.message || error}`);
            }
        };

        // Kuanzisha muamala wa Pi Mainnet
        await Pi.createPayment(paymentData, paymentCallbacks);

    } catch (err) {
        console.error("Malipo yameshindwa kuanzishwa:", err);
        alert("Imeshindwa kuanzisha mfumo wa Pi Wallet. Jaribu tena.");
    }
}
