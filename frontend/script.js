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
   Dynamic Visual Animation Engine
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
   IMAGE STORAGE - INDEXEDDB
   ========================================================= */

const IMAGE_DB_NAME = "AITutorImageDB";
const IMAGE_STORE_NAME = "images";

function openImageDB() {

    return new Promise((resolve, reject) => {

        const request =
            indexedDB.open(
                IMAGE_DB_NAME,
                1
            );

        request.onupgradeneeded = function() {

            const db =
                request.result;

            if (
                !db.objectStoreNames.contains(
                    IMAGE_STORE_NAME
                )
            ) {

                db.createObjectStore(
                    IMAGE_STORE_NAME
                );

            }

        };

        request.onsuccess = function() {

            resolve(
                request.result
            );

        };

        request.onerror = function() {

            reject(
                request.error
            );

        };

    });

}


/* =========================================================
   SAVE IMAGE
   ========================================================= */

async function saveImageToDB(imageData) {

    if (!imageData) {
        return null;
    }

    const db =
        await openImageDB();

    const imageId =
        "img_" +
        (
            crypto.randomUUID
                ? crypto.randomUUID()
                : Date.now() +
                  "_" +
                  Math.random()
        );

    return new Promise(
        (resolve, reject) => {

            const transaction =
                db.transaction(
                    IMAGE_STORE_NAME,
                    "readwrite"
                );

            const store =
                transaction.objectStore(
                    IMAGE_STORE_NAME
                );

            store.put(
                imageData,
                imageId
            );

            transaction.oncomplete =
                function() {

                    db.close();

                    resolve(
                        imageId
                    );

                };

            transaction.onerror =
                function() {

                    db.close();

                    reject(
                        transaction.error
                    );

                };

        }
    );

}


/* =========================================================
   GET IMAGE
   ========================================================= */

async function getImageFromDB(imageId) {

    if (!imageId) {
        return null;
    }

    const db =
        await openImageDB();

    return new Promise(
        (resolve, reject) => {

            const transaction =
                db.transaction(
                    IMAGE_STORE_NAME,
                    "readonly"
                );

            const store =
                transaction.objectStore(
                    IMAGE_STORE_NAME
                );

            const request =
                store.get(
                    imageId
                );

            request.onsuccess =
                function() {

                    db.close();

                    resolve(
                        request.result || null
                    );

                };

            request.onerror =
                function() {

                    db.close();

                    reject(
                        request.error
                    );

                };

        }
    );

}
/* =========================================================
   MIGRATE OLD IMAGES TO INDEXEDDB
   ========================================================= */

async function migrateOldImages() {

    try {

        for (const chat of chatHistory) {

            for (const message of chat.messages) {

                if (
                    message.image_data &&
                    !message.image_id
                ) {

                    const imageId =
                        await saveImageToDB(
                            message.image_data
                        );

                    if (imageId) {

                        message.image_id = imageId;

                        // Remove large Base64 data
                        // after successful IndexedDB save
                        delete message.image_data;

                        console.log(
                            "IMAGE MIGRATED:",
                            imageId
                        );

                    }

                } else if (
                    message.image_data &&
                    message.image_id
                ) {

                    // Image already exists in IndexedDB
                    delete message.image_data;

                }

            }

        }

        // Save lightweight chat history
        

        console.log(
            "IMAGE MIGRATION COMPLETED"
        );

    } catch (error) {

        console.error(
            "IMAGE MIGRATION FAILED:",
            error
        );

    }

}
/* WAIT FOR IMAGE MIGRATION */

const imageMigrationReady =
    migrateOldImages();
/* =========================================================
   SAVE HISTORY
   ========================================================= */

