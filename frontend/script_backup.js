/* =========================================================
   STOP OLD ANIMATION VOICE
   ========================================================= */

speechSynthesis.cancel();

document.addEventListener(
    "visibilitychange",
    function () {

        if (document.hidden) {
            speechSynthesis.cancel();
        }

    }
);

window.addEventListener(
    "beforeunload",
    function () {
        speechSynthesis.cancel();
    }
);


/* =========================================================
   AI TUTOR - MAIN SCRIPT
   Dynamic Educational Visual Animation Engine
   ========================================================= */


/* =========================================================
   BASIC ELEMENTS
   ========================================================= */

const questionInput = document.getElementById("question");
const sendBtn = document.getElementById("send-btn");
const chatBox = document.getElementById("chat-box");
function escapeHTML(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}
function scrollToBottom() {
    if (chatBox) {
        chatBox.scrollTop = chatBox.scrollHeight;
    }
}
const sidebar = document.querySelector(".sidebar");
const sidebarToggle = document.getElementById("sidebar-toggle");
const newChatBtn = document.getElementById("new-chat-btn");
const chatList = document.getElementById("chat-list");

const micBtn = document.getElementById("mic-btn");

/* =========================================================
   MICROPHONE INPUT
   ========================================================= */

if (micBtn) {

    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    if (SpeechRecognition) {

        const recognition = new SpeechRecognition();

        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.lang =
            navigator.language === "hi-IN"
                ? "hi-IN"
                : "en-IN";

        recognition.onstart = function () {
            micBtn.textContent = "🔴";
        };

        recognition.onresult = function (event) {

            const transcript =
                event.results[0][0].transcript;

            questionInput.value = transcript;

            questionInput.focus();
        };

        recognition.onerror = function (event) {

            console.error(
                "MIC ERROR:",
                event.error
            );

            micBtn.textContent = "🎤";
        };

        recognition.onend = function () {
            micBtn.textContent = "🎤";
        };

        micBtn.addEventListener(
            "click",
            function () {

                try {
                    recognition.start();
                } catch (error) {
                    console.error(
                        "MIC START ERROR:",
                        error
                    );
                }

            }
        );

    } else {

        micBtn.addEventListener(
            "click",
            function () {

                alert(
                    "Voice input is not supported in this browser."
                );

            }
        );

    }
}
/* =========================================================
   CHAT HISTORY
   ========================================================= */

let chatHistory =
    JSON.parse(localStorage.getItem("chatHistory")) || [];

const savedCurrentChatIndex =
    localStorage.getItem("currentChatIndex");

let currentChatIndex =
    savedCurrentChatIndex === null
        ? -1
        : Number(savedCurrentChatIndex);

if (
    currentChatIndex < 0 ||
    currentChatIndex >= chatHistory.length ||
    Number.isNaN(currentChatIndex)
) {
    currentChatIndex = -1;
}


/* =========================================================
   SAVE HISTORY
   ========================================================= */

function saveHistory() {

    localStorage.setItem(
        "chatHistory",
        JSON.stringify(chatHistory)
    );

    if (currentChatIndex >= 0) {

        localStorage.setItem(
            "currentChatIndex",
            currentChatIndex.toString()
        );

    } else {

        localStorage.removeItem(
            "currentChatIndex"
        );

    }
}


/* =========================================================
   DISPLAY HISTORY
   ========================================================= */

