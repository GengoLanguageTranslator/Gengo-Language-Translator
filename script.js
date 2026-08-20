const languages = [
    ["af","Afrikaans"],["sq","Albanian"],["am","Amharic"],["ar","Arabic"],["hy","Armenian"],
    ["az","Azerbaijani"],["eu","Basque"],["be","Belarusian"],["bn","Bengali"],["bs","Bosnian"],
    ["bg","Bulgarian"],["ca","Catalan"],["ceb","Cebuano"],["ny","Chichewa"],["zh-CN","Chinese (Simplified)"],
    ["zh-TW","Chinese (Traditional)"],["co","Corsican"],["hr","Croatian"],["cs","Czech"],["da","Danish"],
    ["nl","Dutch"],["en","English"],["eo","Esperanto"],["et","Estonian"],["tl","Filipino"],
    ["fi","Finnish"],["fr","French"],["fy","Frisian"],["gl","Galician"],["ka","Georgian"],
    ["de","German"],["el","Greek"],["gu","Gujarati"],["ht","Haitian Creole"],["ha","Hausa"],
    ["haw","Hawaiian"],["he","Hebrew"],["hi","Hindi"],["hmn","Hmong"],["hu","Hungarian"],
    ["is","Icelandic"],["ig","Igbo"],["id","Indonesian"],["ga","Irish"],["it","Italian"],
    ["ja","Japanese"],["jv","Javanese"],["kn","Kannada"],["kk","Kazakh"],["km","Khmer"],
    ["rw","Kinyarwanda"],["ko","Korean"],["ku","Kurdish"],["ky","Kyrgyz"],["lo","Lao"],
    ["la","Latin"],["lv","Latvian"],["lt","Lithuanian"],["lb","Luxembourgish"],["mk","Macedonian"],
    ["mg","Malagasy"],["ms","Malay"],["ml","Malayalam"],["mt","Maltese"],["mi","Maori"],
    ["mr","Marathi"],["mn","Mongolian"],["my","Myanmar"],["ne","Nepali"],["no","Norwegian"],
    ["or","Odia"],["ps","Pashto"],["fa","Persian"],["pl","Polish"],["pt","Portuguese"],
    ["pa","Punjabi"],["ro","Romanian"],["ru","Russian"],["sm","Samoan"],["gd","Scots Gaelic"],
    ["sr","Serbian"],["st","Sesotho"],["sn","Shona"],["sd","Sindhi"],["si","Sinhala"],
    ["sk","Slovak"],["sl","Slovenian"],["so","Somali"],["es","Spanish"],["su","Sundanese"],
    ["sw","Swahili"],["sv","Swedish"],["tg","Tajik"],["ta","Tamil"],["tt","Tatar"],
    ["te","Telugu"],["th","Thai"],["tr","Turkish"],["tk","Turkmen"],["uk","Ukrainian"],
    ["ur","Urdu"],["ug","Uyghur"],["uz","Uzbek"],["vi","Vietnamese"],["cy","Welsh"],
    ["xh","Xhosa"],["yi","Yiddish"],["yo","Yoruba"],["zu","Zulu"]
];

const $ = (id) => document.getElementById(id);

const fromLanguage = $("fromLanguage");
const toLanguage = $("toLanguage");
const inputText = $("inputText");
const outputText = $("outputText");
const translateButton = $("translateButton");
const swapButton = $("swapButton");
const clearButton = $("clearButton");
const copyButton = $("copyButton");
const speakInput = $("speakInput");
const speakOutput = $("speakOutput");
const favoriteButton = $("favoriteButton");
const quickSpeak = $("quickSpeak");
const quickCopy = $("quickCopy");
const quickClear = $("quickClear");
const characterCount = $("characterCount");
const fromName = $("fromName");
const toName = $("toName");
const translationStatus = $("translationStatus");
const toast = $("toast");
const historyList = $("historyList");
const favoriteList = $("favoriteList");

let lastTranslation = null;
let toastTimer;

function populateLanguages() {
    const options = languages.map(([code, name]) =>
        `<option value="${code}">${name}</option>`
    ).join("");

    fromLanguage.innerHTML = options;
    toLanguage.innerHTML = options;

    fromLanguage.value = "en";
    toLanguage.value = "es";
    updateLanguageLabels();
}

function languageName(code) {
    return languages.find(([id]) => id === code)?.[1] || code;
}

