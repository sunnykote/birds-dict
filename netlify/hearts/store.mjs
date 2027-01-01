import { getStore } from "@netlify/blobs";

// У тэставых версій сайта асобнае сховішча, каб праверкі не псавалі сапраўдныя галасы.
export function heartStore(context) {
    const isProduction = context.deploy?.context === "production";
    // strong: адразу бачым апошнія галасы, інакш хуткі паўторны націск палічыўся б няправільна
    return getStore({ name: isProduction ? "hearts" : "hearts-preview", consistency: "strong" });
}
