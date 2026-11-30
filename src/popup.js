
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


const getPosition = (position) => Number.isFinite(Number(position?.x)) && Number.isFinite(Number(position?.y))
    ? {x: Number(position.x), y: Number(position.y)}
    : null;


const escapeXml = (value) => String(value).replace(/[<>&"']/g, (character) => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", "\"": "&quot;", "'": "&apos;"
}[character]));


const createControlCircle = (point, radius) => {
    const gaps = (point.control.circleGaps ?? []).filter((gap) => Number.isFinite(Number(gap.startAngle)) && Number(gap.distance) > 0);
    if (!gaps.length) return `<circle cx="${point.x}" cy="${point.y}" r="${radius}"/>`;

    const fullCircle = Math.PI * 2;
    const intervals = gaps.flatMap(({startAngle, distance}) => {
        const start = ((Number(startAngle) % fullCircle) + fullCircle) % fullCircle;
        const length = Math.min(Number(distance), fullCircle);
        const end = start + length;
        return end <= fullCircle ? [[start, end]] : [[start, fullCircle], [0, end - fullCircle]];
    }).sort((left, right) => left[0] - right[0]);
    const merged = intervals.reduce((result, interval) => {
        const previous = result[result.length - 1];
        if (previous && interval[0] <= previous[1]) previous[1] = Math.max(previous[1], interval[1]);
        else result.push(interval);
        return result;
    }, []);
    if (merged.length === 1 && merged[0][0] === 0 && merged[0][1] >= fullCircle) return "";

    const arcs = merged.map((interval, index) => {
        const start = interval[1];
        const end = merged[(index + 1) % merged.length][0] + (index === merged.length - 1 ? fullCircle : 0);
        const span = end - start;
        const startX = point.x + Math.cos(start) * radius;
        const startY = point.y - Math.sin(start) * radius;
        const endX = point.x + Math.cos(end) * radius;
        const endY = point.y - Math.sin(end) * radius;
        return `M${startX} ${startY}A${radius} ${radius} 0 ${span > Math.PI ? 1 : 0} 0 ${endX} ${endY}`;
    }).join("");
    return `<path d="${arcs}"/>`;
};