function displayHistory() {

    if (!chatList) {
        return;
    }

    chatList.innerHTML = "";

    const sortedChats =
        chatHistory
            .map((chat, index) => ({
                chat,
                index
            }))
            .sort((a, b) => {

                if (
                    Boolean(b.chat.pinned) !==
                    Boolean(a.chat.pinned)
                ) {
                    return b.chat.pinned ? 1 : -1;
                }

                return a.index - b.index;
            });


    sortedChats.forEach(itemData => {

        const chat = itemData.chat;
        const index = itemData.index;

        if (chat.archived) {
            return;
        }


        const item =
            document.createElement("div");

        item.className =
            "chat-list-item";


        if (chat.pinned) {
            item.classList.add("pinned-chat");
        }


        item.innerHTML = `
            <span class="chat-title">
                ${escapeHTML(chat.title)}
            </span>

            <button
                class="chat-menu"
                title="Chat options">
                ⋯
            </button>

            <div class="chat-options">

                <button class="pin-option">
                    ${chat.pinned ? "📌 Unpin" : "📌 Pin"}
                </button>

                <button class="rename-option">
                    ✏️ Rename
                </button>

                <button class="archive-option">
                    🗄️ Archive
                </button>

                <button class="share-option">
                    🔗 Share
                </button>

                <button class="delete-option">
                    🗑️ Delete
                </button>

            </div>
        `;


        const menuBtn =
            item.querySelector(".chat-menu");

        const options =
            item.querySelector(".chat-options");


        menuBtn.addEventListener(
            "click",
            function(event) {

                event.stopPropagation();

                document
                    .querySelectorAll(".chat-options")
                    .forEach(menu => {

                        if (menu !== options) {
                            menu.classList.remove("show");
                        }

                    });

                options.classList.toggle("show");
            }
        );


        item.querySelector(".pin-option")
            .addEventListener(
                "click",
                function(event) {

                    event.stopPropagation();

                    chatHistory[index].pinned =
                        !chatHistory[index].pinned;

                    saveHistory();
                    displayHistory();
                }
            );


        item.querySelector(".rename-option")
            .addEventListener(
                "click",
                function(event) {

                    event.stopPropagation();

                    const newName =
                        prompt(
                            "Enter new chat name:",
                            chat.title
                        );

                    if (
                        newName &&
                        newName.trim() !== ""
                    ) {

                        chatHistory[index].title =
                            newName.trim();

                        saveHistory();
                        displayHistory();
                    }
                }
            );


        item.querySelector(".archive-option")
            .addEventListener(
                "click",
                function(event) {

                    event.stopPropagation();

                    chatHistory[index].archived = true;

                    if (
                        currentChatIndex === index
                    ) {

                        currentChatIndex = -1;
                        chatBox.innerHTML = "";
                    }

                    saveHistory();
                    displayHistory();
                }
            );


        item.querySelector(".share-option")
            .addEventListener(
                "click",
                async function(event) {

                    event.stopPropagation();

                    const text =
                        createShareText(chat);

                    try {

                        await navigator.clipboard.writeText(
                            text
                        );

                        alert(
                            "✅ Chat conversation copied!"
                        );

                    } catch (error) {

                        alert(
                            "❌ Could not copy the chat."
                        );

                        console.error(error);
                    }
                }
            );


        item.querySelector(".delete-option")
            .addEventListener(
                "click",
                function(event) {

                    event.stopPropagation();

                    const confirmDelete =
                        confirm(
                            "Delete this chat?"
                        );

                    if (!confirmDelete) {
                        return;
                    }

                    chatHistory.splice(
                        index,
                        1
                    );

                    if (
                        currentChatIndex === index
                    ) {

                        currentChatIndex = -1;
                        chatBox.innerHTML = "";

                    } else if (
                        currentChatIndex > index
                    ) {

                        currentChatIndex--;
                    }

                    saveHistory();
                    displayHistory();
                }
            );


        item.addEventListener(
            "click",
            function() {
                openChat(index);
            }
        );


        chatList.appendChild(item);

    });
}


/* =========================================================
   OPEN CHAT
   ========================================================= */

function openChat(index) {

    if (
        index < 0 ||
        index >= chatHistory.length
    ) {
        return;
    }

    currentChatIndex = index;

    saveHistory();

    chatBox.innerHTML = "";

    const selectedChat =
        chatHistory[index];


    selectedChat.messages.forEach(
        message => {

            if (
                message.role === "user"
            ) {

                addUserMessage(
                    message.content
                );
            }

            if (
                message.role === "assistant"
            ) {

                addAssistantMessage(
                    message
                );
            }

        }
    );


    if (sidebar) {
        sidebar.classList.remove("open");
    }

    scrollToBottom();
}


/* =========================================================
   USER MESSAGE
   ========================================================= */

function addUserMessage(content) {

    const userDiv =
        document.createElement("div");

    userDiv.className =
        "user-message";

    userDiv.innerHTML =
        `<b>You:</b> ${escapeHTML(content)}`;

    chatBox.appendChild(userDiv);
}


