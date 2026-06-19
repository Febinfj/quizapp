// App State
let questions = [];
let quizQuestions = [];
let currentQuestionIndex = 0;
let score = 0;
let userAnswers = [];
let username = "";
let timerInterval = null;
let timeRemaining = 15;
const TIMER_LIMIT = 15;
let selectedOptionIndex = -1;
let answerSubmitted = false;

// SVGs for Icons
const checkIconSVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="width: 14px; height: 14px;"><polyline points="20 6 9 17 4 12" class="svg-checkmark"></polyline></svg>`;
const crossIconSVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="width: 14px; height: 14px;"><line x1="18" y1="6" x2="6" y2="18" class="svg-cross"></line><line x1="6" y1="6" x2="18" y2="18" class="svg-cross"></line></svg>`;

// DOM Elements
const startView = document.getElementById('start-view');
const quizView = document.getElementById('quiz-view');
const resultsView = document.getElementById('results-view');

const startForm = document.getElementById('start-form');
const usernameInput = document.getElementById('username-input');
const categorySelect = document.getElementById('category-select');

const questionCounter = document.getElementById('question-counter');
const categoryBadge = document.getElementById('category-badge');
const timerBox = document.getElementById('timer-box');
const timerProgressBar = document.getElementById('timer-progress-bar');
const timerText = document.getElementById('timer-text');
const progressBar = document.getElementById('progress-bar');

const questionText = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');

const feedbackBox = document.getElementById('feedback-box');
const feedbackIcon = document.getElementById('feedback-icon');
const feedbackTitle = document.getElementById('feedback-title');
const explanationText = document.getElementById('explanation-text');
const nextBtn = document.getElementById('next-btn');
const submitBtn = document.getElementById('submit-btn');

const completionMessage = document.getElementById('completion-message');
const scoreCircleFill = document.getElementById('score-circle-fill');
const finalScore = document.getElementById('final-score');
const finalPercentage = document.getElementById('final-percentage');
const statsCorrect = document.getElementById('stats-correct');
const statsIncorrect = document.getElementById('stats-incorrect');
const statsAccuracy = document.getElementById('stats-accuracy');
const reviewList = document.getElementById('review-list');
const restartBtn = document.getElementById('restart-btn');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  fetchQuestions();
  setupEventListeners();
});

// Fetch questions from local JSON
async function fetchQuestions() {
  try {
    const response = await fetch('questions.json');
    if (!response.ok) {
      throw new Error('Failed to fetch questions database.');
    }
    questions = await response.json();
  } catch (error) {
    console.error('Error loading questions:', error);
    questionText.innerText = "Error loading quiz questions. Please check if questions.json is available.";
  }
}

// Setup Event Listeners
function setupEventListeners() {
  startForm.addEventListener('submit', (e) => {
    e.preventDefault();
    startQuiz();
  });

  submitBtn.addEventListener('click', () => {
    submitAnswer();
  });

  nextBtn.addEventListener('click', () => {
    nextQuestion();
  });

  restartBtn.addEventListener('click', () => {
    resetToStart();
  });
}

// Fisher-Yates Shuffle
function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Start Quiz
function startQuiz() {
  username = usernameInput.value.trim();
  const selectedCategory = categorySelect.value;

  if (!username) return;

  // Filter questions by category
  if (selectedCategory === 'all') {
    quizQuestions = shuffleArray(questions);
  } else {
    const filtered = questions.filter(q => q.category === selectedCategory);
    quizQuestions = shuffleArray(filtered);
  }

  if (quizQuestions.length === 0) {
    alert("No questions found in this category!");
    return;
  }

  // Limit to maximum 10 questions per quiz session
  if (quizQuestions.length > 10) {
    quizQuestions = quizQuestions.slice(0, 10);
  }

  // Reset counters
  currentQuestionIndex = 0;
  score = 0;
  userAnswers = [];

  // Transition screen view
  startView.classList.add('hide');
  quizView.classList.remove('hide');

  showQuestion();
}

// Display Current Question
function showQuestion() {
  const currentQuestion = quizQuestions[currentQuestionIndex];
  
  // Reset feedback, selection, & navigation
  feedbackBox.classList.add('hide');
  feedbackBox.classList.remove('correct-feedback', 'wrong-feedback');
  selectedOptionIndex = -1;
  answerSubmitted = false;
  submitBtn.classList.remove('hide');
  submitBtn.disabled = true;
  nextBtn.classList.add('hide');
  
  // Set category and counter badges
  categoryBadge.innerText = currentQuestion.category;
  questionCounter.innerText = `Question ${currentQuestionIndex + 1} of ${quizQuestions.length}`;
  
  // Update linear progress bar
  const progressPercent = ((currentQuestionIndex) / quizQuestions.length) * 100;
  progressBar.style.width = `${progressPercent}%`;

  // Render question text
  questionText.innerText = currentQuestion.question;

  // Render option buttons
  optionsContainer.innerHTML = '';
  currentQuestion.options.forEach((option, index) => {
    const button = document.createElement('button');
    button.className = 'option-btn';
    button.innerHTML = `
      <span class="option-text">${option}</span>
      <span class="option-indicator" id="ind-${index}"></span>
    `;
    button.addEventListener('click', () => handleOptionSelect(index));
    optionsContainer.appendChild(button);
  });

  // Start question timer
  startTimer();
}

