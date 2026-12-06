
// =========================================
// DOM ELEMENTS
// =========================================

const missionPlan = document.getElementById("mission-plan");

const goals = document.querySelector(".goals");

const editButton = document.getElementById("edit");
const editLabel = document.getElementById("edit-label");

const printButton = document.getElementById("print");
const pdfLabel = document.getElementById("pdf-label");

const pdfStatus = document.getElementById("pdf-status");


// =========================================
// CONFIGURATION
// =========================================

const CONFIG = {

    storageKey: "ward-mission-goals",

    pdf: {
        filename: "Ward-Mission-Plan.pdf",

        format: "letter",
        orientation: "portrait",

        pageWidth: 8.5,
        pageHeight: 11,

        margin: 0.2,

        exportWidth: 816,
        viewportWidth: 1024,

        // Higher values produce sharper PDFs
        // but require more device memory.
        renderScale: 2
    }

};


// =========================================
// APPLICATION STATE
// =========================================

let isGeneratingPDF = false;


// =========================================
// STATUS MESSAGE
// =========================================

function setStatus(message = "", isError = false) {

    pdfStatus.textContent = message;

    pdfStatus.classList.toggle("error", isError);

}


// =========================================
// LOAD SAVED GOALS
// =========================================

function loadGoals() {

    try {

        const savedGoals = localStorage.getItem(
            CONFIG.storageKey
        );

        if (savedGoals !== null) {

            goals.textContent = savedGoals;

        }

    } catch (error) {

        console.warn(
            "Unable to load saved goals.",
            error
        );

    }

}


// =========================================
// SAVE GOALS
// =========================================

function saveGoals() {

    try {

        localStorage.setItem(
            CONFIG.storageKey,
            goals.innerText
        );

    } catch (error) {

        console.warn(
            "Unable to save goals.",
            error
        );

    }

}


// =========================================
// ENABLE OR DISABLE GOAL EDITING
// =========================================

function setGoalEditing(isEditing) {

    goals.contentEditable = String(isEditing);

    goals.setAttribute(
        "aria-readonly",
        String(!isEditing)
    );

    editButton.setAttribute(
        "aria-pressed",
        String(isEditing)
    );

    editLabel.textContent = isEditing
        ? "Finish Editing"
        : "Edit Goals";

    if (isEditing) {

        goals.focus();

    } else {

        saveGoals();
        goals.blur();

    }

}


// =========================================
// TOGGLE GOAL EDITING
// =========================================

function toggleGoalEditing() {

    if (isGeneratingPDF) return;

    const isEditing =
        goals.contentEditable === "true";

    setGoalEditing(!isEditing);

}


// =========================================
// PASTE PLAIN TEXT INTO GOALS
//
// Prevents pasted formatting from affecting
// the appearance of the website or PDF.
// =========================================

function handleGoalPaste(event) {

    event.preventDefault();

    const text = event.clipboardData.getData(
        "text/plain"
    );

    const selection = window.getSelection();

    if (!selection || selection.rangeCount === 0) {
        return;
    }

    const range = selection.getRangeAt(0);

    range.deleteContents();

    const textNode = document.createTextNode(text);

    range.insertNode(textNode);

    range.setStartAfter(textNode);
    range.collapse(true);

    selection.removeAllRanges();
    selection.addRange(range);

    saveGoals();

}


// =========================================
// VERIFY PDF LIBRARIES
// =========================================

function verifyPDFLibraries() {

    if (typeof window.html2canvas !== "function") {

        throw new Error(
            "The html2canvas library failed to load."
        );

    }

    if (
        !window.jspdf ||
        typeof window.jspdf.jsPDF !== "function"
    ) {

        throw new Error(
            "The jsPDF library failed to load."
        );

    }

}


// =========================================
// WAIT FOR DOCUMENT FONTS
// =========================================

async function waitForFonts() {

    if (document.fonts && document.fonts.ready) {

        await document.fonts.ready;

    }

}


// =========================================
// SET PDF GENERATION STATE
// =========================================

function setPDFGenerating(isGenerating) {

    isGeneratingPDF = isGenerating;

    printButton.disabled = isGenerating;
    editButton.disabled = isGenerating;

    printButton.setAttribute(
        "aria-busy",
        String(isGenerating)
    );

    pdfLabel.textContent = isGenerating
        ? "Generating PDF..."
        : "Save as PDF";

}


// =========================================
// CAPTURE THE MISSION PLAN
//
// The cloned document receives a fixed
// desktop layout. The visible website
// remains unchanged.
// =========================================

