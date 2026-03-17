const functions = require("firebase-functions");
const admin = require('firebase-admin');
const https = require('https');
const { ENTITIES } = require("./constants/entities");
admin.initializeApp();

const PENDO_DATA_HOST = "data.pendo-dev.pendo-dev.com";
const PENDO_INTEGRATION_KEY = "fd4aac2e-bc9e-4401-a510-791a3a26952e";

function sendPendoTrackEvent(event, visitorId, accountId, properties) {
    const payload = JSON.stringify({
        type: "track",
        event: event,
        visitorId: visitorId,
        accountId: accountId || "system",
        timestamp: Date.now(),
        properties: properties || {}
    });

    const options = {
        hostname: PENDO_DATA_HOST,
        path: "/data/track",
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-pendo-integration-key": PENDO_INTEGRATION_KEY
        }
    };

    return new Promise((resolve, reject) => {
        const req = https.request(options, (res) => {
            res.on("data", () => {});
            res.on("end", resolve);
        });
        req.on("error", (err) => {
            console.error("Pendo track event failed:", err.message);
            resolve();
        });
        req.write(payload);
        req.end();
    });
}

// get db instance
const db = admin.firestore();

exports.createDefaultDataForUser = functions.auth.user().onCreate(async (user) => {
    const { uid } = user;

    await db.collection('users').doc(uid).set({
        email: user.email,
        name: user.displayName,
        photoURL: user.photoURL,
        userId: uid,
        isVerified: user.emailVerified
    });

    await db.collection(`users/${uid}/preferences`).add({
        theme: 'light',
        userId: uid,
    });

    for (const category of ENTITIES.CATEGORIES) {
        await db.collection(`users/${uid}/categories`).add({
            name: category.name,
            color: category.color,
            icon: category.icon,
            userId: uid,
        });
    }

    await sendPendoTrackEvent("user_onboarding_completed", uid, "system", {
        categories_created_count: String(ENTITIES.CATEGORIES.length),
        default_theme: "light"
    });

})