/* =========================================================
   ASSISTANT MESSAGE
   ========================================================= */

function addAssistantMessage(message) {
if (
    typeof message === "object" &&
    message.image_requested &&
    message.image_data
) {
    const aiDiv = document.createElement("div");

    aiDiv.className = "ai-message";

    aiDiv.innerHTML = `
        <b>AI Tutor:</b><br>

        <div class="generated-image-container">
            <img
                src="${message.image_data}"
                class="generated-ai-image"
                alt="AI generated educational image"
            >
        </div>
    `;

    chatBox.appendChild(aiDiv);

    return;
}
    const content =
        typeof message === "string"
            ? message
            : message.content || "";

    const animationRequested =
        typeof message === "object" &&
        Boolean(message.animation_requested);


    const aiDiv =
        document.createElement("div");

    aiDiv.className =
        "ai-message";


    aiDiv.innerHTML = `
        <b>AI Tutor:</b><br>

        <div class="answer-content">
            ${marked.parse(content)}
        </div>

        ${
            animationRequested
                ? createAnimationHTML(message)
                : ""
        }

        <button class="listen-btn">
            🔊 Listen
        </button>

        <button class="stop-btn">
            🔇 Stop
        </button>
    `;


    chatBox.appendChild(aiDiv);


    if (animationRequested) {

        setupDynamicAnimation(
            aiDiv.querySelector(
                ".animation-box"
            ),
            message.animation_plan
        );
    }


    setupSpeechButtons(
        aiDiv,
        content
    );
}


/* =========================================================
   ANIMATION HTML
   ========================================================= */

function createAnimationHTML(message) {

    return `
        <div class="animation-box">

            <div class="animation-title">
                🎬
                ${escapeHTML(
                    message.topic ||
                    "Visual Explanation"
                )}
            </div>

            <div class="general-animation-stage"></div>

            <div class="animation-step">
                Ready to start...
            </div>

            <div class="animation-controls">

                <button class="animation-play-btn">
                    ▶ Play
                </button>

                <button class="animation-reset-btn">
                    ↻ Reset
                </button>

            </div>

        </div>
    `;
}


/* =========================================================
   SPEECH BUTTONS
   ========================================================= */

function setupSpeechButtons(
    container,
    content
) {

    const listenBtn =
        container.querySelector(
            ".listen-btn"
        );

    const stopBtn =
        container.querySelector(
            ".stop-btn"
        );


    if (listenBtn) {

        listenBtn.addEventListener(
            "click",
            function() {

                speakText(
                    content,
                    detectLanguage(content)
                );

            }
        );
    }


    if (stopBtn) {

        stopBtn.addEventListener(
            "click",
            function() {

                if (
                    "speechSynthesis" in window
                ) {

                    speechSynthesis.cancel();

                }

            }
        );
    }
}


/* =========================================================
   NEW CHAT
   ========================================================= */

if (newChatBtn) {

    newChatBtn.addEventListener(
        "click",
        function() {

            currentChatIndex = -1;

            chatBox.innerHTML = "";

            questionInput.value = "";

            saveHistory();

            if (sidebar) {
                sidebar.classList.remove("open");
            }

            questionInput.focus();

        }
    );
}
/* =========================================================
   GENERATE IMAGE
   ========================================================= */

async function generateImage(question) {

    speechSynthesis.cancel();

    const loading =
        document.createElement("div");

    loading.className =
        "ai-message";

    loading.innerHTML =
        "<b>AI Tutor:</b><br>Generating image... 🖼️";

    chatBox.appendChild(loading);

    scrollToBottom();


    try {

        const response =
            await fetch(
                "http://127.0.0.1:8000/generate-image",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        question: question
                    })
                }
            );


        if (!response.ok) {

            throw new Error(
                "Image server returned " +
                response.status
            );
        }


        const data =
            await response.json();


        console.log(
            "IMAGE RESPONSE:",
            data
        );


        if (!data.success) {

            throw new Error(
                data.message ||
                "Image generation failed."
            );
        }


        loading.innerHTML = `
            <b>AI Tutor:</b><br>

            <div class="generated-image-container">

                <img
                    src="${data.image_data}"
                    class="generated-ai-image"
                    alt="AI generated educational image"
                >

            </div>
        `;


        scrollToBottom();


        return data;


    } catch (error) {

        loading.innerHTML = `
            <b>AI Tutor:</b><br>

            ❌ Image generation error:
            ${escapeHTML(error.message)}
        `;

        console.error(
            "IMAGE GENERATION ERROR:",
            error
        );

        return null;
    }
}