// Start visual countdown timer
function startTimer() {
  clearInterval(timerInterval);
  timeRemaining = TIMER_LIMIT;
  timerText.innerText = timeRemaining;
  timerBox.classList.remove('timer-warning');
  
  // Set visual circular stroke to 100% (full circle circumference)
  timerProgressBar.style.strokeDasharray = "100, 100";

  timerInterval = setInterval(() => {
    timeRemaining--;
    timerText.innerText = timeRemaining;

    // Update progress dasharray
    const dashVal = (timeRemaining / TIMER_LIMIT) * 100;
    timerProgressBar.style.strokeDasharray = `${dashVal}, 100`;

    // Red warning colors and heartbeat animations
    if (timeRemaining <= 5) {
      timerBox.classList.add('timer-warning');
    }

    if (timeRemaining === 0) {
      clearInterval(timerInterval);
      handleTimeout();
    }
  }, 1000);
}

// User clicked an option button
function handleOptionSelect(selectedIndex) {
  if (answerSubmitted) return;

  selectedOptionIndex = selectedIndex;
  submitBtn.disabled = false;

  const buttons = optionsContainer.getElementsByClassName('option-btn');
  for (let i = 0; i < buttons.length; i++) {
    if (i === selectedIndex) {
      buttons[i].classList.add('selected-active');
    } else {
      buttons[i].classList.remove('selected-active');
    }
  }
}

// Lock selection and submit answer
function submitAnswer() {
  if (answerSubmitted || selectedOptionIndex === -1) return;

  clearInterval(timerInterval);
  answerSubmitted = true;

  const currentQuestion = quizQuestions[currentQuestionIndex];
  const isCorrect = selectedOptionIndex === currentQuestion.answer;

  // Disable options so user cannot change answer
  const buttons = optionsContainer.getElementsByClassName('option-btn');
  for (let btn of buttons) {
    btn.disabled = true;
  }

  // Toggle buttons
  submitBtn.classList.add('hide');
  nextBtn.classList.remove('hide');

  // Update score
  if (isCorrect) {
    score++;
  }

  // Record user choice
  userAnswers.push({
    question: currentQuestion.question,
    category: currentQuestion.category,
    options: currentQuestion.options,
    correctAnswerIndex: currentQuestion.answer,
    userAnswerIndex: selectedOptionIndex,
    isCorrect: isCorrect,
    explanation: currentQuestion.explanation,
    timeout: false
  });

  // Add styles to options
  for (let i = 0; i < buttons.length; i++) {
    const indicator = document.getElementById(`ind-${i}`);
    buttons[i].classList.remove('selected-active');
    
    if (i === currentQuestion.answer) {
      // Highlight correct answer in green
      buttons[i].classList.add('selected-correct');
      indicator.innerHTML = checkIconSVG;
    } else if (i === selectedOptionIndex && !isCorrect) {
      // Highlight selected incorrect answer in red
      buttons[i].classList.add('selected-wrong');
      indicator.innerHTML = crossIconSVG;
    } else {
      // Dim other options
      buttons[i].classList.add('incorrect-dimmed');
    }
  }

  // Display answer explanation box
  showFeedback(isCorrect, currentQuestion.explanation);
}

// Timer ran out
function handleTimeout() {
  // If user has already made a selection when timer ends, submit it automatically
  if (selectedOptionIndex !== -1) {
    submitAnswer();
    return;
  }

  clearInterval(timerInterval);
  answerSubmitted = true;
  
  const currentQuestion = quizQuestions[currentQuestionIndex];

  // Disable options
  const buttons = optionsContainer.getElementsByClassName('option-btn');
  for (let btn of buttons) {
    btn.disabled = true;
  }

  // Toggle buttons
  submitBtn.classList.add('hide');
  nextBtn.classList.remove('hide');

  // Record user choice as a timeout
  userAnswers.push({
    question: currentQuestion.question,
    category: currentQuestion.category,
    options: currentQuestion.options,
    correctAnswerIndex: currentQuestion.answer,
    userAnswerIndex: -1,
    isCorrect: false,
    explanation: currentQuestion.explanation,
    timeout: true
  });

  // Highlight correct answer in green, dim others
  for (let i = 0; i < buttons.length; i++) {
    const indicator = document.getElementById(`ind-${i}`);
    buttons[i].classList.remove('selected-active');
    if (i === currentQuestion.answer) {
      buttons[i].classList.add('selected-correct');
      indicator.innerHTML = checkIconSVG;
    } else {
      buttons[i].classList.add('incorrect-dimmed');
    }
  }

  showFeedback(false, currentQuestion.explanation, true);
}