function updateLanguageLabels() {
    fromName.textContent = languageName(fromLanguage.value);
    toName.textContent = languageName(toLanguage.value);
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

function updateCount() {
    characterCount.textContent = `${inputText.value.length} / 5000`;
}

function saveHistory(item) {
    const history = JSON.parse(localStorage.getItem("gengoHistory") || "[]");
    history.unshift(item);
    localStorage.setItem("gengoHistory", JSON.stringify(history.slice(0, 20)));
    renderHistory();
}

function renderHistory() {
    const history = JSON.parse(localStorage.getItem("gengoHistory") || "[]");

    if (!history.length) {
        historyList.innerHTML = `<p class="empty-state">Your recent translations will appear here.</p>`;
        return;
    }

    historyList.innerHTML = history.map((item, index) => `
        <article class="history-item">
            <div>
                <p class="source">${escapeHtml(item.input)}</p>
                <p class="target">${escapeHtml(item.output)}</p>
                <span class="history-meta">${escapeHtml(item.fromName)} → ${escapeHtml(item.toName)} • ${escapeHtml(item.time)}</span>
            </div>
            <button class="ghost-button reuse-history" data-index="${index}" type="button">Use</button>
        </article>
    `).join("");
}

function renderFavorites() {
    const favorites = JSON.parse(localStorage.getItem("gengoFavorites") || "[]");

    if (!favorites.length) {
        favoriteList.innerHTML = `<p class="empty-state">Save a translation with ♡ and it will appear here.</p>`;
        return;
    }

    favoriteList.innerHTML = favorites.map((item, index) => `
        <article class="history-item">
            <div>
                <p class="source">${escapeHtml(item.input)}</p>
                <p class="target">${escapeHtml(item.output)}</p>
                <span class="history-meta">${escapeHtml(item.fromName)} → ${escapeHtml(item.toName)}</span>
            </div>
            <button class="ghost-button remove-favorite" data-index="${index}" type="button">Remove</button>
        </article>
    `).join("");
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"
    }[char]));
}

