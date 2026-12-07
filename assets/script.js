"use strict";

const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".site-nav");

if (menuButton && navigation) {
  menuButton.addEventListener("click", () => {
    const expanded = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!expanded));
    navigation.classList.toggle("is-open", !expanded);
  });
}

const portraitFrame = document.querySelector(".portrait-frame");
const portraitAudio = document.querySelector("[data-portrait-audio]");
const portraitCaption = portraitFrame?.querySelector(".photo-caption");

if (portraitFrame && portraitAudio && portraitCaption) {
  const defaultCaption = portraitCaption.textContent;
  let pointerIsOverPortrait = false;

  portraitFrame.addEventListener("pointerenter", () => {
    pointerIsOverPortrait = true;
    const playback = portraitAudio.play();

    if (playback) {
      playback.catch((error) => {
        if (error.name === "AbortError") return;
        console.warn("Portrait hover audio could not start.", error);
        if (!pointerIsOverPortrait) return;

        portraitCaption.textContent = error.name === "NotAllowedError"
          ? "AUDIO BLOCKED · CLICK THE PAGE, THEN HOVER AGAIN"
          : "AUDIO COULD NOT PLAY";
      });
    }
  });

  portraitFrame.addEventListener("pointerleave", () => {
    pointerIsOverPortrait = false;
    portraitAudio.pause();
    portraitAudio.currentTime = 0;
    portraitCaption.textContent = defaultCaption;
  });

  portraitAudio.addEventListener("error", () => {
    console.error("Portrait hover audio file could not be loaded.", portraitAudio.error);
    if (pointerIsOverPortrait) portraitCaption.textContent = "AUDIO FILE COULD NOT BE LOADED";
  });
}

document.querySelectorAll("[data-year]").forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});

const quests = [...document.querySelectorAll("[data-quest]")];
const progress = document.querySelector("[data-progress]");