/* =========================================================
   ASK AI
   ========================================================= */

async function askAI() {

    speechSynthesis.cancel();


    const question =
        questionInput.value.trim();


    if (question === "") {
        return;
    }


    if (currentChatIndex === -1) {

        chatHistory.push({

            title: question,

            messages: [],

            pinned: false,

            archived: false

        });


        currentChatIndex =
            chatHistory.length - 1;


        saveHistory();

        displayHistory();
    }


    addUserMessage(question);

    questionInput.value = "";


    chatHistory[currentChatIndex]
        .messages.push({

            role: "user",

            content: question

        });


    saveHistory();


    const loading =
        document.createElement("div");

    loading.className =
        "ai-message";

    loading.innerHTML =
        "<b>AI Tutor:</b> Thinking... 🤔";

    chatBox.appendChild(loading);

    scrollToBottom();


    try {

        const response =
            await fetch(
                "http://127.0.0.1:8000/ask",
                {

                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        question: question
                    })

                }
            );


        if (!response.ok) {

            throw new Error(
                "Server returned " +
                response.status
            );
        }


        const text =
            await response.text();


        console.log(
            "RAW BACKEND RESPONSE:",
            text
        );


        const data =
            JSON.parse(text);


        console.log(
            "BACKEND RESPONSE:",
            data
        );


        /* ===============================
           IMAGE MODE
           =============================== */

        if (data.image_requested) {

            loading.remove();

            const imageData =
                await generateImage(question);


            if (imageData &&
                imageData.success) {

                chatHistory[currentChatIndex]
                    .messages.push({

                        role: "assistant",

                        content: "",

                        image_requested: true,

                        image_data:
                            imageData.image_data,

                        topic:
                            data.topic ||
                            question

                    });


                saveHistory();

                displayHistory();

            }

            return;
        }


        /* ===============================
           NORMAL / ANIMATION MODE
           =============================== */

        loading.innerHTML = `

            <b>AI Tutor:</b><br>

            <div class="answer-content">

                ${marked.parse(
                    data.answer || ""
                )}

            </div>

            ${
                data.animation_requested
                    ? createAnimationHTML(data)
                    : ""
            }

            <button class="listen-btn">
                🔊 Listen
            </button>

            <button class="stop-btn">
                🔇 Stop
            </button>

        `;


        if (data.animation_requested) {

            setupDynamicAnimation(

                loading.querySelector(
                    ".animation-box"
                ),

                data.animation_plan,

                false

            );
        }


        chatHistory[currentChatIndex]
            .messages.push({

                role: "assistant",

                content:
                    data.answer || "",

                animation_requested:
                    Boolean(
                        data.animation_requested
                    ),

                image_requested: false,

                topic:
                    data.topic || "",

                animation_plan:
                    data.animation_plan || ""

            });


        saveHistory();

        displayHistory();


        setupSpeechButtons(
            loading,
            data.answer || ""
        );


        scrollToBottom();


    } catch (error) {

        loading.innerHTML = `

            <b>AI Tutor:</b><br>

            ❌ Error:
            ${escapeHTML(error.message)}

        `;


        console.error(
            "ACTUAL ERROR:",
            error
        );
    }
}


/* =========================================================
   DYNAMIC ANIMATION SETUP
   ========================================================= */

