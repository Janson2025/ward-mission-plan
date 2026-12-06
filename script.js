
// ========================================
// DOM ELEMENTS
// ========================================

const goals = document.querySelector(".goals");
const editButton = document.getElementById("edit");
const printButton = document.getElementById("print");

const STORAGE_KEY = "ward-mission-goals";


// ========================================
// LOAD SAVED GOALS
// ========================================

function loadGoals() {
    try {
        const savedGoals = localStorage.getItem(STORAGE_KEY);

        if (savedGoals !== null) {
            goals.textContent = savedGoals;
        }
    } catch (error) {
        console.warn("Unable to load saved goals.", error);
    }
}


// ========================================
// SAVE GOALS
// ========================================

function saveGoals() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            goals.innerText
        );
    } catch (error) {
        console.warn("Unable to save goals.", error);
    }
}


// ========================================
// GOAL EDITING
// ========================================

function toggleGoalEditing() {

    const isEditing = goals.contentEditable === "true";

    goals.contentEditable = String(!isEditing);

    editButton.textContent = isEditing
        ? "Edit Goals"
        : "Finish Editing";

    if (!isEditing) {
        goals.focus();
    } else {
        saveGoals();
        goals.blur();
    }
}


// ========================================
// PRINT DOCUMENT
// ========================================

function printDocument() {

    saveGoals();

    goals.contentEditable = "false";
    editButton.textContent = "Edit Goals";

    window.print();
}


// ========================================
// EVENT LISTENERS
// ========================================

editButton.addEventListener("click", toggleGoalEditing);

printButton.addEventListener("click", printDocument);

goals.addEventListener("input", saveGoals);


// ========================================
// INITIALIZATION
// ========================================

loadGoals();
