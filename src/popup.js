
const initializePopup = () => {
    const download = document.getElementById("download");
    const downloadCourseSvg = document.getElementById("download-course-svg");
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

    downloadCourseSvg.addEventListener("click", async () => {
        try {
            await downloadCourse();
        } catch (error) {
            log(`Error during course download: ${error.message}`);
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


const getProjectionMatrix = (projection) => {
    const matrix = projection?.matrix ?? projection;
    if (Array.isArray(matrix) && matrix.length >= 6)
        return matrix.slice(0, 6).map(Number);
    if (matrix && ["a", "b", "c", "d", "e", "f"].every((key) => Number.isFinite(Number(matrix[key]))))
        return [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f].map(Number);
    return null;
};


const getProjectedPosition = (courseControl) => {
    const control = courseControl?.control ?? courseControl;
    const position = control?.projectedPosition;
    if (!Number.isFinite(Number(position?.x)) || !Number.isFinite(Number(position?.y))) return null;
    return {x: Number(position.x), y: Number(position.y)};
};


const escapeXml = (value) => String(value).replace(/[<>&"']/g, (character) => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", "\"": "&quot;", "'": "&apos;"
}[character]));


const createCourseSvg = (mapData, course) => {
    const image = mapData.map?.images?.[0];
    const matrix = getProjectionMatrix(image?.projection);
    if (!matrix || matrix.some((value) => !Number.isFinite(value)))
        throw new Error("This map does not provide a supported image projection.");

    const [a, b, c, d, e, f] = matrix;
    const points = (course.controls ?? []).map((item) => {
        const control = item?.control ?? item;
        const position = getProjectedPosition(item);
        if (!position) return null;
        return {
            x: a * position.x + c * position.y + e,
            y: b * position.x + d * position.y + f,
            control,
            label: control.controlNumber ?? control.number ?? item.controlNumber ?? item.number ?? control.code ?? item.code ?? ""
        };
    }).filter(Boolean);
    if (points.length < 2) throw new Error("This course has too few projected control positions.");

    const pixelsPerMeter = (Math.hypot(a, b) + Math.hypot(c, d)) / 2;
    const mapScale = Number(image.mapScale ?? mapData.map.mapScale ?? mapData.map.scale ?? 4000);
    const millimeter = pixelsPerMeter * mapScale / 1000;
    const radius = 3 * millimeter;
    const lineWidth = 0.35 * millimeter;
    const kind = (point) => String(point.control.type ?? "").toLowerCase();
    const isStart = (point, index) => kind(point).includes("start") || /^(sta\w*|s)$/i.test(String(point.control.code ?? "")) || index === 0;
    const isFinish = (point, index) => kind(point).includes("finish") || /^(fin|f)$/i.test(String(point.control.code ?? "")) || index === points.length - 1;
    const extentWidth = Number(image.width ?? image.pixelWidth ?? image.imageWidth ?? mapData.map.width);
    const extentHeight = Number(image.height ?? image.pixelHeight ?? image.imageHeight ?? mapData.map.height);
    const hasCanvas = Number.isFinite(extentWidth) && extentWidth > 0 && Number.isFinite(extentHeight) && extentHeight > 0;
    const minX = Math.min(...points.map(({x}) => x)) - radius * 3;
    const minY = Math.min(...points.map(({y}) => y)) - radius * 3;
    const maxX = Math.max(...points.map(({x}) => x)) + radius * 3;
    const maxY = Math.max(...points.map(({y}) => y)) + radius * 3;
    const viewBox = hasCanvas ? `0 0 ${extentWidth} ${extentHeight}` : `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;
    const color = "#d000a5";
    const segments = points.slice(0, -1).map((point, index) => {
        const next = points[index + 1];
        const dx = next.x - point.x;
        const dy = next.y - point.y;
        const length = Math.hypot(dx, dy);
        if (!length) return "";
        const startTrim = isStart(point, index) ? 0 : radius;
        const endTrim = isFinish(next, index + 1) ? radius * 2 : radius;
        return `<line x1="${point.x + dx / length * startTrim}" y1="${point.y + dy / length * startTrim}" x2="${next.x - dx / length * endTrim}" y2="${next.y - dy / length * endTrim}"/>`;
    }).join("");
    const symbols = points.map((point, index) => {
        if (isStart(point, index)) {
            const next = points[index + 1] ?? point;
            const angle = Math.atan2(next.y - point.y, next.x - point.x);
            const vertices = [angle, angle + 2.5, angle - 2.5].map((direction) =>
                `${point.x + Math.cos(direction) * radius},${point.y + Math.sin(direction) * radius}`
            ).join(" ");
            return `<polygon points="${vertices}"/>`;
        }
        if (isFinish(point, index))
            return `<circle cx="${point.x}" cy="${point.y}" r="${radius}"/><circle cx="${point.x}" cy="${point.y}" r="${radius * 0.72}"/>`;
        const previous = points[index - 1] ?? point;
        const next = points[index + 1] ?? point;
        let nx = -(next.y - previous.y);
        let ny = next.x - previous.x;
        const normalLength = Math.hypot(nx, ny) || 1;
        nx /= normalLength;
        ny /= normalLength;
        const labelX = point.x + nx * radius * 1.8;
        const labelY = point.y + ny * radius * 1.8;
        return `<circle cx="${point.x}" cy="${point.y}" r="${radius}"/><text x="${labelX}" y="${labelY}" font-size="${radius * 0.8}" fill="${color}" stroke="white" stroke-width="${lineWidth * 0.8}" paint-order="stroke" font-family="Arial,sans-serif" font-weight="bold" text-anchor="middle">${escapeXml(point.label)}</text>`;
    }).join("");

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><g fill="none" stroke="${color}" stroke-width="${lineWidth}" stroke-linecap="round" stroke-linejoin="round">${segments}${symbols}</g></svg>`;
};


const downloadCourse = async () => {
    log("Preparing course SVG...");
    const chrome = window.chrome || window.browser;
    const {classId, tabId} = await getClassId(chrome);
    let classBlobUrl = await getClassStorage(chrome, tabId);
    if (!classBlobUrl) classBlobUrl = (await fetchClassInfo(classId)).classBlobUrl;
    if (!classBlobUrl) throw new Error("Could not find this class's course data.");

    const mapData = await fetchMapInfo(classBlobUrl);
    const course = mapData.courses?.[0];
    if (!course) throw new Error("No course data was found for this class.");
    const courseImage = [...(course.courseImages ?? []), ...(mapData.courseImages ?? [])]
        .find((item) => /\.svgz?(?:$|[?#])/i.test(`${item.url ?? ""} ${item.fileName ?? ""}`));
    const name = String(course.name ?? mapData.map?.name ?? "course").replace(/[\\/:*?"<>|]/g, "-");

    if (courseImage?.url) {
        const extension = /\.svgz(?:$|[?#])/i.test(`${courseImage.url} ${courseImage.fileName ?? ""}`) ? ".svgz" : ".svg";
        download(chrome, courseImage.url, `${name}${extension}`);
    } else {
        const svg = createCourseSvg(mapData, course);
        const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        download(chrome, url, `${name}.svg`);
    }
    log("Course SVG download started.");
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
