const NUM_QUESTIONS = 15;
const QUESTIONS_FILE = 'questions.json';

// Global state variables
let allQuestions = []; // Full list from JSON
let quizQuestions = []; // The 15 randomly selected questions
let currentQuestionIndex = 0;
let userAnswers = {}; // {questionId: selectedOptionIndex, ...}

// DOM Elements
const startPage = document.getElementById('start-page');
const quizPage = document.getElementById('quiz-page');
const resultPage = document.getElementById('result-page');
const startBtn = document.getElementById('start-btn');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const submitBtn = document.getElementById('submit-btn');
const questionText = document.getElementById('question-text');
const optionsForm = document.getElementById('options-form');
const questionCounter = document.getElementById('question-counter');
const questionNavContainer = document.getElementById('question-navigation');

// --- Utility Functions ---

/**
 * Shuffles an array (Fisher-Yates algorithm).
 * @param {Array} array 
 * @returns {Array} The shuffled array
 */
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

// --- Quiz Core Logic ---

/**
 * Fetches questions from JSON, selects and shuffles 15 questions.
 */
async function loadAndPrepareQuestions() {
    try {
        const response = await fetch(QUESTIONS_FILE);
        allQuestions = await response.json();
        
        // 1. Shuffle and pick 15 questions [cite: 24, 64]
        const shuffledQuestions = shuffleArray([...allQuestions]);
        quizQuestions = shuffledQuestions.slice(0, NUM_QUESTIONS);
        
        // 2. Initialize answers storage
        userAnswers = {};

        // 3. Start the quiz flow
        currentQuestionIndex = 0;
        showQuestion(currentQuestionIndex);
        
        // 4. Update UI state
        startPage.classList.add('d-none');
        quizPage.classList.remove('d-none');
        resultPage.classList.add('d-none');

        generateQuestionNavigation();

    } catch (error) {
        console.error("Error loading questions:", error);
        alert("Failed to load quiz questions. Check console for details.");
    }
}

/**
 * Renders the question and its options to the DOM.
 * @param {number} index - The index of the question to display.
 */
function showQuestion(index) {
    if (index < 0 || index >= quizQuestions.length) return;

    currentQuestionIndex = index;
    const currentQ = quizQuestions[currentQuestionIndex];

    // Update Question Counter [cite: 77]
    questionCounter.textContent = `Q${currentQuestionIndex + 1} of ${NUM_QUESTIONS}`;
    
    // Update Question Text [cite: 78]
    questionText.textContent = `${currentQuestionIndex + 1}. ${currentQ.question}`;
    
    // Update Options (Radio Buttons) [cite: 79]
    optionsForm.innerHTML = '';
    currentQ.options.forEach((optionText, optionIndex) => {
        const isChecked = userAnswers[currentQ.id] === optionIndex;

        const optionHtml = `
            <div class="form-check">
                <input class="form-check-input" type="radio" name="answer" id="option${optionIndex}" value="${optionIndex}" ${isChecked ? 'checked' : ''}>
                <label class="form-check-label" for="option${optionIndex}">
                    ${String.fromCharCode(65 + optionIndex)}. ${optionText}
                </label>
            </div>
        `;
        optionsForm.innerHTML += optionHtml;
    });

    // Update Navigation Buttons [cite: 48, 80]
    prevBtn.disabled = currentQuestionIndex === 0;
    nextBtn.classList.toggle('d-none', currentQuestionIndex === NUM_QUESTIONS - 1);
    submitBtn.classList.toggle('d-none', currentQuestionIndex !== NUM_QUESTIONS - 1);

    // Update Question Navigation Visual
    updateQuestionNavigationVisual();
}

/**
 * Saves the currently selected answer in the userAnswers object.
 */
function saveAnswer() {
    const selectedOption = optionsForm.querySelector('input[name="answer"]:checked');
    const currentQ = quizQuestions[currentQuestionIndex];
    
    if (selectedOption) {
        // Store the index of the selected option
        userAnswers[currentQ.id] = parseInt(selectedOption.value); 
    } else {
        // Remove answer if user un-checks an option (not standard radio button behavior, but good for tracking)
        delete userAnswers[currentQ.id]; 
    }
    updateQuestionNavigationVisual(); // Reflect the answered state
}