async function translate() {
    const text = inputText.value.trim();

    if (!text) {
        showToast("Type something first! ✍️");
        inputText.focus();
        return;
    }

    if (fromLanguage.value === toLanguage.value) {
        outputText.value = text;
        translationStatus.textContent = "Same language — copied across ✨";
        lastTranslation = makeTranslationItem(text, text);
        return;
    }

    translateButton.disabled = true;
    translateButton.innerHTML = "<span>✨</span> Translating...";
    translationStatus.textContent = "Gengo is working its magic...";

    try {
        const from = fromLanguage.value;
        const to = toLanguage.value;

        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(from)}|${encodeURIComponent(to)}`;
        const response = await fetch(url);

        if (!response.ok) throw new Error("Translation request failed.");

        const data = await response.json();
        const translated = data?.responseData?.translatedText;

        if (!translated) throw new Error("No translation returned.");

        outputText.value = translated;
        translationStatus.textContent = "✨ Translation complete!";
        lastTranslation = makeTranslationItem(text, translated);
        saveHistory(lastTranslation);
        favoriteButton.textContent = "♡";
        showToast("Translation complete! 🌎");
    } catch (error) {
        console.error(error);
        outputText.value = "";
        translationStatus.textContent = "Could not translate right now.";
        showToast("Something went wrong. Try again!");
    } finally {
        translateButton.disabled = false;
        translateButton.innerHTML = "<span>🌎</span> Translate";
    }
}

function makeTranslationItem(input, output) {
    return {
        input,
        output,
        from: fromLanguage.value,
        to: toLanguage.value,
        fromName: languageName(fromLanguage.value),
        toName: languageName(toLanguage.value),
        time: new Date().toLocaleString()
    };
}

function speak(text, lang) {
    if (!text.trim()) {
        showToast("There is nothing to read yet 🔊");
        return;
    }

    if (!("speechSynthesis" in window)) {
        showToast("Text-to-speech isn't supported here.");
        return;
    }

    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    speechSynthesis.speak(utterance);
}

function swapLanguages() {
    const oldFrom = fromLanguage.value;
    fromLanguage.value = toLanguage.value;
    toLanguage.value = oldFrom;

    const oldInput = inputText.value;
    inputText.value = outputText.value;
    outputText.value = oldInput;

    updateLanguageLabels();
    updateCount();
    showToast("Languages swapped! 🔄");
}

function clearAll() {
    inputText.value = "";
    outputText.value = "";
    updateCount();
    translationStatus.textContent = "Ready when you are ✨";
    favoriteButton.textContent = "♡";
    inputText.focus();
}

async function copyTranslation() {
    if (!outputText.value.trim()) {
        showToast("Nothing to copy yet!");
        return;
    }

    try {
        await navigator.clipboard.writeText(outputText.value);
        showToast("Copied to clipboard! 📋");
    } catch {
        showToast("Could not copy automatically.");
    }
}

function toggleFavorite() {
    if (!lastTranslation || !outputText.value.trim()) {
        showToast("Translate something before saving it!");
        return;
    }

    const favorites = JSON.parse(localStorage.getItem("gengoFavorites") || "[]");
    const exists = favorites.some(item =>
        item.input === lastTranslation.input &&
        item.output === lastTranslation.output
    );

    if (exists) {
        showToast("Already in favorites! ❤️");
        favoriteButton.textContent = "♥";
        return;
    }

    favorites.unshift(lastTranslation);
    localStorage.setItem("gengoFavorites", JSON.stringify(favorites.slice(0, 20)));
    favoriteButton.textContent = "♥";
    renderFavorites();
    showToast("Saved to favorites! ❤️");
}

function setTheme(theme) {
    document.body.classList.toggle("dark", theme === "dark");
    localStorage.setItem("gengoTheme", theme);
    $("themeIcon").textContent = theme === "dark" ? "🌙" : "☀️";
}

$("themeToggle").addEventListener("click", () => {
    setTheme(document.body.classList.contains("dark") ? "light" : "dark");
});

fromLanguage.addEventListener("change", updateLanguageLabels);
toLanguage.addEventListener("change", updateLanguageLabels);
inputText.addEventListener("input", updateCount);

translateButton.addEventListener("click", translate);
swapButton.addEventListener("click", swapLanguages);
clearButton.addEventListener("click", clearAll);
quickClear.addEventListener("click", clearAll);
copyButton.addEventListener("click", copyTranslation);
quickCopy.addEventListener("click", copyTranslation);
speakInput.addEventListener("click", () => speak(inputText.value, fromLanguage.value));
quickSpeak.addEventListener("click", () => speak(inputText.value, fromLanguage.value));
speakOutput.addEventListener("click", () => speak(outputText.value, toLanguage.value));
favoriteButton.addEventListener("click", toggleFavorite);

$("clearHistory").addEventListener("click", () => {
    localStorage.removeItem("gengoHistory");
    renderHistory();
    showToast("History cleared! 🧹");
});

$("clearFavorites").addEventListener("click", () => {
    localStorage.removeItem("gengoFavorites");
    renderFavorites();
    favoriteButton.textContent = "♡";
    showToast("Favorites cleared! 🧹");
});

document.querySelectorAll(".popular-chip").forEach(button => {
    button.addEventListener("click", () => {
        fromLanguage.value = button.dataset.from;
        toLanguage.value = button.dataset.to;
        updateLanguageLabels();
        showToast(`${languageName(button.dataset.to)} selected! ✨`);
        document.getElementById("translator").scrollIntoView({ behavior: "smooth" });
    });
});

historyList.addEventListener("click", event => {
    const button = event.target.closest(".reuse-history");
    if (!button) return;

    const history = JSON.parse(localStorage.getItem("gengoHistory") || "[]");
    const item = history[Number(button.dataset.index)];
    if (!item) return;

    fromLanguage.value = item.from;
    toLanguage.value = item.to;
    inputText.value = item.input;
    outputText.value = item.output;
    lastTranslation = item;
    updateLanguageLabels();
    updateCount();
    showToast("Translation loaded! ✨");
    document.getElementById("translator").scrollIntoView({ behavior: "smooth" });
});

favoriteList.addEventListener("click", event => {
    const button = event.target.closest(".remove-favorite");
    if (!button) return;

    const favorites = JSON.parse(localStorage.getItem("gengoFavorites") || "[]");
    favorites.splice(Number(button.dataset.index), 1);
    localStorage.setItem("gengoFavorites", JSON.stringify(favorites));
    renderFavorites();
    showToast("Removed from favorites.");
});

populateLanguages();
renderHistory();
renderFavorites();
updateCount();

const savedTheme = localStorage.getItem("gengoTheme");
setTheme(savedTheme || "light");