async function saveHistory() {

    try {

        // Wait until image migration completes
        await imageMigrationReady;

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

    } catch (error) {

        console.error(
            "SAVE HISTORY FAILED:",
            error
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
const animationFrameMessages = new WeakMap();

window.addEventListener("message", (event) => {

    if (event.data?.type === "REMOTION_NARRATION") {
        const frame = Array.from(
            document.querySelectorAll(".remotion-player-frame")
        ).find(frame => frame.contentWindow === event.source);

        if (!frame) {
            return;
        }

        const caption = frame
            .closest(".animation-box")
            ?.querySelector(".animation-caption");

        if (caption) {
            caption.textContent = event.data.narration || "";
        }

        speakText(
            event.data.narration,
            event.data.narrationLanguage || "en-IN"
        );
        return;
    }

    if (
        event.data?.type === "REMOTION_PAUSE" ||
        event.data?.type === "REMOTION_STOP"
    ) {
        const frame = Array.from(
            document.querySelectorAll(".remotion-player-frame")
        ).find(frame => frame.contentWindow === event.source);

        if (!frame) {
            return;
        }

        if (event.data.type === "REMOTION_PAUSE") {
            window.speechSynthesis?.pause();
        } else {
            window.speechSynthesis?.cancel();
        }

        return;
    }

    if (event.data?.type === "REMOTION_READY") {

        console.log("REMOTION IS READY");

        const frames = document.querySelectorAll(
            ".remotion-player-frame"
        );

        const frame = Array.from(frames).find(
            frame => frame.contentWindow === event.source
        );

        if (!frame) {
            console.log("REMOTION FRAME NOT FOUND");
            return;
        }

        const message =
            animationFrameMessages.get(frame);

        if (!message) {
            console.log("NO ANIMATION MESSAGE FOR THIS FRAME");
            return;
        }

        console.log(
            "RESENDING CORRECT ANIMATION:",
            message.topic
        );

        sendAnimationPlanToRemotion(
            message,
            frame
        );
    }
});
async function sendAnimationPlanToRemotion(message, frame) {

    if (
        !message ||
        !message.animation_requested ||
        !message.animation_plan ||
        !frame ||
        !frame.contentWindow
    ) {
        return;
    }

    console.log(
        "SENDING TO REMOTION:",
        message.topic
    );

    let animationSprite =
        message.animation_sprite_data || null;

    if (!animationSprite && message.animation_sprite_id) {

        try {

            animationSprite =
                await getImageFromDB(
                    message.animation_sprite_id
                );

        } catch (error) {

            console.error(
                "REMOTION SPRITE LOAD FAILED:",
                error
            );

        }
    }

    if (!frame.contentWindow) {
        return;
    }

    frame.contentWindow.postMessage(
        {
            type: "AI_TUTOR_ANIMATION_PLAN",
            title: message.topic || "AI Tutor",
            animationPlan: message.animation_plan,
            animationSprite: animationSprite,
            narrationLanguage:
                message.narration_language || "en-IN"
        },
        "http://localhost:5173"
    );
}
/* =========================================================
   ASSISTANT MESSAGE
   ========================================================= */

function addAssistantMessage(message) {

    const content =
        typeof message === "string"
            ? message
            : message.content || "";

    const animationRequested =
        typeof message === "object" &&
        Boolean(message.animation_requested);

    const imageRequested =
        typeof message === "object" &&
        Boolean(
            message.image_requested &&
            (message.image_id || message.image_data)
        );

    const aiDiv =
        document.createElement("div");

    aiDiv.className = "ai-message";

    aiDiv.innerHTML = `
        <b>AI Tutor:</b><br>

        ${
            content
                ? `
                <div class="answer-content">
                    ${marked.parse(content)}
                </div>
                `
                : ""
        }

        ${
            imageRequested
                ? `
                <div class="generated-image-container">
                    <img
                        class="generated-ai-image"
                        alt="AI generated educational image"
                    >
                </div>
                `
                : ""
        }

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

    /* LOAD IMAGE */

    if (imageRequested) {

        const imageElement =
            aiDiv.querySelector(".generated-ai-image");

        const loadImage =
            message.image_data
                ? Promise.resolve(message.image_data)
                : getImageFromDB(message.image_id);

        loadImage
            .then(imageData => {

                if (imageData && imageElement) {
                    imageElement.src = imageData;
                }

            })
            .catch(error => {

                console.error(
                    "IMAGE LOAD FAILED:",
                    error
                );

            });
    }

    /* ANIMATION */

    if (animationRequested) {

        const frame =
            aiDiv.querySelector(".remotion-player-frame");

        if (frame) {

            animationFrameMessages.set(
                frame,
                message
            );

            frame.addEventListener(
                "load",
                () => {

                    sendAnimationPlanToRemotion(
                        message,
                        frame
                    );

                },
                { once: true }
            );
        }
    }

    /* VOICE */

    if (content) {

        setupSpeechButtons(
            aiDiv,
            content
        );

    }

    scrollToBottom();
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

            <div class="remotion-animation-container">
                <iframe
                    class="remotion-player-frame"
                    src="http://localhost:5173/"
                    title="AI Tutor Animation"
                    style="width:100%; height:560px; border:0;"
                    allow="autoplay"
                ></iframe>
            </div>

            <div class="animation-caption" aria-live="polite">
                Play the animation to hear its explanation.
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
console.log("Listen button clicked");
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

async function generateImage(question, sprite = false) {

    speechSynthesis.cancel();

    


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
                        question: question,
                        sprite: sprite
                    })
                }
            );


        if (!response.ok) {

    const errorText = await response.text();

    console.error(
        "IMAGE SERVER ERROR:",
        errorText
    );

    throw new Error(
        "Image server returned " +
        response.status +
        ": " +
        errorText
    );
}

const data =
    await response.json();

        console.log(
            "IMAGE RESPONSE:",
            data
        );


        if (!data.success) {

    console.error(
        "CLOUDFLARE DETAILS:",
        data.details
    );

    throw new Error(
        data.message +
        "\n" +
        (data.details || "")
    );
}


        


        return data;


    } catch (error) {

        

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


    // ===============================
    // DIRECT IMAGE REQUEST
    // ===============================

    const directImageRequest =
        /\b(generate|create|make|show)\b.*\b(image|picture|visual|diagram)\b/i.test(question);

    const animationAlsoRequested =
        /\banimation\b|\banimated\b|\bstep[- ]by[- ]step animation\b/i.test(question);


    // Only handle image directly when the user
    // did NOT also request animation.

    if (
        directImageRequest &&
        !animationAlsoRequested
    ) {
        const imageData =
            await generateImage(question);

        if (
            imageData &&
            imageData.success
        ) {

            // Wait for old image migration
            await imageMigrationReady;

            const imageId =
                await saveImageToDB(
                    imageData.image_data
                );

            const imageMessage = {

                role: "assistant",

                content: "",

                image_requested: Boolean(imageId),

                image_id: imageId,

                animation_requested: false,

                topic: question

            };

            chatHistory[currentChatIndex]
                .messages.push(imageMessage);

            saveHistory();

            // Display image immediately
            addAssistantMessage({
                ...imageMessage,
                image_data: imageData.image_data
            });

        } else {

            const errorMessage =
                document.createElement("div");

            errorMessage.className =
                "ai-message";

            errorMessage.innerHTML =
                "<b>AI Tutor:</b><br>❌ Image generate नहीं हो पाई।";

            chatBox.appendChild(
                errorMessage
            );

            scrollToBottom();
        }

        return;
    }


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

        loading.remove();

        let generatedImage = null;


        const visualAnimationRequested =
            data.animation_requested &&
            data.animation_type === "visual";

        if (data.image_requested || visualAnimationRequested) {
            generatedImage = await generateImage(
                question,
                visualAnimationRequested
            );
        }
        console.log("IMAGE GENERATION RESULT:", generatedImage);


        // Wait for old image migration
        await imageMigrationReady;

        const imageData =
            generatedImage &&
            generatedImage.success
                ? generatedImage.image_data
                : "";

        let imageId = "";
        let animationSpriteId = "";

        if (imageData) {

            imageId =
                await saveImageToDB(imageData);

            if (visualAnimationRequested) {
                animationSpriteId = imageId;
            }
        }

        const assistantMessage = {

            role: "assistant",

            content:
                data.answer || "",

            animation_requested:
                Boolean(
                    data.animation_requested
                ),

            image_requested:
                Boolean(
                    data.image_requested &&
                    imageId
                ),

            image_id:
                data.image_requested ? imageId : "",

            animation_sprite_id:
                animationSpriteId,

            topic:
                data.topic || question,

            narration_language:
                data.narration_language || "en-IN",

            animation_plan: {
                ...(data.animation_plan || {}),
                animation_type:
                    data.animation_type || "none"
            }
        };

        chatHistory[currentChatIndex]
            .messages.push(
                assistantMessage
            );

        saveHistory();

        addAssistantMessage({
            ...assistantMessage,
            image_data: data.image_requested ? imageData : "",
            animation_sprite_data:
                visualAnimationRequested ? imageData : ""
        });

        scrollToBottom();
    } catch (error) {

        loading.remove();

        const errorMessage =
            document.createElement("div");

        errorMessage.className =
            "ai-message";

        errorMessage.innerHTML =
            "<b>AI Tutor:</b><br>❌ Error: " +
            escapeHTML(error.message);

        chatBox.appendChild(
            errorMessage
        );

        scrollToBottom();

        console.error(
            "ASK AI ERROR:",
            error
        );
    }
}

/* =========================================================
   DYNAMIC ANIMATION SETUP
   ========================================================= */
function executeUniversalAction(visualItems, step) {

    const action =
        String(step.action || "").toLowerCase();

    const target =
        String(step.target || "").toLowerCase().trim();

    const targets = visualItems.filter(item => {
    if (!target || !item.name) {
        return false;
    }

    const itemName = item.name.toLowerCase();

    if (
        itemName.includes(target) ||
        target.includes(itemName)
    ) {
        return true;
    }

    const targetWords = target
        .split(/\s+/)
        .filter(word => word.length > 2);

    return targetWords.some(word =>
        itemName.includes(word)
    );
});

    /* CREATE / SHOW */
    if (action === "create" || action === "show") {

        targets.forEach(item => {
            item.visual.classList.add("svg-visible");

            if (item.label) {
                item.label.classList.add("svg-visible");
            }
        });

        return;
    }


    /* HIGHLIGHT */
    if (action === "highlight" || action === "compare") {

        targets.forEach(item => {
            item.visual.classList.add("svg-visible");
            item.visual.classList.add("svg-active");

            if (item.label) {
                item.label.classList.add("svg-visible");
            }
        });

        return;
    }


    /* REMOVE HIGHLIGHT */
    if (action === "unhighlight") {

        targets.forEach(item => {
            item.visual.classList.remove("svg-active");
        });

        return;
    }


    /* CHANGE VALUE */
    if (action === "change_value") {

        targets.forEach(item => {

            item.visual.classList.add("svg-visible");

            if (item.label) {
                item.label.textContent =
                    `${item.name}: ${step.value}`;
                item.label.classList.add("svg-visible");
            }

        });

        return;
    }


    /* INSERT */
    if (action === "insert") {

        targets.forEach(item => {

            item.visual.classList.add("svg-visible");

            if (item.label) {
                item.label.textContent =
                    String(step.value ?? "");
                item.label.classList.add("svg-visible");
            }

        });

        return;
    }


    /* REMOVE */
    if (action === "remove") {

        targets.forEach(item => {

            item.visual.classList.remove("svg-visible");

            if (item.label) {
                item.label.classList.remove("svg-visible");
            }

        });

        return;
    }


    /* MOVE */
    if (action === "move") {

        targets.forEach(item => {

            if (step.to) {

    let newX;
    let newY;

    // If "to" is an object: { x, y }
    if (typeof step.to === "object") {

        newX = Number(step.to.x || 0);
        newY = Number(step.to.y || 0);

    }

    // If "to" is a target name: "leaf"
    else if (typeof step.to === "string") {

        const destination =
            visualItems.find(destinationItem => {

                const destinationName =
                    String(destinationItem.name || "").toLowerCase();

                const targetName =
                    step.to.toLowerCase().trim();

                return (
                    destinationName === targetName ||
                    destinationName.includes(targetName) ||
                    targetName.includes(destinationName)
                );
            });

        if (!destination) {
            console.log(
                "MOVE destination not found:",
                step.to
            );
            return;
        }

        newX =
            destination.x +
            (destination.width - item.width) / 2;

        newY =
            destination.y +
            (destination.height - item.height) / 2;
    }
                if (item.visual.tagName === "rect") {

    item.visual.setAttribute("x", newX);
    item.visual.setAttribute("y", newY);

} else if (item.visual.tagName === "circle") {

    item.visual.setAttribute(
        "cx",
        newX + item.width / 2
    );

    item.visual.setAttribute(
        "cy",
        newY + item.height / 2
    );

} else if (item.visual.tagName === "ellipse") {

    item.visual.setAttribute(
        "cx",
        newX + item.width / 2
    );

    item.visual.setAttribute(
        "cy",
        newY + item.height / 2
    );

} else if (item.visual.tagName === "line") {

    const dx = newX - item.x;
    const dy = newY - item.y;

    item.visual.setAttribute(
        "x1",
        Number(item.visual.getAttribute("x1")) + dx
    );

    item.visual.setAttribute(
        "y1",
        Number(item.visual.getAttribute("y1")) + dy
    );

    item.visual.setAttribute(
        "x2",
        Number(item.visual.getAttribute("x2")) + dx
    );

    item.visual.setAttribute(
        "y2",
        Number(item.visual.getAttribute("y2")) + dy
    );
}

                if (item.label) {

                    item.label.setAttribute(
                        "x",
                        newX + item.width / 2
                    );

                    item.label.setAttribute(
                        "y",
                        Math.max(25, newY - 12)
                    );
                }
                item.x=newX;
                item.y=newY;

            }

        });

        return;
    }


    /* CONNECT */
if (action === "connect") {

    const fromName =
        String(step.from || "").toLowerCase().trim();

    const toName =
        String(step.to || "").toLowerCase().trim();

    function findItem(name) {

        if (!name) {
            return null;
        }

        return visualItems.find(item => {

            const itemName =
                String(item.name || "").toLowerCase();

            return (
                itemName === name ||
                itemName.includes(name) ||
                name.includes(itemName)
            );
        });
    }

    const fromItem = findItem(fromName);
    const toItem = findItem(toName);

    if (!fromItem || !toItem) {

        console.log(
            "CONNECT target not found:",
            fromName,
            toName
        );

        return;
    }

    /* Make both objects visible */
    fromItem.visual.classList.add("svg-visible");
    toItem.visual.classList.add("svg-visible");

    if (fromItem.label) {
        fromItem.label.classList.add("svg-visible");
    }

    if (toItem.label) {
        toItem.label.classList.add("svg-visible");
    }

    /* Get the SVG */
    const svg =
        fromItem.visual.ownerSVGElement;

    if (!svg) {
        return;
    }

    /* Calculate centers */
    const startX =
        fromItem.x + fromItem.width / 2;

    const startY =
        fromItem.y + fromItem.height / 2;

    const endX =
        toItem.x + toItem.width / 2;

    const endY =
        toItem.y + toItem.height / 2;

    /* Create connection line */
    const connection =
        document.createElementNS(
            "http://www.w3.org/2000/svg",
            "line"
        );

    connection.setAttribute(
        "x1",
        startX
    );

    connection.setAttribute(
        "y1",
        startY
    );

    connection.setAttribute(
        "x2",
        endX
    );

    connection.setAttribute(
        "y2",
        endY
    );

    connection.setAttribute(
        "stroke",
        "#555"
    );

    connection.setAttribute(
        "stroke-width",
        "3"
    );
    connection.setAttribute(
    "marker-end",
    "url(#arrowhead)"
);

    connection.classList.add(
        "svg-connection"
    );

    svg.insertBefore(
        connection,
        svg.firstChild
    );

    return;
}


    console.log(
        "Unknown animation action:",
        action
    );
}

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
    box.animationStopped = true;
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

    if (!box || !box.animationPlan) {
        return;
    }

    box.animationStopped = false;

    if (box.animationTimers) {
        box.animationTimers.forEach(timer =>
            clearTimeout(timer)
        );
        box.animationTimers = [];
    }

    const steps =
        box.animationPlan.steps || [];

    const scene =
        box.animationPlan.visual_scene || {};

    const stage =
        box.querySelector(".general-animation-stage");

    const stepText =
        box.querySelector(".animation-step");

    if (!stage || !stepText || steps.length === 0) {
        return;
    }

    stage.innerHTML = "";

    /* =========================================
       SVG STAGE
    ========================================= */

    const svgNS =
        "http://www.w3.org/2000/svg";

    const svg =
        document.createElementNS(
            svgNS,
            "svg"
        );
        const defs =
    document.createElementNS(
        svgNS,
        "defs"
    );

const marker =
    document.createElementNS(
        svgNS,
        "marker"
    );

marker.setAttribute("id", "arrowhead");
marker.setAttribute("markerWidth", "8");
marker.setAttribute("markerHeight", "8");
marker.setAttribute("refX", "7");
marker.setAttribute("refY", "3.5");
marker.setAttribute("orient", "auto");
marker.setAttribute("markerUnits", "strokeWidth");

const arrow =
    document.createElementNS(
        svgNS,
        "path"
    );

arrow.setAttribute(
    "d",
    "M 0 0 L 7 3.5 L 0 7 z"
);

arrow.setAttribute(
    "fill",
    "#555"
);

marker.appendChild(arrow);
defs.appendChild(marker);
svg.appendChild(defs);

    svg.setAttribute(
        "viewBox",
        "0 0 450 400"
    );

    svg.classList.add(
        "animation-svg"
    );

    stage.appendChild(svg);


    /* =========================================
       CREATE ALL VISUAL OBJECTS
    ========================================= */

    const visualItems = [];

    const elements =
        Array.isArray(scene.elements)
            ? scene.elements
            : [];
            console.log("ANIMATION SCENE:", scene);
console.log("ANIMATION ELEMENTS:", elements);
console.log("ANIMATION STEPS:", steps);


    elements.forEach(element => {

        const name =
            String(element.name || "")
                .toLowerCase();

        const shape =
            String(
                element.shape ||
                "rectangle"
            ).toLowerCase();

        const x =
            Number(element.x || 10) ;

        const y =
            Number(element.y || 10) ;

        const width =
            Number(element.width || 10) ;

        const height =
            Number(element.height || 10) ;


        let visual;


        /* ---------- CIRCLE ---------- */

        if (shape === "circle") {

            visual =
                document.createElementNS(
                    svgNS,
                    "circle"
                );

            visual.setAttribute(
                "cx",
                x + width / 2
            );

            visual.setAttribute(
                "cy",
                y + height / 2
            );

            visual.setAttribute(
                "r",
                Math.min(
                    width,
                    height
                ) / 2
            );
        }


        /* ---------- ELLIPSE ---------- */

        else if (shape === "ellipse") {

            visual =
                document.createElementNS(
                    svgNS,
                    "ellipse"
                );

            visual.setAttribute(
                "cx",
                x + width / 2
            );

            visual.setAttribute(
                "cy",
                y + height / 2
            );

            visual.setAttribute(
                "rx",
                width / 2
            );

            visual.setAttribute(
                "ry",
                height / 2
            );
        }


        /* ---------- LINE / BEAM ---------- */

        else if (
            shape === "line" ||
            shape === "beam" ||
            shape === "wire" ||
            shape === "arrow"
        ) {

            visual =
                document.createElementNS(
                    svgNS,
                    "line"
                );

            visual.setAttribute(
                "x1",
                x
            );

            visual.setAttribute(
                "y1",
                y
            );

            visual.setAttribute(
                "x2",
                x + width
            );

            visual.setAttribute(
                "y2",
                y + height
            );
        }


        /* ---------- DEFAULT RECTANGLE ---------- */

        else {

            visual =
                document.createElementNS(
                    svgNS,
                    "rect"
                );

            visual.setAttribute(
                "x",
                x
            );

            visual.setAttribute(
                "y",
                y
            );

            visual.setAttribute(
                "width",
                width
            );

            visual.setAttribute(
                "height",
                height
            );

            visual.setAttribute(
                "rx",
                8
            );
        }


        visual.classList.add(
            "svg-object"
        );

        visual.classList.add(
            "svg-hidden"
        );

        visual.dataset.name =
            name;


        svg.appendChild(
            visual
        );


        /* =====================================
           LABEL
        ===================================== */

        let label = null;

        if (
            element.label ||
            element.name
        ) {

            label =
                document.createElementNS(
                    svgNS,
                    "text"
                );

            label.textContent =
                element.label ||
                element.name;

            label.setAttribute(
                "x",
                x + width / 2
            );

            label.setAttribute(
                "y",
                Math.max(
                    25,
                    y - 12
                )
            );

            label.setAttribute(
                "text-anchor",
                "middle"
            );

            label.classList.add(
                "svg-label"
            );

            label.classList.add(
                "svg-hidden"
            );

            label.dataset.name =
                name;

            svg.appendChild(
                label
            );
        }


        visualItems.push({
            visual,
            label,
            name,
            x,
            y,
            width,
            height
        });

    });


    /* =========================================
       FIND TARGET OBJECT
    ========================================= */

    function findTarget(targetText) {

        const target =
            String(
                targetText || ""
            ).toLowerCase().trim();

        if (!target) {
            return [];
        }

        const words =
            target
                .split(/\s+/)
                .filter(word =>
                    word.length > 2
                );


        return visualItems.filter(item => {

            if (!item.name) {
                return false;
            }

            if (
                item.name.includes(target) ||
                target.includes(item.name)
            ) {
                return true;
            }

            return words.some(word =>
                item.name.includes(word)
            );

        });

    }


    /* =========================================
       RUN STEP
    ========================================= */

    function runAnimationStep(index) {

        if (
            box.animationStopped ||
            index >= steps.length
        ) {
            stepText.textContent =
                "Animation complete ✓";

            return;
        }


        const step =
            steps[index];
        
        executeUniversalAction(
    visualItems,
    step
);    


        const targets =
            findTarget(
                step.target ||
                step.title
            );
let finalTargets = targets;

if (finalTargets.length === 0) {
    finalTargets = visualItems;
}

        /* =====================================
           MAKE TARGET VISIBLE
        ===================================== */

        finalTargets.forEach(item => {

            item.visual.classList.add(
                "svg-visible"
            );

            if (item.label) {

                item.label.classList.add(
                    "svg-visible"
                );
            }

        });


        /* =====================================
           HIGHLIGHT TARGET
        ===================================== */

        visualItems.forEach(item => {

            item.visual.classList.remove(
                "svg-active"
            );

        });


        finalTargets.forEach(item => {

            item.visual.classList.add(
                "svg-active"
            );

        });


        /* =====================================
           STEP TEXT
        ===================================== */

        stepText.textContent =
    step.description ||
    step.explanation ||
    step.action ||
    step.title ||
    "Explaining this step...";

        box.currentStep =
            index;


        /* =====================================
           VOICE
        ===================================== */

        speakText(
            stepText.textContent,
            detectLanguage(
                stepText.textContent
            ),
            function () {

                if (
                    !box.animationStopped
                ) {

                    runAnimationStep(
                        index + 1
                    );

                }

            }
        );

    }


    /* =========================================
       START
    ========================================= */

    runAnimationStep(0);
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

                event.preventDefault();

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


function speakText(text, language = "en-IN",onEnd=null) {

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
    speech.onend = function () {
    if (onEnd) {
        onEnd();
    }
};

speech.onerror = function () {
    if (onEnd) {
        onEnd();
    }
};

    window.speechSynthesis.cancel();

    window.speechSynthesis.speak(speech);
}