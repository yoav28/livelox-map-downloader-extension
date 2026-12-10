
const log = (message) => {
    const logElement = document.getElementById("log");

    if (logElement) {
        logElement.textContent = message;
    }

    console.log(message);
};


document.addEventListener("DOMContentLoaded", () => {
    log("Map and course downloads have been removed at the request of Livelox.");
});