const createCourseSvg = (mapData, course) => {
    const image = mapData.map?.images?.[0];
    const matrix = getProjectionMatrix(image?.projection);
    const defaultProjection = image?.defaultProjection ?? mapData.map?.defaultProjection;
    const defaultMatrix = defaultProjection?.matrix;
    const resolution = Number(mapData.map?.resolution);
    const mapScale = Number(mapData.map?.mapScale ?? image?.mapScale ?? mapData.map?.scale);
    const matrixResolution = matrix?.length === 6 ? (Math.hypot(matrix[0], matrix[1]) + Math.hypot(matrix[2], matrix[3])) / 2 : NaN;
    const defaultMatrixResolution = defaultMatrix?.length >= 2 ? (Math.hypot(Number(defaultMatrix[0]?.[0]), Number(defaultMatrix[1]?.[0])) + Math.hypot(Number(defaultMatrix[0]?.[1]), Number(defaultMatrix[1]?.[1]))) / 2 : NaN;
    const pixelsPerTerrainMeter = Number.isFinite(resolution) && resolution > 0 ? resolution
        : Number.isFinite(matrixResolution) && matrixResolution > 0 ? matrixResolution
        : Number.isFinite(defaultMatrixResolution) && defaultMatrixResolution > 0 ? defaultMatrixResolution
        : NaN;
    const geoProject = (position) => {
        if (!defaultMatrix || !Number.isFinite(Number(position?.latitude)) || !Number.isFinite(Number(position?.longitude))) return null;
        const origin = defaultProjection.origin;
        if (!Number.isFinite(Number(origin?.latitude)) || !Number.isFinite(Number(origin?.longitude))) return null;
        const earthRadius = 6378137;
        const east = (Number(position.longitude) - Number(origin.longitude)) * Math.PI / 180 * earthRadius * Math.cos(Number(origin.latitude) * Math.PI / 180);
        const north = (Number(position.latitude) - Number(origin.latitude)) * Math.PI / 180 * earthRadius;
        const m = defaultMatrix;
        const x = Number(m[0]?.[0]) * east + Number(m[0]?.[1]) * north + Number(m[0]?.[2]);
        const y = Number(m[1]?.[0]) * east + Number(m[1]?.[1]) * north + Number(m[1]?.[2]);
        return Number.isFinite(x) && Number.isFinite(y) ? {x, y} : null;
    };
    const affineProject = (position) => {
        const point = getPosition(position);
        if (!matrix || !point || matrix.some((value) => !Number.isFinite(value))) return null;
        const [a, b, c, d, e, f] = matrix;
        return {x: a * point.x + c * point.y + e, y: b * point.x + d * point.y + f};
    };
    const controls = course.controls ?? [];
    const anchor = controls.map((item) => {
        const control = item?.control ?? item;
        const mapPosition = getPosition(control?.mapPosition ?? item?.mapPosition);
        const imagePosition = geoProject(control?.position ?? item?.position);
        return mapPosition && imagePosition ? {mapPosition, imagePosition} : null;
    }).find(Boolean);
    const mapPositionScale = pixelsPerTerrainMeter * mapScale;
    const mapProject = (position) => {
        const point = getPosition(position);
        if (!point || !Number.isFinite(mapPositionScale) || mapPositionScale <= 0) return null;
        return {
            x: point.x * mapPositionScale + (anchor ? anchor.imagePosition.x - anchor.mapPosition.x * mapPositionScale : 0),
            y: -point.y * mapPositionScale + (anchor ? anchor.imagePosition.y + anchor.mapPosition.y * mapPositionScale : 0)
        };
    };
    const projectControlPosition = (control, item) => affineProject(control?.projectedPosition ?? item?.projectedPosition)
        ?? geoProject(control?.position ?? item?.position)
        ?? mapProject(control?.mapPosition ?? item?.mapPosition);
    const projectLabelPosition = (item) => affineProject(item?.controlNumberProjectedPosition)
        ?? geoProject(item?.controlNumberPosition)
        ?? mapProject(item?.mapControlNumberPosition);
    const projectConnectionPoint = (point, type) => type === "projectedConnectionLines"
        ? affineProject(point)
        : type === "connectionLines" ? geoProject(point) : mapProject(point);
    const points = controls.map((item) => {
        const control = item?.control ?? item;
        const position = projectControlPosition(control, item);
        if (!position) return null;
        return {
            ...position,
            control,
            item,
            labelPosition: projectLabelPosition(item),
            label: item.controlNumber ?? item.number ?? control.controlNumber ?? control.number ?? control.code ?? item.code ?? ""
        };
    }).filter(Boolean);
    if (points.length < 2) throw new Error("This course has too few positions the map can project.");

    const fallbackMillimeter = Number.isFinite(pixelsPerTerrainMeter) && Number.isFinite(mapScale) ? pixelsPerTerrainMeter * mapScale / 1000 : 10;
    const fallbackRadius = 3 * fallbackMillimeter;
    const lineWidth = Number.isFinite(Number(course.controlConnectionLineWidth)) && Number.isFinite(pixelsPerTerrainMeter)
        ? Number(course.controlConnectionLineWidth) * pixelsPerTerrainMeter
        : 0.35 * fallbackMillimeter;
    const getRadius = (point) => {
        const symbolSize = Number(point.control.symbolSize);
        if (!Number.isFinite(symbolSize) || !Number.isFinite(pixelsPerTerrainMeter)) return fallbackRadius;
        if (Number(point.control.type) === 0) return symbolSize * pixelsPerTerrainMeter / (3 * Math.sqrt(3));
        return symbolSize * pixelsPerTerrainMeter;
    };
    const kind = (point) => String(point.control.type ?? "").toLowerCase();
    const isStart = (point, index) => kind(point).includes("start") || Number(point.control.type) === 0 || /^(sta\w*|s)$/i.test(String(point.control.code ?? "")) || index === 0;
    const isFinish = (point, index) => kind(point).includes("finish") || Number(point.control.type) === 2 || /^(fin\w*|f)$/i.test(String(point.control.code ?? "")) || index === points.length - 1;
    const maxRadius = Math.max(...points.map(getRadius));
    const minX = Math.min(...points.map(({x}) => x)) - maxRadius * 3;
    const minY = Math.min(...points.map(({y}) => y)) - maxRadius * 3;
    const maxX = Math.max(...points.map(({x}) => x)) + maxRadius * 3;
    const maxY = Math.max(...points.map(({y}) => y)) + maxRadius * 3;
    const viewBox = `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;
    const color = "#8e33ff";
    const segments = points.slice(0, -1).map((point, index) => {
        const next = points[index + 1];
        const lineType = ["projectedConnectionLines", "connectionLines", "mapConnectionLines"].find((type) => Array.isArray(point.item[type]) && point.item[type].length);
        if (lineType) return point.item[lineType].map((line) => {
            const start = projectConnectionPoint(line.start, lineType);
            const end = projectConnectionPoint(line.end, lineType);
            return start && end ? `<line x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}"/>` : "";
        }).join("");
        const dx = next.x - point.x;
        const dy = next.y - point.y;
        const length = Math.hypot(dx, dy);
        if (!length) return "";
        const radius = getRadius(point);
        const nextRadius = getRadius(next);
        const startTrim = isStart(point, index) ? 0 : radius;
        const endTrim = isFinish(next, index + 1) ? nextRadius * 2 : nextRadius;
        return `<line x1="${point.x + dx / length * startTrim}" y1="${point.y + dy / length * startTrim}" x2="${next.x - dx / length * endTrim}" y2="${next.y - dy / length * endTrim}"/>`;
    }).join("");
    const symbols = points.map((point, index) => {
        const radius = getRadius(point);
        if (isStart(point, index)) {
            const next = points[index + 1] ?? point;
            const angle = Math.atan2(next.y - point.y, next.x - point.x);
            const vertices = [angle, angle + Math.PI * 2 / 3, angle - Math.PI * 2 / 3].map((direction) =>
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
        const labelX = point.labelPosition?.x ?? point.x + nx * radius * 1.8;
        const labelY = point.labelPosition?.y ?? point.y + ny * radius * 1.8;
        const labelSize = radius * Math.max(0.8, (Number(course.controlNumberSizeFactor) || 0.4) * 2);
        return `${createControlCircle(point, radius)}<text x="${labelX}" y="${labelY}" font-size="${labelSize}" fill="${color}" stroke="white" stroke-width="${lineWidth * 0.8}" paint-order="stroke" font-family="Arial,sans-serif" font-weight="400" text-anchor="middle" dominant-baseline="central">${escapeXml(point.label)}</text>`;
    }).join("");

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${maxX - minX}" height="${maxY - minY}" viewBox="${viewBox}"><g fill="none" stroke="${color}" stroke-width="${lineWidth}" stroke-linecap="round" stroke-linejoin="round">${segments}${symbols}</g></svg>`;
};


const downloadCourse = async () => {
    log("Preparing course SVG...");
    const chrome = window.chrome || window.browser;
    const {classId, tabId} = await getClassId(chrome);
    let classBlobUrl = await getClassStorage(chrome, tabId);
    if (!classBlobUrl) classBlobUrl = (await fetchClassInfo(classId)).classBlobUrl;
    if (!classBlobUrl) throw new Error("Could not find this class's course data.");

    const mapData = await fetchMapInfo(classBlobUrl);
    const courses = mapData.courses ?? [];
    const course = courses.find((item) => item.classes?.some((entry) => Number(entry.id) === Number(classId))) ?? courses[0];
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