function setupDynamicAnimation(
    box,
    animationPlan,
    autoPlay = false
) {

    if (!box) {
        return;
    }


    box.animationTimers = [];


    let plan =
        animationPlan;


    if (typeof plan === "string") {

        try {

            plan =
                JSON.parse(plan);

        } catch (error) {

            console.error(
                "Animation plan error:",
                error
            );

            return;
        }
    }


    if (
        !plan ||
        !Array.isArray(plan.steps)
    ) {

        console.error(
            "Invalid animation plan."
        );

        return;
    }


    box.animationPlan =
        plan;


    box.currentStep = 0;


    const playBtn =
        box.querySelector(
            ".animation-play-btn"
        );

    const resetBtn =
        box.querySelector(
            ".animation-reset-btn"
        );


    if (playBtn) {

        playBtn.addEventListener(
            "click",
            function() {

                playDynamicAnimation(
                    box
                );

            }
        );
    }


    if (resetBtn) {

        resetBtn.addEventListener(
            "click",
            function() {

                resetDynamicAnimation(
                    box
                );

            }
        );
    }


    resetDynamicAnimation(box);


    if (autoPlay) {

        setTimeout(
            function() {

                playDynamicAnimation(
                    box
                );

            },
            500
        );

    }
}
function resetDynamicAnimation(box) {
    if (!box) return;

    if (box.animationTimers) {
        box.animationTimers.forEach(timer => clearTimeout(timer));
        box.animationTimers = [];
    }

    box.currentStep = 0;

    const stage = box.querySelector(".general-animation-stage");
    const stepText = box.querySelector(".animation-step");

    if (stage) {
        stage.innerHTML = "";
    }

    if (stepText) {
        stepText.textContent = "Ready to start...";
    }
}

