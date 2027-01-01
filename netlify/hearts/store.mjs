import { getStore } from "@netlify/blobs";

// У тэставых версій сайта асобныя сховішчы, каб праверкі не псавалі сапраўдныя даныя.
function openStore(name, context) {
    const isProduction = context.deploy?.context === "production";
    // strong: адразу бачым апошнія запісы, інакш хуткі паўторны націск палічыўся б няправільна
    return getStore({ name: isProduction ? name : `${name}-preview`, consistency: "strong" });
}

export const heartStore = context => openStore("hearts", context);
export const quizStore = context => openStore("quiz", context);