if (quests.length && progress) {
  let completed = 0;

  quests.forEach((field) => {
    const key = `portfolio-field-note-${field.dataset.quest}`;
    const savedNote = localStorage.getItem(key);
    if (savedNote) field.value = savedNote;

    const updateQuest = () => {
      const hasNote = field.value.trim().length > 0;
      if (hasNote) {
        localStorage.setItem(key, field.value);
      } else {
        localStorage.removeItem(key);
      }

      const card = field.closest(".quest-card");
      const status = card.querySelector(`[data-status="${field.dataset.quest}"]`);
      card.classList.toggle("is-complete", hasNote);
      status.textContent = hasNote ? "Note saved" : "Not started";
      completed = quests.filter((quest) => quest.value.trim().length > 0).length;
      progress.textContent = String(completed);
    };

    field.addEventListener("input", updateQuest);
    updateQuest();
  });

  const sparkField = quests.find((field) => field.dataset.quest === "spark");
  const personPhoto = document.querySelector("[data-person-photo]");

  if (sparkField && personPhoto) {
    const ignoredNameWords = new Set([
      "a", "after", "an", "and", "at", "because", "before", "but", "during", "he",
      "i", "in", "it", "my", "one", "she", "someone", "that", "the", "then", "they",
      "this", "we", "what", "when", "where", "who"
    ]);
    let searchTimer;
    let searchId = 0;
    let activeController;

    const showPhotoMessage = (message) => {
      const paragraph = document.createElement("p");
      paragraph.className = "person-photo-message";
      paragraph.textContent = message;
      personPhoto.replaceChildren(paragraph);
      personPhoto.hidden = false;
    };

    const findPersonName = (answer) => {
      const text = answer.trim().replace(/\s+/g, " ");
      if (!text) return "";

      const fullNameMatch = text.match(/^[\p{L}][\p{L}\p{M}'’.-]*(?:\s+[\p{L}][\p{L}\p{M}'’.-]*){0,2}$/u);
      const fullName = fullNameMatch &&
        (!fullNameMatch[0].includes(" ") || /\p{Lu}/u.test(fullNameMatch[0]));
      const candidates = fullName
        ? [fullNameMatch[0]]
        : [...text.matchAll(/(?:^|[^\p{L}])([\p{Lu}][\p{L}\p{M}'’.-]*(?:\s+[\p{Lu}][\p{L}\p{M}'’.-]*){0,2})(?=$|[^\p{L}])/gu)]
          .map((match) => match[1]);

      return candidates.find((candidate) => {
        const firstWord = candidate.split(/\s+/)[0].replace(/[.'’]+$/u, "").toLowerCase();
        return candidate.length <= 80 && !ignoredNameWords.has(firstWord);
      }) || "";
    };

    const isWikipediaUrl = (value) => {
      try {
        const url = new URL(value);
        return url.protocol === "https:" && url.hostname.endsWith(".wikipedia.org");
      } catch {
        return false;
      }
    };

    const isHttpsUrl = (value) => {
      try {
        return new URL(value).protocol === "https:";
      } catch {
        return false;
      }
    };

    const isWikimediaImageUrl = (value) => {
      try {
        const url = new URL(value);
        return url.protocol === "https:" &&
          ["thumb.wikimedia.org", "upload.wikimedia.org"].includes(url.hostname);
      } catch {
        return false;
      }
    };

    const isWikimediaUrl = (value) => {
      try {
        const url = new URL(value);
        return url.protocol === "https:" && url.hostname.endsWith(".wikimedia.org");
      } catch {
        return false;
      }
    };

    const metadataText = (value) => value
      ? value.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").trim()
      : "";

    const fetchJson = async (url, signal) => {
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    };

    const lookupWikipediaPhoto = async (name, signal) => {
      const searchUrl = new URL("https://en.wikipedia.org/w/api.php");
      searchUrl.search = new URLSearchParams({
        action: "query",
        format: "json",
        generator: "search",
        gsrnamespace: "0",
        gsrsearch: name,
        gsrlimit: "1",
        origin: "*",
        prop: "pageimages|info",
        inprop: "url",
        piprop: "name|thumbnail",
        pithumbsize: "320"
      }).toString();
      const searchData = await fetchJson(searchUrl, signal);
      const article = Object.values(searchData.query?.pages || {}).find((page) => page.pageimage);
      if (!article || !isWikipediaUrl(article.fullurl)) return null;

      const imageInfoUrl = new URL("https://en.wikipedia.org/w/api.php");
      imageInfoUrl.search = new URLSearchParams({
        action: "query",
        format: "json",
        titles: `File:${article.pageimage}`,
        prop: "imageinfo",
        iiprop: "url|extmetadata",
        iiurlwidth: "420",
        origin: "*"
      }).toString();
      const imageData = await fetchJson(imageInfoUrl, signal);
      const filePage = Object.values(imageData.query?.pages || {})[0];
      const imageInfo = filePage?.imageinfo?.[0];
      const imageUrl = imageInfo?.thumburl || imageInfo?.url;
      if (!imageInfo || !isWikimediaImageUrl(imageUrl) || !isWikimediaUrl(imageInfo.descriptionurl)) return null;

      const metadata = imageInfo.extmetadata || {};
      const artist = metadataText(metadata.Artist?.value) || "Creator not listed";
      const license = metadataText(metadata.LicenseShortName?.value) || "License details";
      return {
        title: article.title,
        imageUrl,
        sourceUrl: article.fullurl,
        sourceLabel: `Image from ${article.title}`,
        creditUrl: imageInfo.descriptionurl,
        creditText: `${artist} · ${license}`
      };
    };

    const lookupOpenversePhoto = async (name, signal) => {
      const licenseNames = {
        by: "CC BY",
        "by-nc": "CC BY-NC",
        "by-nc-nd": "CC BY-NC-ND",
        "by-nc-sa": "CC BY-NC-SA",
        "by-nd": "CC BY-ND",
        "by-sa": "CC BY-SA",
        cc0: "CC0",
        pdm: "Public Domain Mark"
      };

      for (const query of [`${name} portrait`, name]) {
        const searchUrl = new URL("https://api.openverse.org/v1/images/");
        searchUrl.search = new URLSearchParams({
          format: "json",
          q: query,
          page_size: "5",
          mature: "false"
        }).toString();
        const searchData = await fetchJson(searchUrl, signal);
        const eligible = (searchData.results || []).filter((image) =>
          image.mature !== true &&
          image.thumbnail &&
          image.foreign_landing_url &&
          image.license &&
          image.license_url &&
          isHttpsUrl(image.thumbnail) &&
          isHttpsUrl(image.foreign_landing_url) &&
          isHttpsUrl(image.license_url)
        );
        const image = eligible.find((result) => result.category === "photograph") || eligible[0];
        if (!image) continue;

        const license = licenseNames[image.license] || image.license.toUpperCase();
        return {
          title: image.title || `Image related to ${name}`,
          imageUrl: image.thumbnail,
          sourceUrl: image.foreign_landing_url,
          sourceLabel: `Image: ${image.title || name}`,
          creditUrl: isHttpsUrl(image.creator_url) ? image.creator_url : image.foreign_landing_url,
          creditText: image.creator || image.provider || "Creator not listed",
          licenseUrl: image.license_url,
          licenseText: `${license}${image.license_version ? ` ${image.license_version}` : ""}`
        };
      }

      return null;
    };

    const showGoogleImageSearch = (name, message) => {
      const paragraph = document.createElement("p");
      paragraph.className = "person-photo-message";
      paragraph.append(document.createTextNode(`${message} `));

      const link = document.createElement("a");
      link.href = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(name)}`;
      link.target = "_blank";
      link.rel = "noreferrer";
      link.textContent = `Search Google Images for ${name}`;
      paragraph.append(link);

      personPhoto.replaceChildren(paragraph);
      personPhoto.hidden = false;
    };

    const renderPersonPhoto = (photo, name, requestId) => {
      if (!isHttpsUrl(photo.imageUrl) || !isHttpsUrl(photo.sourceUrl) || !isHttpsUrl(photo.creditUrl)) return false;

      const figure = document.createElement("figure");
      figure.className = "person-photo-figure";
      const image = document.createElement("img");
      image.alt = `Image related to ${name}: ${photo.title}`;
      image.loading = "lazy";
      image.addEventListener("error", () => {
        if (requestId === searchId) showGoogleImageSearch(name, "The image could not be loaded.");
      }, { once: true });
      image.src = photo.imageUrl;

      const caption = document.createElement("figcaption");
      const sourceLink = document.createElement("a");
      sourceLink.href = photo.sourceUrl;
      sourceLink.target = "_blank";
      sourceLink.rel = "noreferrer";
      sourceLink.textContent = photo.sourceLabel;

      const creditLink = document.createElement("a");
      creditLink.href = photo.creditUrl;
      creditLink.target = "_blank";
      creditLink.rel = "noreferrer";
      creditLink.textContent = `Credit: ${photo.creditText}`;

      caption.append(sourceLink, creditLink);
      if (photo.licenseUrl && isHttpsUrl(photo.licenseUrl)) {
        const licenseLink = document.createElement("a");
        licenseLink.href = photo.licenseUrl;
        licenseLink.target = "_blank";
        licenseLink.rel = "noreferrer";
        licenseLink.textContent = `License: ${photo.licenseText}`;
        caption.append(licenseLink);
      }

      figure.append(image, caption);
      personPhoto.replaceChildren(figure);
      personPhoto.hidden = false;
      return true;
    };

    const findPersonPhoto = async (name, requestId) => {
      const controller = new AbortController();
      activeController = controller;

      try {
        let photo = null;
        let wikipediaError = "";
        try {
          photo = await lookupWikipediaPhoto(name, controller.signal);
        } catch (error) {
          if (error.name === "AbortError") return;
          wikipediaError = error.message;
        }
        if (requestId !== searchId) return;

        if (!photo) {
          showPhotoMessage(`No Wikipedia image found for ${name}; searching open-licensed images…`);
          try {
            photo = await lookupOpenversePhoto(name, controller.signal);
          } catch (error) {
            if (error.name === "AbortError") return;
            if (requestId === searchId) {
              showGoogleImageSearch(name, `Openverse image search failed: ${error.message}.`);
            }
            return;
          }
        }
        if (requestId !== searchId) return;

        if (!photo) {
          const detail = wikipediaError ? `Wikipedia lookup failed: ${wikipediaError}.` : `No image was found for ${name}.`;
          showGoogleImageSearch(name, detail);
          return;
        }

        if (!renderPersonPhoto(photo, name, requestId)) {
          showGoogleImageSearch(name, "The image source returned an unsupported link.");
        }
      } catch (error) {
        if (error.name !== "AbortError" && requestId === searchId) {
          showGoogleImageSearch(name, `Image lookup failed: ${error.message}.`);
        }
      } finally {
        if (activeController === controller) activeController = undefined;
      }
    };

    const schedulePersonSearch = () => {
      window.clearTimeout(searchTimer);
      if (activeController) activeController.abort();

      const requestId = ++searchId;
      const name = findPersonName(sparkField.value);
      if (!name) {
        personPhoto.replaceChildren();
        personPhoto.hidden = true;
        return;
      }

      showPhotoMessage(`Searching Wikipedia for ${name}…`);
      searchTimer = window.setTimeout(() => findPersonPhoto(name, requestId), 650);
    };

    sparkField.addEventListener("input", schedulePersonSearch);
    if (sparkField.value.trim()) schedulePersonSearch();
  }
}

const gameStorageKey = "portfolio-style-arcade-v1";
const designItems = [
  { id: "neo-brutalism", title: "Neo-brutalism", rarity: "rare", dropWeight: 56 / 3 },
  { id: "pixel-art", title: "Pixel art", rarity: "rare", dropWeight: 56 / 3 },
  { id: "voxel-menu", title: "Voxel Workshop", rarity: "rare", dropWeight: 56 / 3 },
  { id: "y2k", title: "Y2K", rarity: "epic", dropWeight: 7 },
  { id: "wabi-sabi", title: "Wabi-sabi", rarity: "epic", dropWeight: 7 },
  { id: "neon-coastline", title: "Neon Coastline", rarity: "epic", dropWeight: 7 },
  { id: "heartline-rpg", title: "Heartline RPG", rarity: "epic", dropWeight: 7 },
  { id: "ethereal", title: "Ethereal", rarity: "mythic", dropWeight: 3.5 },
  { id: "bohemian", title: "Bohemian", rarity: "mythic", dropWeight: 3.5 },
  { id: "cinder-crown", title: "Cinder Crown", rarity: "mythic", dropWeight: 3.5 },
  { id: "aether-arena", title: "Aether Arena", rarity: "mythic", dropWeight: 3.5 },
  { id: "synthwave", title: "Synthwave", rarity: "legendary", dropWeight: 1 },
  { id: "final-chamber", title: "Final Chamber", rarity: "legendary", dropWeight: 1 }
];
const winChances = { 1: 0.2, 2: 0.27, 3: 0.5 };
const defaultGameState = {
  balance: 3,
  upgrades: [],
  round: 0,
  bet: 1,
  clickerProgress: 0,
  aesthetic: ""
};
let gameState = { ...defaultGameState, upgrades: [] };
let invalidSavedGame = false;
let migratedDebt = false;
let spinInProgress = false;
let pendingDropId = "";
const storedGame = localStorage.getItem(gameStorageKey);

if (storedGame) {
  try {
    const parsedGame = JSON.parse(storedGame);
    if (Number.isFinite(parsedGame.balance) && Number.isInteger(parsedGame.round) && Array.isArray(parsedGame.upgrades)) {
      gameState = {
        ...defaultGameState,
        ...parsedGame,
        upgrades: [...new Set(parsedGame.upgrades.filter((upgrade) => designItems.some((item) => item.id === upgrade)))]
      };
      if (![1, 2, 3].includes(gameState.bet)) gameState.bet = 1;
      if (!Number.isInteger(gameState.clickerProgress) || gameState.clickerProgress < 0 || gameState.clickerProgress >= 50) {
        gameState.clickerProgress = 0;
      }
      if (!designItems.some((item) => item.id === gameState.aesthetic) || !gameState.upgrades.includes(gameState.aesthetic)) {
        gameState.aesthetic = "";
      }
      if (gameState.balance < 0) {
        gameState.balance = 0;
        migratedDebt = true;
      }
    } else {
      invalidSavedGame = true;
    }
  } catch {
    invalidSavedGame = true;
  }
}

function saveGame() {
  localStorage.setItem(gameStorageKey, JSON.stringify(gameState));
}

function applyAesthetic() {
  if (gameState.aesthetic) {
    document.body.dataset.aesthetic = gameState.aesthetic;
  } else {
    delete document.body.dataset.aesthetic;
  }
}

function renderDesignCards() {
  let ownedCount = 0;
  document.querySelectorAll("[data-design-card]").forEach((card) => {
    const design = card.dataset.designCard;
    const isOwned = gameState.upgrades.includes(design);
    const isEquipped = gameState.aesthetic === design;
    const equipButton = card.querySelector("[data-equip-design]");
    const status = card.querySelector(`[data-design-status="${design}"]`);

    if (isOwned) ownedCount += 1;
    card.classList.toggle("is-owned", isOwned);
    card.classList.toggle("is-equipped", isEquipped);
    equipButton.hidden = !isOwned;
    equipButton.inert = !isOwned;
    equipButton.disabled = isEquipped;
    equipButton.setAttribute("aria-pressed", String(isEquipped));
    equipButton.textContent = isEquipped ? "Equipped" : "Equip style";
    status.textContent = !isOwned ? "LOCKED" : isEquipped ? "EQUIPPED" : "UNLOCKED";
    card.setAttribute("aria-label", `${card.querySelector("h3").textContent}, ${card.dataset.rarity}, ${status.textContent.toLowerCase()}`);
  });

  const ownedCountElement = document.querySelector("[data-owned-count]");
  if (ownedCountElement) ownedCountElement.textContent = String(ownedCount);
}

function updateTokenDisplays() {
  document.querySelectorAll("[data-token-balance], [data-nav-tokens]").forEach((element) => {
    element.textContent = String(gameState.balance);
  });
}

function renderGame() {
  applyAesthetic();
  updateTokenDisplays();
  renderDesignCards();

  const round = document.querySelector("[data-round]");
  const projectContent = document.querySelector("[data-project-content]");
  const projectLock = document.querySelector("[data-project-lock]");
  const attemptButton = document.querySelector("[data-attempt-upgrade]");
  const chance = winChances[gameState.bet];
  const percent = chance * 100;
  const betValue = document.querySelector("[data-bet-value]");
  const betLoss = document.querySelector("[data-bet-loss]");
  const winChance = document.querySelector("[data-win-chance]");
  const winOdds = document.querySelector("[data-win-odds]");
  const lossOdds = document.querySelector("[data-loss-odds]");
  const spinBet = document.querySelector("[data-spin-bet]");
  const wheelDial = document.querySelector("[data-wheel-dial]");
  const attemptLabel = document.querySelector("[data-attempt-label]");
  const rarityOdds = document.querySelector("[data-rarity-odds]");
  const allPrizesOwned = designItems.every((item) => gameState.upgrades.includes(item.id));

  if (round) round.textContent = String(gameState.round).padStart(2, "0");
  if (betValue) betValue.textContent = String(gameState.bet);
  if (betLoss) betLoss.textContent = `−${gameState.bet} ${gameState.bet === 1 ? "token" : "tokens"}`;
  if (winChance) winChance.textContent = `${percent}%`;
  if (winOdds) winOdds.textContent = `${percent}%`;
  if (lossOdds) lossOdds.textContent = `${100 - percent}%`;
  if (spinBet) spinBet.textContent = `${gameState.bet} ${gameState.bet === 1 ? "TOKEN" : "TOKENS"}`;
  if (wheelDial) {
    wheelDial.setAttribute("aria-label", `${percent}% green success area and ${100 - percent}% miss area`);
    wheelDial.style.setProperty("--success-angle", `${percent * 3.6}deg`);
    wheelDial.dataset.bet = String(gameState.bet);
  }
  const wheelValue = document.querySelector("[data-wheel-value]");
  if (wheelValue) wheelValue.textContent = `${percent}%`;
  if (rarityOdds) {
    const availableItems = designItems.filter((item) => !gameState.upgrades.includes(item.id));
    const availableWeight = availableItems.reduce((total, item) => total + item.dropWeight, 0);
    const rarityOrder = ["rare", "epic", "mythic", "legendary"];
    rarityOdds.textContent = rarityOrder.map((rarity) => {
      const rarityWeight = availableItems
        .filter((item) => item.rarity === rarity)
        .reduce((total, item) => total + item.dropWeight, 0);
      return `${rarity.toUpperCase()} ${availableWeight ? Math.round(rarityWeight / availableWeight * 100) : 0}%`;
    }).join(" · ");
  }

  document.querySelectorAll("[data-bet-amount]").forEach((button) => {
    const amount = Number(button.dataset.betAmount);
    button.disabled = amount > gameState.balance || spinInProgress;
    button.classList.toggle("is-selected", amount === gameState.bet);
    button.setAttribute("aria-pressed", String(amount === gameState.bet));
  });
  if (attemptButton) {
    attemptButton.disabled = spinInProgress || gameState.balance < gameState.bet || allPrizesOwned;
    if (attemptLabel) {
      attemptLabel.textContent = allPrizesOwned
        ? "Collection complete"
        : gameState.balance === 0
          ? "Out of tokens"
          : gameState.balance < gameState.bet
            ? "Choose a lower wager"
            : "Spin the Uppgrader";
    }
  }

  const clickerProgress = document.querySelector("[data-clicker-progress]");
  const clickerCount = document.querySelector("[data-clicker-count]");
  if (clickerProgress) clickerProgress.value = gameState.clickerProgress;
  if (clickerCount) clickerCount.textContent = String(gameState.clickerProgress);

  if (projectContent && projectLock) {
    const isOutOfTokens = gameState.balance === 0;
    projectContent.inert = isOutOfTokens;
    projectContent.setAttribute("aria-hidden", String(isOutOfTokens));
    projectLock.hidden = !isOutOfTokens;
  }
}

function saveClickerProgress() {
  gameState.clickerProgress += 1;
  const result = document.querySelector("[data-clicker-result]");
  if (gameState.clickerProgress === 50) {
    gameState.clickerProgress = 0;
    gameState.balance += 1;
    if (result) result.textContent = "50 clicks complete! +1 token earned.";
  } else if (result) {
    result.textContent = `${50 - gameState.clickerProgress} more ${50 - gameState.clickerProgress === 1 ? "click" : "clicks"} to earn a token.`;
  }
  saveGame();
  renderGame();
}

const timerSessionKey = "uppgrader-active-timer";
const timerProgressSessionKey = "uppgrader-active-progress";
const storedTimerProgress = sessionStorage.getItem(timerProgressSessionKey);
let activeTimerProgress = storedTimerProgress === null ? 0 : Number(storedTimerProgress);
if (!Number.isFinite(activeTimerProgress) || activeTimerProgress < 0 || activeTimerProgress >= 60000) activeTimerProgress = 0;
const storedTimerTick = sessionStorage.getItem(timerSessionKey);
let lastTimerTick = storedTimerTick === null ? Date.now() : Number(storedTimerTick);
if (!Number.isFinite(lastTimerTick) || lastTimerTick > Date.now()) lastTimerTick = Date.now();

function renderTimer() {
  const secondsLeft = Math.ceil((60000 - activeTimerProgress) / 1000);
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const timer = document.querySelector("[data-token-timer]");
  const progress = document.querySelector("[data-timer-progress]");
  if (timer) timer.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  if (progress) progress.value = activeTimerProgress / 1000;
}

function tickPassiveTokens() {
  const now = Date.now();
  activeTimerProgress += Math.max(0, now - lastTimerTick);
  lastTimerTick = now;
  const earnedTokens = Math.floor(activeTimerProgress / 60000);
  activeTimerProgress %= 60000;
  sessionStorage.setItem(timerSessionKey, String(lastTimerTick));
  sessionStorage.setItem(timerProgressSessionKey, String(activeTimerProgress));

  if (earnedTokens > 0) {
    gameState.balance += earnedTokens;
    saveGame();
    renderGame();
  } else {
    updateTokenDisplays();
  }
  renderTimer();
}

renderGame();
renderTimer();

if (invalidSavedGame || migratedDebt) saveGame();
const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

function choosePrize(pool) {
  const totalWeight = pool.reduce((total, item) => total + item.dropWeight, 0);
  let prizeRoll = Math.random() * totalWeight;
  for (const item of pool) {
    prizeRoll -= item.dropWeight;
    if (prizeRoll < 0) return item;
  }
  return pool[pool.length - 1];
}

function buildCaseReel(prize) {
  const track = document.querySelector("[data-case-track]");
  const winnerIndex = 27;
  const cardCount = 35;
  track.replaceChildren();

  for (let index = 0; index < cardCount; index += 1) {
    const item = index === winnerIndex
      ? prize
      : designItems[Math.floor(Math.random() * designItems.length)];
    const card = document.createElement("div");
    card.className = "case-card";
    card.dataset.rarity = item.rarity;

    const art = document.createElement("span");
    art.className = `case-card-art case-art-${item.id}`;
    art.setAttribute("aria-hidden", "true");

    const rarity = document.createElement("span");
    rarity.className = "case-card-rarity";
    rarity.textContent = item.rarity;

    const title = document.createElement("span");
    title.className = "case-card-title";
    title.textContent = item.title;

    card.append(art, rarity, title);
    track.append(card);
  }

  return winnerIndex;
}

function createWinAudioContext() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return null;

  try {
    return new AudioContextConstructor();
  } catch (error) {
    console.warn("The win sound could not be initialized.", error);
    return null;
  }
}

function playWinChime(audioContext) {
  if (!audioContext || audioContext.state === "closed") return;

  const notes = [523.25, 659.25, 783.99, 1046.5];
  const startAt = audioContext.currentTime + 0.02;
  notes.forEach((frequency, index) => {
    const noteStart = startAt + index * 0.09;
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, noteStart);
    volume.gain.setValueAtTime(0.0001, noteStart);
    volume.gain.exponentialRampToValueAtTime(0.12, noteStart + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.3);
    oscillator.connect(volume);
    volume.connect(audioContext.destination);
    oscillator.start(noteStart);
    oscillator.stop(noteStart + 0.31);
  });
  window.setTimeout(() => {
    if (audioContext.state !== "closed") audioContext.close();
  }, 800);
}

function celebrateDrop() {
  const celebration = document.querySelector("[data-win-celebration]");
  if (!celebration) return;

  const symbols = ["✦", "✧", "★", "●"];
  const colors = ["#f5d76e", "#8ce8a8", "#ff8fb2", "#8ecbff", "#fff4d1"];
  celebration.replaceChildren();

  for (let index = 0; index < 26; index += 1) {
    const particle = document.createElement("span");
    particle.className = "win-particle";
    particle.textContent = symbols[index % symbols.length];
    particle.style.setProperty("--burst-x", `${Math.round(Math.random() * 240 - 120)}px`);
    particle.style.setProperty("--burst-y", `${Math.round(Math.random() * 115 - 58)}px`);
    particle.style.setProperty("--burst-turn", `${Math.round(Math.random() * 240 - 120)}deg`);
    particle.style.setProperty("--burst-delay", `${Math.round(Math.random() * 100)}ms`);
    particle.style.setProperty("--burst-color", colors[index % colors.length]);
    celebration.append(particle);
  }

  const label = document.createElement("strong");
  label.className = "win-celebration-label";
  label.textContent = "NEW STYLE UNLOCKED!";
  celebration.append(label);
  celebration.hidden = false;
  celebration.classList.remove("is-active");
  void celebration.offsetWidth;
  celebration.classList.add("is-active");
  window.setTimeout(() => {
    celebration.hidden = true;
    celebration.classList.remove("is-active");
  }, 1400);
}

const attemptButton = document.querySelector("[data-attempt-upgrade]");
if (attemptButton) {
  const result = document.querySelector("[data-attempt-result]");
  const wheelStage = document.querySelector("[data-wheel-stage]");
  const wheelDial = document.querySelector("[data-wheel-dial]");
  const wheelPointer = document.querySelector("[data-wheel-pointer]");
  const caseStage = document.querySelector("[data-case-stage]");
  const caseWindow = document.querySelector("[data-case-window]");
  const caseTrack = document.querySelector("[data-case-track]");
  const caseResult = document.querySelector("[data-case-result]");
  const caseChoice = document.querySelector("[data-case-choice]");
  const caseEquip = document.querySelector("[data-equip-drop]");
  const caseNext = document.querySelector("[data-case-next]");
  const caseRound = document.querySelector("[data-case-round]");

  if (invalidSavedGame) {
    result.textContent = "The saved game was unreadable, so a fresh 3-token game has started.";
  } else if (migratedDebt) {
    result.textContent = "Your previous negative balance was reset to 0 for the new Uppgrader rules.";
  }

  attemptButton.addEventListener("click", async () => {
    if (spinInProgress || gameState.balance < gameState.bet) return;
    const winChance = winChances[gameState.bet];
    const landingPercent = Math.random() * 100;
    const won = landingPercent < winChance * 100;
    const prizePool = designItems.filter((item) => !gameState.upgrades.includes(item.id));
    const prize = won ? choosePrize(prizePool) : null;
    const pointerRotation = 2160 + landingPercent * 3.6;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const winAudio = won ? createWinAudioContext() : null;

    spinInProgress = true;
    result.textContent = "The pointer is spinning. Land in green to win.";
    result.classList.remove("is-loss", "is-win");
    wheelDial.classList.remove("is-loss", "is-win");
    wheelPointer.classList.remove("is-spinning", "is-loss", "is-win");
    wheelPointer.style.transform = "rotate(0deg)";
    wheelPointer.style.setProperty("--pointer-final-rotation", `${pointerRotation}deg`);
    void wheelPointer.offsetWidth;
    wheelPointer.classList.add("is-spinning");
    renderGame();
    if (caseRound) caseRound.textContent = String(gameState.round + 1).padStart(2, "0");

    await wait(reducedMotion ? 50 : 2850);
    wheelPointer.classList.remove("is-spinning");
    wheelPointer.style.transform = `rotate(${pointerRotation}deg)`;
    wheelPointer.classList.add(won ? "is-win" : "is-loss");
    wheelDial.classList.add(won ? "is-win" : "is-loss");

    if (won) {
      result.textContent = "Green! Your wager is returned. Opening your style case…";
      result.classList.add("is-win");
      wheelStage.hidden = true;
      caseStage.hidden = false;
      caseChoice.hidden = true;
      caseResult.textContent = "Opening case…";
      const winnerIndex = buildCaseReel(prize);
      caseTrack.style.transition = "none";
      caseTrack.style.transform = "translate3d(0, 0, 0)";
      void caseTrack.offsetWidth;
      await wait(reducedMotion ? 50 : 120);

      const winnerCard = caseTrack.children[winnerIndex];
      const cardWidth = winnerCard.getBoundingClientRect().width;
      const trackGap = Number.parseFloat(window.getComputedStyle(caseTrack).columnGap) || 0;
      const targetOffset = winnerIndex * (cardWidth + trackGap) - (caseWindow.clientWidth - cardWidth) / 2;
      caseTrack.style.transition = reducedMotion ? "none" : "transform 4.3s cubic-bezier(.08,.72,.16,1)";
      caseTrack.style.transform = `translate3d(-${targetOffset}px, 0, 0)`;
      await wait(reducedMotion ? 50 : 4400);

      celebrateDrop();
      playWinChime(winAudio);
      gameState.upgrades.push(prize.id);
      pendingDropId = prize.id;
      caseResult.textContent = `${prize.rarity.toUpperCase()} DROP — ${prize.title} unlocked. Choose whether to equip it now.`;
      caseChoice.hidden = false;
      caseEquip.disabled = false;
      caseEquip.textContent = "Equip this look";
      caseNext.textContent = "Keep current look";
      gameState.round += 1;
      spinInProgress = false;
      saveGame();
      renderGame();
    } else {
      gameState.balance -= gameState.bet;
      result.textContent = gameState.balance === 0
        ? `Miss! You lost your last ${gameState.bet === 1 ? "token" : `${gameState.bet} tokens`}. Earn more in the token arcade.`
        : `Miss! You lost ${gameState.bet} ${gameState.bet === 1 ? "token" : "tokens"}.`;
      result.classList.add("is-loss");
      gameState.round += 1;
      spinInProgress = false;
      saveGame();
      renderGame();
    }
  });
}

document.querySelectorAll("[data-bet-amount]").forEach((button) => {
  button.addEventListener("click", () => {
    const amount = Number(button.dataset.betAmount);
    if (![1, 2, 3].includes(amount) || amount > gameState.balance || spinInProgress) return;
    gameState.bet = amount;
    const wheelDial = document.querySelector("[data-wheel-dial]");
    if (wheelDial) {
      wheelDial.classList.remove("is-win", "is-loss");
    }
    const wheelPointer = document.querySelector("[data-wheel-pointer]");
    if (wheelPointer) {
      wheelPointer.classList.remove("is-spinning", "is-win", "is-loss");
      wheelPointer.style.transform = "rotate(0deg)";
    }
    saveGame();
    renderGame();
  });
});

const caseNext = document.querySelector("[data-case-next]");
if (caseNext) {
  caseNext.addEventListener("click", () => {
    if (spinInProgress) return;
    document.querySelector("[data-case-stage]").hidden = true;
    document.querySelector("[data-wheel-stage]").hidden = false;
  });
}

const caseEquip = document.querySelector("[data-equip-drop]");
if (caseEquip) {
  caseEquip.addEventListener("click", () => {
    const design = designItems.find((item) => item.id === pendingDropId);
    if (!design || !gameState.upgrades.includes(design.id)) return;
    gameState.aesthetic = design.id;
    document.querySelector("[data-case-result]").textContent = `${design.title} is now active across your portfolio.`;
    caseEquip.disabled = true;
    caseEquip.textContent = "Equipped";
    caseNext.textContent = "Continue";
    saveGame();
    renderGame();
  });
}

document.querySelectorAll("[data-equip-design]").forEach((button) => {
  button.addEventListener("click", () => {
    const design = button.dataset.equipDesign;
    if (!designItems.some((item) => item.id === design) || !gameState.upgrades.includes(design)) return;
    gameState.aesthetic = design;
    saveGame();
    renderGame();
  });
});

const cheatInput = document.querySelector("[data-cheat-code]");
if (cheatInput) {
  const cheatResult = document.querySelector("[data-cheat-result]");
  cheatInput.addEventListener("input", () => {
    const enteredCode = cheatInput.value.trim().toUpperCase();
    if (enteredCode !== "HESOYAM") {
      if (enteredCode.length === cheatInput.maxLength) cheatResult.textContent = "That code wasn't recognized. Try again.";
      return;
    }

    gameState.balance += 150;
    saveGame();
    renderGame();
    cheatResult.textContent = "Code accepted! 150 tokens were added to your balance.";
    cheatInput.value = "";
  });
}

const clickerButton = document.querySelector("[data-clicker-button]");
if (clickerButton) clickerButton.addEventListener("click", saveClickerProgress);

window.setInterval(tickPassiveTokens, 1000);
window.addEventListener("pagehide", tickPassiveTokens);