// Show correct/wrong explanation card
function showFeedback(isCorrect, explanation, isTimeout = false) {
  feedbackBox.classList.remove('hide');
  
  if (isCorrect) {
    feedbackBox.classList.add('correct-feedback');
    feedbackTitle.innerText = "Correct Answer!";
    feedbackIcon.innerHTML = `<span style="color: var(--success); font-size: 1.5rem; line-height: 1;">✓</span>`;
  } else {
    feedbackBox.classList.add('wrong-feedback');
    feedbackTitle.innerText = isTimeout ? "Time's Up!" : "Incorrect Answer!";
    feedbackIcon.innerHTML = `<span style="color: var(--error); font-size: 1.5rem; line-height: 1;">✗</span>`;
  }

  explanationText.innerText = explanation;
  nextBtn.classList.remove('hide');
}

// Load next question or transition to results
function nextQuestion() {
  currentQuestionIndex++;
  
  if (currentQuestionIndex < quizQuestions.length) {
    showQuestion();
  } else {
    // Fill the final linear progress bar to 100%
    progressBar.style.width = '100%';
    endQuiz();
  }
}

// Quiz ended - render results dashboard
function endQuiz() {
  quizView.classList.add('hide');
  resultsView.classList.remove('hide');

  // Celebrate or encourage the player
  const percentage = Math.round((score / quizQuestions.length) * 100);
  let message = "";
  if (percentage === 100) {
    message = `Amazing, ${username}! Perfect score! 🏆`;
  } else if (percentage >= 80) {
    message = `Brilliant work, ${username}! Keep it up! 🌟`;
  } else if (percentage >= 50) {
    message = `Good effort, ${username}! Practice makes perfect. 👍`;
  } else {
    message = `Keep learning, ${username}! Try again to boost your score. 💪`;
  }
  completionMessage.innerText = message;

  // Final scores text
  finalScore.innerText = `${score} / ${quizQuestions.length}`;
  finalPercentage.innerText = `${percentage}%`;

  // Draw circular scores progress
  // Stroke-dasharray values are mapped directly to percentage
  setTimeout(() => {
    scoreCircleFill.style.strokeDasharray = `${percentage}, 100`;
  }, 100);

  // Set card stats
  statsCorrect.innerText = score;
  statsIncorrect.innerText = quizQuestions.length - score;
  statsAccuracy.innerText = `${percentage}%`;

  // Render question review lists
  renderReviewList();
}

// Render the detailed list of answers for summary review
function renderReviewList() {
  reviewList.innerHTML = '';

  userAnswers.forEach((ans, idx) => {
    const reviewItem = document.createElement('div');
    reviewItem.className = 'review-item';

    // Status Badge & Title
    let statusClass = "incorrect";
    let statusLabel = "Wrong";
    
    if (ans.isCorrect) {
      statusClass = "correct";
      statusLabel = "Correct";
    } else if (ans.timeout) {
      statusLabel = "Timeout";
    }

    const userSelectedText = ans.timeout ? "No selection (Timeout)" : ans.options[ans.userAnswerIndex];
    const correctText = ans.options[ans.correctAnswerIndex];

    reviewItem.innerHTML = `
      <div class="review-q-header">
        <h4 class="review-q-title">${idx + 1}. ${ans.question}</h4>
        <span class="review-badge ${statusClass}">${statusLabel}</span>
      </div>
      <div class="review-ans-row">
        <div class="review-ans-item">
          <span class="review-ans-lbl">Your Answer:</span>
          <span class="review-ans-val ${ans.isCorrect ? 'correct-text' : 'wrong-text'}">${userSelectedText}</span>
        </div>
        ${!ans.isCorrect ? `
        <div class="review-ans-item">
          <span class="review-ans-lbl">Correct Answer:</span>
          <span class="review-ans-val correct-text">${correctText}</span>
        </div>
        ` : ''}
      </div>
      <p class="review-explanation"><strong>Explanation:</strong> ${ans.explanation}</p>
    `;

    reviewList.appendChild(reviewItem);
  });
}

// Return to start screen
function resetToStart() {
  resultsView.classList.add('hide');
  startView.classList.remove('hide');
  usernameInput.value = '';
  categorySelect.selectedIndex = 0;
}