/**
 * Calculates the final score and displays the result page. [cite: 51, 52]
 */
function calculateAndDisplayResult() {
    let correctCount = 0;
    let attemptedCount = 0;

    quizQuestions.forEach(q => {
        const userAnswer = userAnswers[q.id];
        if (userAnswer !== undefined) {
            attemptedCount++;
            if (userAnswer === q.answer) {
                correctCount++;
            }
        }
    });

    const wrongCount = attemptedCount - correctCount;
    const unattemptedCount = NUM_QUESTIONS - attemptedCount;
    const percentage = (correctCount / NUM_QUESTIONS) * 100;

    // Build the result summary HTML [cite: 82]
    const resultHTML = `
        <table class="table table-bordered text-start mx-auto" style="max-width: 400px;">
            <tbody>
                <tr><th>Total Questions</th><td>${NUM_QUESTIONS}</td></tr>
                <tr><th>Attempted</th><td>${attemptedCount}</td></tr>
                <tr><th>Correct Answers</th><td class="text-success fw-bold">${correctCount}</td></tr>
                <tr><th>Wrong Answers</th><td class="text-danger">${wrongCount}</td></tr>
                <tr><th>Unattempted</th><td>${unattemptedCount}</td></tr>
            </tbody>
        </table>
        <h3 class="mt-4">Final Score: <span class="text-primary">${percentage.toFixed(2)}%</span></h3>
    `;
    
    document.getElementById('score-details').innerHTML = resultHTML;

    // Switch view to results [cite: 69, 70]
    quizPage.classList.add('d-none');
    resultPage.classList.remove('d-none');
}

/**
 * Generates the clickable question index buttons for navigation. [cite: 9]
 */
function generateQuestionNavigation() {
    questionNavContainer.innerHTML = '';
    for (let i = 0; i < NUM_QUESTIONS; i++) {
        const navBtn = document.createElement('button');
        navBtn.classList.add('btn', 'btn-sm', 'btn-outline-secondary', 'rounded-circle');
        navBtn.textContent = i + 1;
        navBtn.setAttribute('data-index', i);
        navBtn.addEventListener('click', () => {
            saveAnswer(); // Save current state before navigating
            showQuestion(i);
        });
        questionNavContainer.appendChild(navBtn);
    }
    updateQuestionNavigationVisual();
}

/**
 * Updates the visual state of the question navigation buttons (current/answered).
 */
function updateQuestionNavigationVisual() {
    const navBtns = questionNavContainer.querySelectorAll('button');
    navBtns.forEach((btn, index) => {
        btn.classList.remove('btn-primary', 'btn-outline-secondary', 'btn-info');
        
        const questionId = quizQuestions[index].id;
        const answered = userAnswers.hasOwnProperty(questionId);

        if (index === currentQuestionIndex) {
            btn.classList.add('btn-info'); // Current question
        } else if (answered) {
            btn.classList.add('btn-primary'); // Answered
        } else {
            btn.classList.add('btn-outline-secondary'); // Unanswered
        }
    });
}

// --- Event Listeners ---

// 1. Start Button [cite: 44, 45, 75]
startBtn.addEventListener('click', loadAndPrepareQuestions);

// 2. Navigation Buttons [cite: 48, 80]
prevBtn.addEventListener('click', () => {
    saveAnswer();
    showQuestion(currentQuestionIndex - 1);
});

nextBtn.addEventListener('click', () => {
    saveAnswer();
    showQuestion(currentQuestionIndex + 1);
});

// 3. Submit Button [cite: 50, 80]
submitBtn.addEventListener('click', () => {
    saveAnswer(); // Save the last question's answer
    // Confirmation dialog before grading [cite: 11]
    if (confirm("Are you sure you want to submit the test and view your results?")) {
        calculateAndDisplayResult();
    }
});

// 4. Options Selection (using event delegation on the form)
optionsForm.addEventListener('change', saveAnswer);

// 5. Retake Button [cite: 83]
retakeBtn.addEventListener('click', () => {
    // Reset and reload everything
    loadAndPrepareQuestions();
});

// Initial state setup
document.addEventListener('DOMContentLoaded', () => {
    // Ensure only the start page is visible on load
    startPage.classList.remove('d-none');
    quizPage.classList.add('d-none');
    resultPage.classList.add('d-none');
});