function playDynamicAnimation(box) {
    if (!box || !box.animationPlan) return;

    if (box.animationTimers) {
        box.animationTimers.forEach(timer => clearTimeout(timer));
        box.animationTimers = [];
    }

    const steps = box.animationPlan.steps || [];
    const scene = box.animationPlan.visual_scene;

    const stage = box.querySelector(".general-animation-stage");
    const stepText = box.querySelector(".animation-step");

    if (!stage || !stepText || steps.length === 0) return;

    stage.innerHTML = "";

    const visualStage = document.createElement("div");
    visualStage.className = "svg-animation-stage";

    stage.appendChild(visualStage);

    const svgNS = "http://www.w3.org/2000/svg";

    const svg = document.createElementNS(svgNS, "svg");

    svg.setAttribute("viewBox", "0 0 1000 500");
    svg.setAttribute("class", "animation-svg");

    visualStage.appendChild(svg);

    const visualItems = [];

    if (scene && Array.isArray(scene.elements)) {

        scene.elements.forEach(element => {

            const shape = element.shape || "rectangle";

            const x = (element.x || 10) * 10;
            const y = (element.y || 10) * 5;

            const width = (element.width || 10) * 10;
            const height = (element.height || 10) * 5;

            let visual;

            if (shape === "circle") {

                visual = document.createElementNS(
                    svgNS,
                    "circle"
                );

                visual.setAttribute("cx", x + width / 2);
                visual.setAttribute("cy", y + height / 2);
                visual.setAttribute(
                    "r",
                    Math.min(width, height) / 2
                );

            } else if (shape === "ellipse") {

                visual = document.createElementNS(
                    svgNS,
                    "ellipse"
                );

                visual.setAttribute("cx", x + width / 2);
                visual.setAttribute("cy", y + height / 2);
                visual.setAttribute("rx", width / 2);
                visual.setAttribute("ry", height / 2);

            } else if (
                shape === "line" ||
                shape === "beam" ||
                shape === "wire"
            ) {

                visual = document.createElementNS(
                    svgNS,
                    "line"
                );

                visual.setAttribute("x1", x);
                visual.setAttribute("y1", y);
                visual.setAttribute("x2", x + width);
                visual.setAttribute("y2", y + height);

            } else {

                visual = document.createElementNS(
                    svgNS,
                    "rect"
                );

                visual.setAttribute("x", x);
                visual.setAttribute("y", y);
                visual.setAttribute("width", width);
                visual.setAttribute("height", height);
                visual.setAttribute("rx", 8);
            }

            visual.classList.add("svg-object");
            visual.classList.add("svg-hidden");

            const objectName =
                (element.name || "").toLowerCase();

            visual.dataset.name = objectName;

            svg.appendChild(visual);

            let label = null;

            if (element.label || element.name) {

                label = document.createElementNS(
                    svgNS,
                    "text"
                );

                label.textContent =
                    element.label || element.name;

                label.setAttribute(
                    "x",
                    x + width / 2
                );

                label.setAttribute(
    "y",
    Math.max(25, y - 12)
);

                label.setAttribute(
                    "text-anchor",
                    "middle"
                );

                label.classList.add("svg-label");
                label.classList.add("svg-hidden");

                label.dataset.name = objectName;

                svg.appendChild(label);
            }

            visualItems.push({
                visual: visual,
                label: label,
                name: objectName
            });
        });
    }

    const particle = document.createElementNS(
        svgNS,
        "circle"
    );

    particle.setAttribute("r", "9");
    particle.classList.add("svg-particle");

    svg.appendChild(particle);

    steps.forEach((step, index) => {

        const timer = setTimeout(() => {

            visualItems.forEach(item => {

                item.visual.classList.remove("svg-active");

                const target =
                    (step.target || step.title || "")
                    .toLowerCase();

                const nameWords = item.name
    .split("_")
    .filter(word => word.length > 2);

const targetWords = target
    .split(" ")
    .filter(word => word.length > 2);

const isMatch =
    item.name.includes(target) ||
    target.includes(item.name) ||
    nameWords.some(word =>
        targetWords.includes(word)
    );

if (item.name && target && isMatch) {

    item.visual.classList.add("svg-visible");
    item.visual.classList.add("svg-active");

    if (item.label) {
        item.label.classList.add("svg-visible");
    }
}
            });
const matchedItems = visualItems.filter(item => {
    const target =
        (step.target || step.title || "").toLowerCase();

    return item.name && target && (
        item.name.includes(target) ||
        target.includes(item.name)
    );
});

if (matchedItems.length === 0) {
    visualItems
        .slice(0, Math.min(index + 1, visualItems.length))
        .forEach(item => {
            item.visual.classList.add("svg-visible");

            if (item.label) {
                item.label.classList.add("svg-visible");
            }
        });
}
            const progress =
                steps.length === 1
                    ? 0.5
                    : index / (steps.length - 1);

            particle.setAttribute(
                "cx",
                100 + progress * 800
            );

            particle.setAttribute(
                "cy",
                250
            );

            stepText.textContent =
                step.explanation ||
                step.action ||
                step.title ||
                "Explaining this step...";
                // Voice will speak only when animation plays
if ("speechSynthesis" in window) {
    speechSynthesis.cancel();

    speakText(
        stepText.textContent,
        detectLanguage(stepText.textContent)
    );
}


            box.currentStep = index;

        }, index * 3000);

        box.animationTimers.push(timer);
    });
}
/* =========================================================
   SEND BUTTON
   ========================================================= */

if (sendBtn) {
    sendBtn.addEventListener(
        "click",
        askAI
    );
}


/* =========================================================
   ENTER KEY
   ========================================================= */

if (questionInput) {
    questionInput.addEventListener(
        "keydown",
        function(event) {

            if (event.key === "Enter") {
                askAI();
            }

        }
    );
}
if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener("click", function () {
        sidebar.classList.toggle("open");
    });
}

/* =========================================================
   RESTORE LAST CHAT ON PAGE LOAD
   ========================================================= */

displayHistory();

if (
    currentChatIndex >= 0 &&
    currentChatIndex < chatHistory.length
) {
    openChat(currentChatIndex);
}
function detectLanguage(text) {
    const hindiPattern = /[\u0900-\u097F]/;

    if (hindiPattern.test(text)) {
        return "hi-IN";
    }

    return "en-IN";
}


function speakText(text, language = "en-IN") {

    if (!("speechSynthesis" in window)) {
        console.error("Speech synthesis is not supported.");
        return;
    }

    if (!text || text.trim() === "") {
        return;
    }

    const speech =
        new SpeechSynthesisUtterance(text);

    speech.lang = language;
    speech.rate = 0.85;
    speech.pitch = 1;
    speech.volume = 1;

    window.speechSynthesis.cancel();

    window.speechSynthesis.speak(speech);
}