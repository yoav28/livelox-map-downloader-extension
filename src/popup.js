
const initializePopup = () => {
    const download = document.getElementById("download");
    const downloadGeoreferenced = document.getElementById("download-georeferenced");
    const openLocation = document.getElementById("open-location");

    download.addEventListener("click", async () => {
        try {
            await onClick(false);
        } catch (error) {
            log(`Error during download: ${error.message}`);
        }
    });

    downloadGeoreferenced.addEventListener("click", async () => {
        try {
            await onClick(true);
        } catch (error) {
            log(`Error during download: ${error.message}`);
        }
    });

    openLocation.addEventListener("click", async () => {
        try {
            await openMapLocation();
        } catch (error) {
            log(`Error opening location: ${error.message}`);
        }
    });
};


const log = (message) => {
    const logElement = document.getElementById("log");

    if (logElement) {
        logElement.textContent = message;
    }

    console.log(message);
};


const getClassId = async (chrome) => {
    return new Promise((resolve, reject) => {
        chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
            if (tabs[0] && tabs[0].url) {
                const url = new URL(tabs[0].url);
                
                const tabId = tabs[0].id;
                const classId = url.searchParams.get("classId");

                if (classId) resolve({
                    tabId: tabId,
                    classId: classId,
                });

                else
                    reject(new Error("This extension only works on Livelox class pages."));

            } else
                reject(new Error("No active tab found."));
        });
    });
};


const fetchClassInfo = async (classId) => {
        const response = await fetch("https://www.livelox.com/Data/ClassInfo", {
            method: "POST",
            headers: {
                "accept": "application/json",
                "content-type": "application/json",
                "x-requested-with": "XMLHttpRequest"
            },
            body: JSON.stringify({
                eventId: null,
                courseIds: [],
                relayLegs: [],
                relayLegGroupIds: [],
                classIds: [parseInt(classId)],
                useCache: null,
                hash: `/${classId}/Please, play fair and respect our User Agreement. Scraping and reverse engineering are not permitted.`
            })
        });

    if (!response.ok) throw new Error(`Livelox class info request failed (${response.status}).`);
    const data = await response.json();
    return data.general;
};


const fetchMapInfo = async (blobUrl) => {
    const response = await fetch(blobUrl);
    return await response.json();
};


const getLocationCenter = (bounds) => bounds?.center ?? (bounds && {
    latitude: (bounds.south + bounds.north) / 2,
    longitude: (bounds.west + bounds.east) / 2
});


const openMapLocation = async () => {
    log("Opening map location...");
    const chrome = window.chrome || window.browser;
    const {classId} = await getClassId(chrome);
    const classInfo = await fetchClassInfo(classId);
    const center = getLocationCenter(classInfo.class.boundingBox);
    if (!Number.isFinite(center?.latitude) || !Number.isFinite(center?.longitude))
        throw new Error("This map has no location data.");

    const url = new URL("https://www.google.com/maps/search/");
    url.searchParams.set("api", "1");
    url.searchParams.set("query", `${center.latitude},${center.longitude}`);
    chrome.tabs.create({url: url.toString()});
    log("Opened map location in Google Maps.");
};


const download = (chrome, url, filename) => {
    chrome.downloads.download({url, filename, conflictAction: "uniquify"}, (downloadId) => {
        if (chrome.runtime.lastError) return log(`Download failed: ${chrome.runtime.lastError.message}`);
        log(`Download started with ID: ${downloadId}`);
    });
};


const getClassStorage = async (chrome, tabId) => {
    const data = await chrome.storage.local.get('classStorage');

    if (data && data.classStorage) {
        const currentTime = Date.now();

        if (data.classStorage.tabId !== tabId)
            return;

        if (data.classStorage.timestamp && (currentTime - data.classStorage.timestamp) < 5 * 60 * 1000)
        {console.log("Using cached class storage.");
            return data.classStorage.url;}
    }
}


const onClick = async (includeGeoreference) => {
    log("Starting download process...");

    try {
        const chrome = window.chrome || window.browser;

        const {classId, tabId} = await getClassId(chrome);
        let classBlobUrl = await getClassStorage(chrome, tabId);
        let classInfo;

        if (!classBlobUrl || includeGeoreference)
            classInfo = await fetchClassInfo(classId);
        if (!classBlobUrl)
            classBlobUrl = classInfo.classBlobUrl;

        const mapData = await fetchMapInfo(classBlobUrl);
        const eventName = mapData.map.name;
        const mapUrl = mapData.map.images[0].url;

        if (includeGeoreference) {
            const center = getLocationCenter(classInfo.class.boundingBox);
            if (!Number.isFinite(center?.latitude) || !Number.isFinite(center?.longitude))
                throw new Error("This map has no location data to export.");

            const location = {
                type: "Feature",
                properties: { map: eventName },
                geometry: {
                    type: "Point",
                    coordinates: [center.longitude, center.latitude]
                }
            };
            const locationUrl = `data:application/geo+json;charset=utf-8,${encodeURIComponent(JSON.stringify(location, null, 2))}`;
            download(chrome, locationUrl, `${eventName}.geojson`);
        }

        log("Download initiated.");
        download(chrome, mapUrl, `${eventName}.png`);
        getClassStorage(chrome);
    } catch (error) {
        log(`Error during download: ${error.message}`);
    }
};


document.addEventListener("DOMContentLoaded", initializePopup);