async function captureMissionPlan() {

    const pdfConfig = CONFIG.pdf;

    const canvas = await window.html2canvas(
        missionPlan,
        {

            scale: pdfConfig.renderScale,

            backgroundColor: "#ffffff",

            useCORS: true,

            logging: false,

            windowWidth: pdfConfig.viewportWidth,

            width: pdfConfig.exportWidth,

            scrollX: 0,
            scrollY: 0,

            onclone: function (clonedDocument) {

                const clonedPlan =
                    clonedDocument.getElementById(
                        "mission-plan"
                    );

                if (!clonedPlan) {

                    throw new Error(
                        "Unable to prepare the PDF layout."
                    );

                }

                // Apply the dedicated PDF stylesheet.

                clonedPlan.classList.add("pdf-export");

                // Ensure a consistent export background.

                clonedDocument.body.style.background =
                    "#ffffff";

                clonedDocument.body.style.margin = "0";

                // Remove editing controls from the clone.

                const clonedToolbar =
                    clonedDocument.querySelector(".toolbar");

                const clonedStatus =
                    clonedDocument.getElementById(
                        "pdf-status"
                    );

                if (clonedToolbar) {

                    clonedToolbar.style.display = "none";

                }

                if (clonedStatus) {

                    clonedStatus.style.display = "none";

                }

                // Ensure the latest goals are included.

                const clonedGoals =
                    clonedPlan.querySelector(".goals");

                if (clonedGoals) {

                    clonedGoals.contentEditable = "false";

                    clonedGoals.textContent =
                        goals.innerText;

                    clonedGoals.style.outline = "none";

                }

            }

        }
    );

    if (!canvas.width || !canvas.height) {

        throw new Error(
            "The mission plan could not be captured."
        );

    }

    return canvas;

}


// =========================================
// CALCULATE PDF IMAGE DIMENSIONS
//
// Preserves the original aspect ratio while
// fitting the complete mission plan onto
// a single US Letter page.
// =========================================

function calculatePDFDimensions(canvas) {

    const {
        pageWidth,
        pageHeight,
        margin
    } = CONFIG.pdf;

    const availableWidth =
        pageWidth - margin * 2;

    const availableHeight =
        pageHeight - margin * 2;

    const widthScale =
        availableWidth / canvas.width;

    const heightScale =
        availableHeight / canvas.height;

    const scale = Math.min(
        widthScale,
        heightScale
    );

    const imageWidth = canvas.width * scale;

    const imageHeight = canvas.height * scale;

    return {

        width: imageWidth,

        height: imageHeight,

        // Horizontally center the document.

        x: (pageWidth - imageWidth) / 2,

        // Align the document near the top.

        y: margin

    };

}


// =========================================
// CREATE THE PDF DOCUMENT
// =========================================

function createPDF(canvas) {

    const { jsPDF } = window.jspdf;

    const pdf = new jsPDF({

        orientation: CONFIG.pdf.orientation,

        unit: "in",

        format: CONFIG.pdf.format,

        compress: true

    });

    const dimensions =
        calculatePDFDimensions(canvas);

    // Convert the rendered mission plan
    // into a high-resolution image.

    const imageData = canvas.toDataURL(
        "image/png"
    );

    // Add the complete mission plan to
    // one PDF page.

    pdf.addImage(

        imageData,

        "PNG",

        dimensions.x,

        dimensions.y,

        dimensions.width,

        dimensions.height,

        undefined,

        "FAST"

    );

    // Add PDF document metadata.

    pdf.setProperties({

        title: "Ward Mission Plan - Doing HIS Work",

        subject: "Help, Invite, and Share",

        keywords:
            "Ward Mission Plan, HIS, Missionary Work, " +
            "Help, Invite, Share"

    });

    return pdf;

}


// =========================================
// GENERATE AND DOWNLOAD PDF
// =========================================

async function downloadPDF() {

    // Prevent multiple simultaneous exports.

    if (isGeneratingPDF) return;

    setPDFGenerating(true);

    setStatus("Preparing your mission plan...");

    let canvas = null;

    try {

        // Make sure the required libraries
        // have loaded successfully.

        verifyPDFLibraries();

        // Save any recent changes to the goals.

        setGoalEditing(false);

        // Wait for fonts before capturing.

        await waitForFonts();

        setStatus("Generating PDF...");

        // Capture the mission plan using
        // the fixed desktop export layout.

        canvas = await captureMissionPlan();

        // Convert the captured layout to PDF.

        const pdf = createPDF(canvas);

        setStatus("Preparing your PDF download...");

        // Start the browser's PDF download.
        // No print dialog is required.

        pdf.save(CONFIG.pdf.filename);

        setStatus(
            "PDF ready. Check your downloads or PDF preview."
        );

    } catch (error) {

        console.error(
            "PDF generation failed:",
            error
        );

        setStatus(
            "Unable to generate the PDF. Please try again. " +
            "You can also use your browser's print option.",
            true
        );

    } finally {

        // Release canvas memory after exporting.
        // Particularly useful on mobile devices.

        if (canvas) {

            canvas.width = 0;
            canvas.height = 0;

        }

        setPDFGenerating(false);

    }

}


// =========================================
// KEYBOARD CONTROLS
// =========================================

function handleKeyboard(event) {

    if (
        event.key === "Escape" &&
        goals.contentEditable === "true"
    ) {

        setGoalEditing(false);

    }

}


// =========================================
// EVENT LISTENERS
// =========================================

editButton.addEventListener(
    "click",
    toggleGoalEditing
);

printButton.addEventListener(
    "click",
    downloadPDF
);

goals.addEventListener(
    "input",
    saveGoals
);

goals.addEventListener(
    "paste",
    handleGoalPaste
);

document.addEventListener(
    "keydown",
    handleKeyboard
);


// =========================================
// INITIALIZATION
// =========================================

function initialize() {

    loadGoals();

    setStatus("");

}

initialize();
