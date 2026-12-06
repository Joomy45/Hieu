const countryPills = document.querySelector("#country-pills");
const dishGrid = document.querySelector("#dish-grid");
const recipeDialog = document.querySelector("#recipe-dialog");
const collectionDialog = document.querySelector("#collection-dialog");
const foodViewer = document.querySelector("#food-viewer");
const foodViewerLayout = document.querySelector("#food-viewer-layout");
const foodViewerStage = document.querySelector("#food-viewer-stage");
const foodViewerImage = document.querySelector("#food-viewer-image");
const toast = document.querySelector("#toast");
const featureImage = document.querySelector("#feature-photo");

let countries = [];
let selectedCountryId = "";
let servings = 0;
let globeFocus = () => {};
let globeTravel = () => {};
let globeCancelTravel = () => {};
let toastTimer;
let mascotTimer;
let speechTimer;
let activeTravel = null;
let travelInProgress = false;
let cursorTimer;
let foodViewerFrames = [];
let foodViewerFrameIndex = 0;
let foodViewerScale = 1;
let foodViewerOffsetX = 0;
let foodViewerOffsetY = 0;
let foodViewerPointers = new Map();
let foodViewerGesture = null;
let favorites = readFavorites();

const mascotStates = ["idle", "greeting", "dancing", "excited", "cooking", "flying"];

function imageUrl(fileName) {
  return `assets/images/foods/${encodeURIComponent(fileName)}`;
}

function readFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem("world-cuisine-favorites") || "[]");
    if (!Array.isArray(saved)) throw new TypeError("Favorite list is not an array");
    return saved.filter((id) => typeof id === "string");
  } catch (error) {
    console.error("Could not load saved recipes:", error);
    return [];
  }
}

function writeFavorites() {
  try {
    localStorage.setItem("world-cuisine-favorites", JSON.stringify(favorites));
    updateFavoriteCount();
  } catch (error) {
    console.error("Could not save favorite recipes:", error);
    showToast("Không thể lưu trên thiết bị này. Vui lòng kiểm tra cài đặt trình duyệt.");
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2800);
}

function setMascotState(state, message, duration = 2400) {
  const mascot = document.querySelector("#mascot-toggle");
  const speech = document.querySelector("#mascot-speech");
  if (!mascot || !mascotStates.includes(state)) return;
  mascotStates.forEach((name) => mascot.classList.remove(`mascot-${name}`));
  mascot.classList.add(`mascot-${state}`);
  if (message) {
    speech.textContent = message;
    speech.classList.add("is-visible");
  }
  window.clearTimeout(mascotTimer);
  window.clearTimeout(speechTimer);
  if (state !== "idle" && duration > 0) {
    mascotTimer = window.setTimeout(() => {
      mascotStates.forEach((name) => mascot.classList.remove(`mascot-${name}`));
      mascot.classList.add("mascot-idle");
    }, duration);
  }
  if (message && duration > 0) {
    speechTimer = window.setTimeout(() => speech.classList.remove("is-visible"), duration + 500);
  }
}

function getCountry(id) {
  return countries.find((country) => country.id === id);
}

function travelToCountry(id, afterArrival) {
  const country = getCountry(id);
  if (!country) {
    console.warn(`Cannot travel to unknown destination: ${id}`);
    return;
  }
  if (travelInProgress) return;
  if (id === selectedCountryId) {
    selectCountry(id);
    if (afterArrival) afterArrival();
    return;
  }

  const previousCountryId = selectedCountryId;
  const duration = 1750;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  globeFocus(id);
  if (reducedMotion) {
    selectCountry(id);
    document.querySelector("#destinations").scrollIntoView({ behavior: "auto", block: "start" });
    setMascotState("excited", `Đã đến ${country.name}! ${country.dish.name} đang chờ mình.`);
    if (afterArrival) afterArrival();
    return;
  }

  travelInProgress = true;
  selectedCountryId = id;
  renderCountryPills();
  globeTravel(id, duration);

  const overlay = document.querySelector("#travel-overlay");
  overlay.classList.add("is-active");
  overlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("is-traveling");
  document.querySelector("header").inert = true;
  document.querySelector("main").inert = true;
  document.querySelector("footer").inert = true;
  document.querySelector("#travel-title").textContent = country.name;
  document.querySelector("#travel-eyebrow").textContent = "CHUẨN BỊ CẤT CÁNH";
  document.querySelector("#travel-message").textContent = "Mochi đang tìm đường đến hương vị mới.";
  setMascotState("flying", `Cất cánh thôi! Mình đang bay đến ${country.name}.`, duration + 300);
  document.querySelector("#cancel-travel").focus();

  const travel = { id, previousCountryId, afterArrival, stageTimer: 0, finishTimer: 0 };
  activeTravel = travel;
  travel.stageTimer = window.setTimeout(() => {
    if (activeTravel !== travel) return;
    document.querySelector("#travel-eyebrow").textContent = "ĐANG BAY QUA BIỂU TƯỢNG ẨM THỰC";
    document.querySelector("#travel-message").textContent = `Hương vị ${country.dish.name} đang ở phía trước…`;
  }, 720);
  travel.finishTimer = window.setTimeout(() => {
    if (activeTravel !== travel) return;
    activeTravel = null;
    travelInProgress = false;
    overlay.classList.remove("is-active");
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-traveling");
    document.querySelector("header").inert = false;
    document.querySelector("main").inert = false;
    document.querySelector("footer").inert = false;
    selectCountry(id, false);
    document.querySelector("#destinations").scrollIntoView({ behavior: "smooth", block: "start" });
    setMascotState("excited", `Đã đến ${country.name}! ${country.dish.name} đang chờ mình.`);
    if (afterArrival) {
      window.setTimeout(afterArrival, 250);
    } else {
      window.setTimeout(() => document.querySelector("#view-country-dish").focus({ preventScroll: true }), 280);
    }
  }, duration);
}

function cancelTravel() {
  const travel = activeTravel;
  if (!travel) return;
  window.clearTimeout(travel.stageTimer);
  window.clearTimeout(travel.finishTimer);
  activeTravel = null;
  travelInProgress = false;
  globeCancelTravel();
  document.querySelector("#travel-overlay").classList.remove("is-active");
  document.querySelector("#travel-overlay").setAttribute("aria-hidden", "true");
  document.body.classList.remove("is-traveling");
  document.querySelector("header").inert = false;
  document.querySelector("main").inert = false;
  document.querySelector("footer").inert = false;
  if (travel.previousCountryId) {
    selectCountry(travel.previousCountryId, false);
    globeFocus(travel.previousCountryId);
    document.querySelector(`[data-country="${travel.previousCountryId}"]`)?.focus({ preventScroll: true });
  }
  setMascotState("idle", "Không sao, mình có thể đi lúc nào cũng được.");
}

function bindCursorHeart() {
  const heart = document.querySelector("#cursor-heart");
  let lastMove = 0;
  document.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const now = performance.now();
    if (now - lastMove < 45) return;
    lastMove = now;
    heart.style.left = `${event.clientX}px`;
    heart.style.top = `${event.clientY}px`;
    heart.classList.add("is-visible");
    window.clearTimeout(cursorTimer);
    cursorTimer = window.setTimeout(() => heart.classList.remove("is-visible"), 550);
  });
  document.addEventListener("pointerleave", () => heart.classList.remove("is-visible"));
}

function updateFavoriteCount() {
  document.querySelector("#favorite-count").textContent = String(favorites.length);
}

function renderCountryPills() {
  countryPills.innerHTML = countries.map((country) => `
    <button class="country-pill" type="button" data-country="${country.id}" aria-pressed="${country.id === selectedCountryId}">
      <span class="pill-flag" aria-hidden="true">${country.flag}</span>${country.name}
    </button>
  `).join("");
}

function selectCountry(id, moveGlobe = true) {
  const country = getCountry(id);
  if (!country) {
    console.warn(`Unknown culinary destination: ${id}`);
    return;
  }
  selectedCountryId = id;
  renderCountryPills();
  document.querySelector("#feature-region").textContent = country.region;
  document.querySelector("#feature-flag").textContent = country.flag;
  document.querySelector("#feature-name").textContent = country.name;
  document.querySelector("#feature-description").textContent = country.description;
  document.querySelector("#feature-dish").textContent = country.dish.name;
  document.querySelector("#feature-dish-note").textContent = country.dish.note;
  document.querySelector("#feature-drink").textContent = country.beverage.name;
  document.querySelector("#feature-drink-note").textContent = country.beverage.note;
  featureImage.src = imageUrl(country.dish.image);
  featureImage.alt = country.dish.photoAlt;
  document.querySelector("#photo-caption").textContent = `${country.dish.englishName.toUpperCase()} · ${country.englishName.toUpperCase()}`;
  document.querySelector("#photo-index").textContent = `${String(countries.indexOf(country) + 1).padStart(2, "0")} / ${String(countries.length).padStart(2, "0")}`;
  const favoriteButton = document.querySelector("#favorite-country");
  favoriteButton.setAttribute("aria-pressed", String(favorites.includes(id)));
  favoriteButton.textContent = favorites.includes(id) ? "♥" : "♡";
  if (moveGlobe) globeFocus(id);
}

function renderDishCards() {
  dishGrid.innerHTML = countries.map((country) => `
    <article class="dish-card">
      <button class="dish-card-main" type="button" data-open-recipe="${country.id}" aria-label="Mở công thức ${country.dish.name}, ${country.name}">
        <div class="dish-card-image">
          <img src="${imageUrl(country.dish.image)}" alt="${country.dish.photoAlt}" loading="lazy">
          <span class="dish-country">${country.flag}<span>${country.name}</span></span>
          <span class="dish-open" aria-hidden="true">↗</span>
        </div>
        <div class="dish-card-copy">
          <div><h3>${country.dish.name}</h3><p>${country.dish.note}</p></div>
          <span>${country.dish.cookMinutes} phút</span>
        </div>
      </button>
      <button class="dish-viewer-open" type="button" data-view-food="${country.id}" aria-label="Xem ảnh ${country.dish.name} toàn màn hình">⤢</button>
    </article>
  `).join("");
}

function formatAmount(amount) {
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(amount);
}

function updateFoodViewerTransform() {
  const imageWidth = foodViewerImage.naturalWidth;
  const imageHeight = foodViewerImage.naturalHeight;
  const stageWidth = foodViewerStage.clientWidth;
  const stageHeight = foodViewerStage.clientHeight;
  if (!imageWidth || !imageHeight || !stageWidth || !stageHeight) return;

  const fitScale = Math.min(stageWidth / imageWidth, stageHeight / imageHeight);
  const maxX = Math.max(0, (imageWidth * fitScale * foodViewerScale - stageWidth) / 2);
  const maxY = Math.max(0, (imageHeight * fitScale * foodViewerScale - stageHeight) / 2);
  foodViewerOffsetX = Math.max(-maxX, Math.min(maxX, foodViewerOffsetX));
  foodViewerOffsetY = Math.max(-maxY, Math.min(maxY, foodViewerOffsetY));
  foodViewerImage.style.transform = `translate(${foodViewerOffsetX}px, ${foodViewerOffsetY}px) scale(${foodViewerScale})`;
  foodViewerStage.classList.toggle("is-zoomed", foodViewerScale > 1);
  document.querySelector("#food-viewer-zoom-level").textContent = `${Math.round(foodViewerScale * 100)}%`;
}

function resetFoodViewer() {
  foodViewerScale = 1;
  foodViewerOffsetX = 0;
  foodViewerOffsetY = 0;
  foodViewerPointers.clear();
  foodViewerGesture = null;
  foodViewerStage.classList.remove("is-dragging");
  updateFoodViewerTransform();
}

function setFoodViewerScale(scale) {
  foodViewerScale = Math.max(1, Math.min(3, scale));
  if (foodViewerScale === 1) {
    foodViewerOffsetX = 0;
    foodViewerOffsetY = 0;
  }
  updateFoodViewerTransform();
}

function setFoodViewerFrame(index) {
  if (!foodViewerFrames.length) return;
  foodViewerFrameIndex = (index + foodViewerFrames.length) % foodViewerFrames.length;
  foodViewerImage.src = foodViewerFrames[foodViewerFrameIndex];
}

function openFoodViewer(id) {
  const country = getCountry(id);
  if (!country) {
    console.warn(`Cannot open food viewer for unknown destination: ${id}`);
    return;
  }

  const dish = country.dish;
  const frames = Array.isArray(dish.turntableFrames) ? dish.turntableFrames.filter((frame) => typeof frame === "string") : [];
  foodViewerFrames = frames.length > 1 ? frames.map(imageUrl) : [imageUrl(dish.image)];
  foodViewerFrameIndex = 0;
  foodViewerImage.alt = dish.photoAlt;
  foodViewerImage.src = foodViewerFrames[0];
  document.querySelector("#food-viewer-title").textContent = dish.name;
  document.querySelector("#food-viewer-country").textContent = `${country.flag} ${country.name} · ${dish.englishName}`;
  document.querySelector("#food-viewer-story").textContent = dish.story;
  document.querySelector("#food-viewer-caption").textContent = `${dish.englishName.toUpperCase()} · ${country.englishName.toUpperCase()}`;
  document.querySelector("#food-viewer-ingredients").innerHTML = dish.ingredients.map((item) => `
    <li><span>${item.name}</span><strong>${formatAmount(item.amount)} ${item.unit}</strong></li>
  `).join("");

  const hasTurntable = foodViewerFrames.length > 1;
  document.querySelector("#food-viewer-badge").textContent = hasTurntable
    ? `ẢNH 360° · ${foodViewerFrames.length} GÓC`
    : "ẢNH TĨNH · 1 GÓC";
  document.querySelector("#food-viewer-mode").textContent = hasTurntable
    ? `Ảnh đa góc · ${foodViewerFrames.length} khung`
    : "Ảnh tĩnh · một góc";
  document.querySelector("#food-viewer-mode-detail").textContent = hasTurntable
    ? "Kéo ngang để xem các góc chụp thật."
    : "Không giả lập xoay khi thiếu dữ liệu nhiều góc.";
  document.querySelector("#food-viewer-hint").textContent = hasTurntable
    ? "Kéo ngang hoặc vuốt để xem từng góc chụp; dùng điều khiển để phóng to."
    : "Ảnh hiện có là một góc chụp; chưa có ảnh đa góc hoặc mô hình 3D cho món này.";

  resetFoodViewer();
  if (!foodViewer.open) foodViewer.showModal();
}

function bindFoodViewer() {
  foodViewer.querySelectorAll("[data-viewer-zoom]").forEach((button) => {
    button.addEventListener("click", () => {
      setFoodViewerScale(foodViewerScale + (button.dataset.viewerZoom === "in" ? 0.25 : -0.25));
    });
  });
  foodViewer.querySelector("[data-viewer-reset]").addEventListener("click", resetFoodViewer);
  document.querySelector("#close-food-viewer").addEventListener("click", () => foodViewer.close());
  foodViewer.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    foodViewer.close();
  });

  foodViewerStage.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    foodViewerStage.setPointerCapture(event.pointerId);
    foodViewerPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (foodViewerPointers.size > 1) {
      const points = [...foodViewerPointers.values()];
      foodViewerGesture = {
        type: "pinch",
        scale: foodViewerScale,
        distance: Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)
      };
    } else {
      foodViewerGesture = {
        type: foodViewerFrames.length > 1 && foodViewerScale === 1 ? "rotate" : "pan",
        x: event.clientX,
        y: event.clientY,
        offsetX: foodViewerOffsetX,
        offsetY: foodViewerOffsetY,
        distance: 0,
        frameSteps: 0
      };
    }
    foodViewerStage.classList.add("is-dragging");
  });

  foodViewerStage.addEventListener("pointermove", (event) => {
    if (!foodViewerPointers.has(event.pointerId) || !foodViewerGesture) return;
    foodViewerPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (foodViewerPointers.size > 1 && foodViewerGesture.type === "pinch") {
      const points = [...foodViewerPointers.values()];
      const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      setFoodViewerScale(foodViewerGesture.scale * distance / Math.max(1, foodViewerGesture.distance));
      return;
    }

    const deltaX = event.clientX - foodViewerGesture.x;
    const deltaY = event.clientY - foodViewerGesture.y;
    if (foodViewerGesture.type === "rotate") {
      foodViewerGesture.distance += deltaX;
      const steps = Math.trunc(foodViewerGesture.distance / 14);
      if (steps !== foodViewerGesture.frameSteps) {
        setFoodViewerFrame(foodViewerFrameIndex - (steps - foodViewerGesture.frameSteps));
        foodViewerGesture.frameSteps = steps;
      }
    } else if (foodViewerScale > 1) {
      foodViewerOffsetX = foodViewerGesture.offsetX + deltaX;
      foodViewerOffsetY = foodViewerGesture.offsetY + deltaY;
      updateFoodViewerTransform();
    }
  });

  const endGesture = (event) => {
    foodViewerPointers.delete(event.pointerId);
    foodViewerStage.classList.remove("is-dragging");
    if (!foodViewerPointers.size) {
      foodViewerGesture = null;
      return;
    }
    const [remaining] = [...foodViewerPointers.values()];
    foodViewerGesture = {
      type: foodViewerFrames.length > 1 && foodViewerScale === 1 ? "rotate" : "pan",
      x: remaining.x,
      y: remaining.y,
      offsetX: foodViewerOffsetX,
      offsetY: foodViewerOffsetY,
      distance: 0,
      frameSteps: 0
    };
  };
  foodViewerStage.addEventListener("pointerup", endGesture);
  foodViewerStage.addEventListener("pointercancel", endGesture);
  foodViewerStage.addEventListener("wheel", (event) => {
    if (!foodViewer.open) return;
    event.preventDefault();
    setFoodViewerScale(foodViewerScale + (event.deltaY < 0 ? 0.1 : -0.1));
  }, { passive: false });
  foodViewerImage.addEventListener("load", updateFoodViewerTransform);
  foodViewer.addEventListener("click", (event) => {
    if (event.target === foodViewer) foodViewer.close();
  });
  foodViewer.addEventListener("close", resetFoodViewer);

  const fullscreenButton = document.querySelector("#food-viewer-fullscreen");
  fullscreenButton.disabled = typeof foodViewerLayout.requestFullscreen !== "function";
  fullscreenButton.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement === foodViewerLayout) await document.exitFullscreen();
      else await foodViewerLayout.requestFullscreen();
    } catch (error) {
      console.error("Could not toggle food viewer fullscreen:", error);
      showToast("Không thể mở chế độ toàn màn hình trên thiết bị này.");
    }
  });
  document.addEventListener("fullscreenchange", () => {
    fullscreenButton.textContent = document.fullscreenElement === foodViewerLayout ? "Thoát toàn màn hình" : "Toàn màn hình";
    updateFoodViewerTransform();
  });
  window.addEventListener("resize", updateFoodViewerTransform);
}

function setupScrollReveal() {
  const revealTargets = document.querySelectorAll(".destination-section, .dishes-section, .story-section, .dish-card");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    revealTargets.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      currentObserver.unobserve(entry.target);
    });
  }, { threshold: 0.08 });
  revealTargets.forEach((element, index) => {
    element.style.setProperty("--reveal-delay", `${Math.min(index % 5, 4) * 55}ms`);
    element.classList.add("scroll-reveal");
    observer.observe(element);
  });
}

function renderRecipe(country) {
  const dish = country.dish;
  servings = dish.serves;
  setMascotState("cooking", `Tạp dề sẵn sàng! Cùng nấu ${dish.name} nhé.`, 3200);
  recipeDialog.setAttribute("aria-labelledby", "dialog-title");
  recipeDialog.querySelector("#dialog-content").innerHTML = `
    <div class="dialog-hero">
      <img src="${imageUrl(dish.image)}" alt="${dish.photoAlt}">
      <div class="dialog-hero-copy"><p>${country.flag} ${country.name.toUpperCase()} · CÔNG THỨC</p><h2 id="dialog-title">${dish.name}</h2></div>
    </div>
    <div class="dialog-body">
      <p class="dialog-intro">${dish.story}</p>
      <div class="recipe-facts">
        <div><span>CHUẨN BỊ</span><strong>${dish.prepMinutes} phút</strong></div>
        <div><span>NẤU</span><strong>${dish.cookMinutes} phút</strong></div>
        <div><span>ĐỘ KHÓ</span><strong>Dễ làm tại nhà</strong></div>
      </div>
      <button class="recipe-view-photo" type="button" data-view-food="${country.id}">Mở ảnh món ăn toàn màn hình <span aria-hidden="true">↗</span></button>
      <div class="recipe-columns">
        <section>
          <h3>Nguyên liệu</h3>
          <div class="servings"><span>Khẩu phần</span><button type="button" data-serving-change="-1" aria-label="Giảm khẩu phần">−</button><strong id="serving-count">${servings}</strong><button type="button" data-serving-change="1" aria-label="Tăng khẩu phần">+</button></div>
          <ul class="ingredient-list">${dish.ingredients.map((item, index) => `
            <li><label><input type="checkbox" data-ingredient="${index}"><span data-amount="${item.amount}" data-unit="${item.unit}">${formatAmount(item.amount * servings / dish.serves)} ${item.unit} ${item.name}</span></label></li>
          `).join("")}</ul>
        </section>
        <section>
          <h3>Trong căn bếp</h3>
          <ol class="step-list">${dish.steps.map((step) => `<li>${step}</li>`).join("")}</ol>
        </section>
      </div>
      <p class="recipe-story"><strong>Một chút bối cảnh.</strong> ${dish.story}</p>
      <p class="recipe-story"><strong>Thức uống đi cùng.</strong> ${country.beverage.name} — ${country.beverage.note}</p>
      <p class="recipe-story"><strong>Lưu ý.</strong> Đây là công thức tham khảo để nấu tại nhà; gia vị và cách chế biến có thể điều chỉnh theo khẩu vị.</p>
    </div>
  `;
  recipeDialog.showModal();
}

function updateRecipeServings(change) {
  const country = getCountry(selectedCountryId);
  if (!country) {
    console.warn(`Cannot update servings for unknown destination: ${selectedCountryId}`);
    return;
  }
  servings = Math.min(20, Math.max(1, servings + change));
  document.querySelector("#serving-count").textContent = String(servings);
  document.querySelectorAll(".ingredient-list [data-amount]").forEach((amount) => {
    const item = country.dish.ingredients[Number(amount.closest("li").querySelector("input").dataset.ingredient)];
    amount.textContent = `${formatAmount(Number(amount.dataset.amount) * servings / country.dish.serves)} ${amount.dataset.unit} ${item.name}`;
  });
}

function toggleFavorite(id) {
  if (favorites.includes(id)) {
    favorites = favorites.filter((favorite) => favorite !== id);
    showToast("Đã gỡ khỏi tủ món ăn.");
  } else {
    favorites = [...favorites, id];
    showToast("Đã lưu vào tủ món ăn.");
  }
  writeFavorites();
  if (selectedCountryId) selectCountry(selectedCountryId, false);
  renderCollection();
}

function renderCollection() {
  const list = document.querySelector("#collection-list");
  const savedCountries = favorites.map(getCountry).filter(Boolean);
  if (!savedCountries.length) {
    list.innerHTML = '<div class="empty-collection">Tủ món ăn vẫn còn trống. Chọn biểu tượng ♡ bên cạnh một món ăn để lưu lại nhé.</div>';
    return;
  }
  list.innerHTML = `<div class="saved-list">${savedCountries.map((country) => `
    <article class="saved-item">
      <img src="${imageUrl(country.dish.image)}" alt="">
      <div><strong>${country.dish.name}</strong><span>${country.flag} ${country.name}</span></div>
      <button type="button" data-remove-favorite="${country.id}">Gỡ bỏ</button>
    </article>
  `).join("")}</div>`;
}

function bindInterface() {
  countryPills.addEventListener("click", (event) => {
    const button = event.target.closest("[data-country]");
    if (button) travelToCountry(button.dataset.country);
  });

  dishGrid.addEventListener("click", (event) => {
    const viewerButton = event.target.closest("[data-view-food]");
    if (viewerButton) {
      openFoodViewer(viewerButton.dataset.viewFood);
      return;
    }
    const card = event.target.closest("[data-open-recipe]");
    if (!card) return;
    travelToCountry(card.dataset.openRecipe, () => renderRecipe(getCountry(card.dataset.openRecipe)));
  });

  document.querySelector("#view-food-photo").addEventListener("click", () => openFoodViewer(selectedCountryId));
  document.querySelector("#view-country-dish").addEventListener("click", () => renderRecipe(getCountry(selectedCountryId)));
  document.querySelector("#favorite-country").addEventListener("click", () => toggleFavorite(selectedCountryId));
  document.querySelector("#open-collection").addEventListener("click", () => {
    renderCollection();
    collectionDialog.showModal();
  });
  document.querySelector("#close-recipe").addEventListener("click", () => recipeDialog.close());
  document.querySelector("#close-collection").addEventListener("click", () => collectionDialog.close());
  document.querySelector("#cancel-travel").addEventListener("click", cancelTravel);
  document.querySelector("#travel-overlay").addEventListener("keydown", (event) => {
    if (event.key === "Escape") cancelTravel();
    if (event.key === "Tab") {
      event.preventDefault();
      document.querySelector("#cancel-travel").focus();
    }
  });
  document.querySelector("#mascot-toggle").addEventListener("click", () => {
    setMascotState("dancing", "Yay! Cảm ơn bạn đã ghé chơi với Mochi 💗");
  });
  // Mochi feature logic (Requirements 1, 2, 3)
  const initialCard = document.querySelector("#mochi-initial-card");
  const mascotToggle = document.querySelector("#mascot-toggle");
  const chatBox = document.querySelector("#mochi-chat-box");
  const chatClose = document.querySelector("#mochi-chat-close");
  const chatForm = document.querySelector("#mochi-chat-form");
  const chatInput = document.querySelector("#mochi-chat-input");
  const chatBody = document.querySelector("#mochi-chat-body");
  const suggestionsEl = document.querySelector("#mochi-chat-suggestions");

  const zoomOverlay = document.createElement("div");
  zoomOverlay.className = "mochi-zoom-overlay";
  zoomOverlay.innerHTML = `
    <div class="mochi-zoomed-card">
      <img src="assets/images/mascot/chibi_cat_chef_00004_.png" alt="Mochi">
      <p class="mochi-zoomed-text">Úm ba la bùm! Chào bạn, nay Mochi sẽ đồng hành cùng bạn nhaaaaa!</p>
    </div>
  `;
  document.body.appendChild(zoomOverlay);

  if (initialCard) {
    initialCard.addEventListener("click", () => {
      zoomOverlay.classList.add("is-active");
      window.setTimeout(() => {
        zoomOverlay.classList.remove("is-active");
      }, 2500);
    });
  }

  if (mascotToggle && chatBox) {
    mascotToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = chatBox.classList.contains("is-open");
      if (isOpen) {
        chatBox.classList.remove("is-open");
        chatBox.setAttribute("aria-hidden", "true");
      } else {
        chatBox.classList.add("is-open");
        chatBox.setAttribute("aria-hidden", "false");
        chatInput.focus();
        chatBody.scrollTop = chatBody.scrollHeight;
      }
    });
  }

  if (chatClose && chatBox) {
    chatClose.addEventListener("click", () => {
      chatBox.classList.remove("is-open");
      chatBox.setAttribute("aria-hidden", "true");
    });
  }

  document.addEventListener("click", (e) => {
    if (chatBox && chatBox.classList.contains("is-open")) {
      if (!chatBox.contains(e.target) && !mascotToggle.contains(e.target)) {
        chatBox.classList.remove("is-open");
        chatBox.setAttribute("aria-hidden", "true");
      }
    }
  });
  if (suggestionsEl) {
    suggestionsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-suggestion]");
      if (btn) {
        const query = btn.dataset.suggestion;
        chatInput.value = query;
        handleMochiChat(query);
      }
    });
  }

  if (chatForm) {
    chatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = chatInput.value.trim();
      if (!text) return;
      handleMochiChat(text);
      chatInput.value = "";
    });
  }

  function appendChatMessage(sender, htmlContent) {
    const msgDiv = document.createElement("div");
    msgDiv.className = `mochi-chat-msg ${sender === "user" ? "mochi-user-msg" : "mochi-bot-msg"}`;
    msgDiv.innerHTML = htmlContent;
    chatBody.appendChild(msgDiv);
    chatBody.scrollTop = chatBody.scrollHeight;
  }

  function handleMochiChat(userQuery) {
    appendChatMessage("user", escapeHtml(userQuery));

    const queryLower = userQuery.toLowerCase();
    let matchedPlace = null;
    let matchedDish = null;

    for (const place of countries) {
      const pName = place.name.toLowerCase();
      const eName = (place.englishName || "").toLowerCase();
      const dName = place.dish && place.dish.name ? place.dish.name.toLowerCase() : "";
      const dEngName = place.dish && place.dish.englishName ? place.dish.englishName.toLowerCase() : "";

      if (queryLower.includes(pName) || queryLower.includes(eName) || queryLower.includes(dName) || queryLower.includes(dEngName)) {
        matchedPlace = place;
        matchedDish = place.dish;
        break;
      }
    }

    if (!matchedPlace && countries.length > 0) {
      for (const place of countries) {
        if (place.dish && place.dish.ingredients) {
          for (const ing of place.dish.ingredients) {
            if (queryLower.includes(ing.name.toLowerCase())) {
              matchedPlace = place;
              matchedDish = place.dish;
              break;
            }
          }
        }
        if (matchedPlace) break;
      }
    }

    if (!matchedPlace && countries.length > 0) {
      matchedPlace = countries[0];
      matchedDish = matchedPlace.dish;
    }

    window.setTimeout(() => {
      if (!matchedPlace || !matchedDish) {
        appendChatMessage("bot", "Mochi chưa tìm thấy món ăn bạn hỏi trong `data/places.json`. Bạn hãy hỏi về Phở bò, Sushi, Pad Thai hoặc các điểm đến khác nhé!");
        return;
      }

      let reply = "";
      const isAskingRecipe = queryLower.includes("cách làm") || queryLower.includes("nấu") || queryLower.includes("công thức") || queryLower.includes("làm thế nào");
      const isAskingOrigin = queryLower.includes("xuất xứ") || queryLower.includes("nước nào") || queryLower.includes("quốc gia") || queryLower.includes("ở đâu");
      const isAskingFlavor = queryLower.includes("hương vị") || queryLower.includes("vị") || queryLower.includes("ngon không");
      const isAskingReview = queryLower.includes("đánh giá") || queryLower.includes("nhận xét") || queryLower.includes("cảm nhận") || queryLower.includes("review");

      if (isAskingRecipe) {
        const stepsHtml = matchedDish.steps ? matchedDish.steps.map((s, idx) => `<li>${idx + 1}. ${s}</li>`).join("") : "Đang cập nhật công thức.";
        reply = `<strong>Cách làm ${matchedDish.name} (${matchedPlace.name}):</strong><br>` +
                `⏱ Chuẩn bị: ${matchedDish.prepMinutes || 30} phút | Nấu: ${matchedDish.cookMinutes || 60} phút<br>` +
                `<ul style="margin: 6px 0 0 16px; padding:0;">${stepsHtml}</ul>`;
      } else if (isAskingOrigin) {
        reply = `📍 Món <strong>${matchedDish.name}</strong> xuất xứ từ <strong>${matchedPlace.name}</strong> (${matchedPlace.region || matchedPlace.continent}).<br>` +
                `<em>${matchedPlace.tagline || ""}</em>`;
      } else if (isAskingFlavor) {
        const flavors = matchedPlace.flavor ? Object.entries(matchedPlace.flavor).map(([k, v]) => `• ${k}: ${v}/5`).join("<br>") : "";
        reply = `✨ <strong>Hương vị ${matchedDish.name}:</strong><br>` +
                `${matchedDish.note || matchedPlace.description}<br>` +
                (flavors ? `<br><strong>Chỉ số vị giác:</strong><br>${flavors}` : "");
      } else if (isAskingReview) {
        reply = `💖 <strong>Đánh giá về ${matchedDish.name} (${matchedPlace.name}):</strong><br>` +
                `${matchedPlace.culture || matchedDish.story || "Hương vị đậm đà khó quên, xứng đáng thưởng thức."}`;
      } else {
        reply = `🌟 <strong>${matchedDish.name}</strong> từ <strong>${matchedPlace.name}</strong> (${matchedPlace.flag}):<br>` +
                `• <strong>Mô tả:</strong> ${matchedDish.note || matchedPlace.description}<br>` +
                `• <strong>Xuất xứ:</strong> ${matchedPlace.name} (${matchedPlace.region})<br>` +
                `• <strong>Câu chuyện:</strong> ${matchedPlace.history || matchedDish.story || "Hương vị tuyệt hảo."}`;
      }

      appendChatMessage("bot", reply);
    }, 400);
  }

  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  document.querySelector("#dialog-content").addEventListener("click", (event) => {
    const viewerButton = event.target.closest("[data-view-food]");
    if (viewerButton) {
      recipeDialog.close();
      openFoodViewer(viewerButton.dataset.viewFood);
      return;
    }
    const button = event.target.closest("[data-serving-change]");
    if (button) updateRecipeServings(Number(button.dataset.servingChange));
  });
  document.querySelector("#collection-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-favorite]");
    if (button) toggleFavorite(button.dataset.removeFavorite);
  });

  for (const dialog of [recipeDialog, collectionDialog]) {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  }
  bindFoodViewer();

  const menuToggle = document.querySelector("#menu-toggle");
  const navigation = document.querySelector("#primary-nav");
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    navigation.classList.toggle("is-open", !isOpen);
  });
  navigation.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      navigation.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
    }
  });
}

async function loadCountries() {
  const response = await fetch("data/places.json", { cache: "no-store" });
  if (!response.ok) throw new Error(`Could not load country data (${response.status})`);
  const records = await response.json();
  if (!Array.isArray(records) || records.length === 0 || records.some((country) => !country.dish || !country.beverage || !country.coordinates)) {
    throw new Error("Country data is empty or missing required culinary details");
  }
  countries = records;
  renderCountryPills();
  renderDishCards();
  setupScrollReveal();
  updateFavoriteCount();
  bindInterface();
  selectCountry(countries[0].id, false);
  setMascotState("greeting", "Xin chào! Cùng mình khám phá nhé ✨", 3000);
  bindCursorHeart();
  await initializeGlobe().catch((error) => {
    console.error("Could not initialize the 3D globe:", error);
    const fallback = document.querySelector("#globe-fallback");
    fallback.innerHTML = '<span class="fallback-globe" aria-hidden="true">◎</span><span>Không tải được địa cầu 3D. Bạn vẫn có thể chọn điểm đến bên dưới.</span>';
  });
  document.querySelector("#loading-screen").classList.add("is-hidden");
}

function addGlobeBow(THREE, globe) {
  const bow = new THREE.Group();
  bow.position.set(0, 1.12, 0.76);
  const material = new THREE.MeshPhongMaterial({
    color: 0xe875a8,
    specular: 0xfff1f8,
    shininess: 72
  });
  const wingShape = new THREE.Shape();
  wingShape.moveTo(-0.035, 0);
  wingShape.bezierCurveTo(-0.2, 0.24, -0.5, 0.26, -0.53, 0.06);
  wingShape.bezierCurveTo(-0.58, -0.14, -0.29, -0.24, -0.035, 0);
  const wingGeometry = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.025,
    bevelThickness: 0.025
  });
  const leftWing = new THREE.Mesh(wingGeometry, material);
  const rightWing = new THREE.Mesh(wingGeometry, material);
  rightWing.scale.x = -1;
  bow.add(leftWing, rightWing);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 16), material);
  knot.scale.set(0.95, 0.78, 0.75);
  knot.position.set(0, 0, 0.055);
  bow.add(knot);
  globe.add(bow);
  return bow;
}

function addGlobeClouds(THREE, globe) {
  const clouds = new THREE.Group();
  const material = new THREE.MeshPhongMaterial({
    color: 0xfff9ff,
    transparent: true,
    opacity: 0.58,
    depthWrite: false
  });
  const puffGeometry = new THREE.SphereGeometry(0.12, 14, 12);
  const cloudLocations = [
    { lat: 18, lon: 111, size: 1.1 },
    { lat: 46, lon: 93, size: 0.8 },
    { lat: -12, lon: 132, size: 0.9 },
    { lat: 30, lon: 146, size: 0.72 }
  ];
  for (const location of cloudLocations) {
    const lat = THREE.MathUtils.degToRad(location.lat);
    const lon = THREE.MathUtils.degToRad(location.lon);
    const normal = new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
    const cloud = new THREE.Group();
    cloud.position.copy(normal).multiplyScalar(1.34);
    cloud.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    cloud.scale.setScalar(location.size);
    for (let index = 0; index < 3; index += 1) {
      const puff = new THREE.Mesh(puffGeometry, material);
      puff.position.set((index - 1) * 0.12, index === 1 ? 0.035 : 0, 0.015);
      puff.scale.set(1.2, 0.75 + index * 0.06, 0.7);
      cloud.add(puff);
    }
    clouds.add(cloud);
  }
  globe.add(clouds);
}

function addOrbitingHearts(THREE, scene) {
  const orbit = new THREE.Group();
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.2);
  heartShape.bezierCurveTo(-0.34, 0.02, -0.28, 0.28, -0.1, 0.25);
  heartShape.bezierCurveTo(-0.02, 0.24, 0, 0.18, 0, 0.18);
  heartShape.bezierCurveTo(0.11, 0.35, 0.35, 0.26, 0.33, 0.08);
  heartShape.bezierCurveTo(0.31, -0.04, 0.13, -0.15, 0, -0.2);
  const geometry = new THREE.ShapeGeometry(heartShape);
  const colors = [0xe87fae, 0xc99cda, 0xf1a9c5];
  for (let index = 0; index < 3; index += 1) {
    const angle = index * (Math.PI * 2 / 3);
    const heart = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ color: colors[index], transparent: true, opacity: 0.84, side: THREE.DoubleSide })
    );
    heart.position.set(Math.sin(angle) * 1.67, Math.sin(angle * 2) * 0.48, Math.cos(angle) * 1.67);
    heart.scale.setScalar(0.42 + index * 0.05);
    heart.lookAt(heart.position.clone().multiplyScalar(2));
    orbit.add(heart);
  }
  scene.add(orbit);
  return orbit;
}

async function initializeGlobe() {
  const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js");
  const mapResponse = await fetch("assets/models/ne_110m_land.geojson");
  if (!mapResponse.ok) throw new Error(`Could not load globe coastlines (${mapResponse.status})`);
  const mapData = await mapResponse.json();
  const textureCanvas = document.createElement("canvas");
  textureCanvas.width = 2048;
  textureCanvas.height = 1024;
  const textureContext = textureCanvas.getContext("2d");
  textureContext.fillStyle = "#f4dce8";
  textureContext.fillRect(0, 0, textureCanvas.width, textureCanvas.height);
  textureContext.fillStyle = "#e9a9c2";
  textureContext.strokeStyle = "#fff2f8";
  textureContext.lineWidth = 1.4;
  for (const feature of mapData.features) {
    const geometry = feature.geometry;
    const polygons = geometry.type === "Polygon"
      ? [geometry.coordinates]
      : geometry.type === "MultiPolygon"
        ? geometry.coordinates
        : [];
    for (const polygon of polygons) {
      const ring = polygon[0];
      let segment = [];
      const drawSegment = () => {
        if (segment.length < 3) return;
        textureContext.beginPath();
        segment.forEach(([longitude, latitude], index) => {
          const x = (longitude + 180) / 360 * textureCanvas.width;
          const y = (90 - latitude) / 180 * textureCanvas.height;
          if (index === 0) textureContext.moveTo(x, y);
          else textureContext.lineTo(x, y);
        });
        textureContext.closePath();
        textureContext.fill();
        textureContext.stroke();
        segment = [];
      };
      for (let index = 0; index < ring.length; index += 1) {
        const point = ring[index];
        const previous = ring[index - 1];
        if (previous && Math.abs(point[0] - previous[0]) > 180) drawSegment();
        segment.push(point);
      }
      drawSegment();
    }
  }
  const landTexture = new THREE.CanvasTexture(textureCanvas);
  landTexture.colorSpace = THREE.SRGBColorSpace;
  landTexture.wrapS = THREE.RepeatWrapping;
  landTexture.offset.x = 0.25;
  landTexture.needsUpdate = true;
  const canvas = document.querySelector("#globe");
  const wrap = canvas.parentElement;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0, 4.65);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  scene.add(new THREE.AmbientLight(0xffe6d9, 2.2));
  const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
  keyLight.position.set(-3, 4, 5);
  scene.add(keyLight);
  const rimLight = new THREE.PointLight(0xc87879, 14, 8);
  rimLight.position.set(3, -1, -2);
  scene.add(rimLight);

  const globe = new THREE.Group();
  scene.add(globe);
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.34, 56, 48),
    new THREE.MeshPhongMaterial({ map: landTexture, specular: 0xfff8ec, shininess: 19 })
  );
  globe.add(sphere);

  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.38, 48, 40),
    new THREE.MeshBasicMaterial({ color: 0xffc7e0, transparent: true, opacity: 0.13, side: THREE.BackSide })
  );
  globe.add(atmosphere);
  addGlobeBow(THREE, globe);
  addGlobeClouds(THREE, globe);
  const orbitingHearts = addOrbitingHearts(THREE, scene);

  const gridMaterial = new THREE.LineBasicMaterial({ color: 0xd895b2, transparent: true, opacity: 0.25 });
  for (let latitude = -60; latitude <= 60; latitude += 30) {
    const points = [];
    const phi = THREE.MathUtils.degToRad(latitude);
    for (let step = 0; step <= 96; step += 1) {
      const theta = step / 96 * Math.PI * 2;
      points.push(new THREE.Vector3(
        1.344 * Math.cos(phi) * Math.sin(theta),
        1.344 * Math.sin(phi),
        1.344 * Math.cos(phi) * Math.cos(theta)
      ));
    }
    globe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), gridMaterial));
  }
  for (let longitude = 0; longitude < 180; longitude += 30) {
    const points = [];
    const theta = THREE.MathUtils.degToRad(longitude);
    for (let step = 0; step <= 80; step += 1) {
      const phi = -Math.PI / 2 + step / 80 * Math.PI;
      points.push(new THREE.Vector3(
        1.345 * Math.cos(phi) * Math.sin(theta),
        1.345 * Math.sin(phi),
        1.345 * Math.cos(phi) * Math.cos(theta)
      ));
    }
    globe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), gridMaterial));
  }

  const markers = [];
  const markerById = new Map();
  const tooltip = document.querySelector("#globe-tooltip");
  const dotGeometry = new THREE.SphereGeometry(0.047, 14, 12);
  for (const country of countries) {
    const lat = THREE.MathUtils.degToRad(country.coordinates.lat);
    const lon = THREE.MathUtils.degToRad(country.coordinates.lon);
    const normal = new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
    const marker = new THREE.Mesh(dotGeometry, new THREE.MeshBasicMaterial({ color: 0x9b5555 }));
    marker.position.copy(normal).multiplyScalar(1.365);
    marker.userData.countryId = country.id;
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.061, 0.074, 28),
      new THREE.MeshBasicMaterial({ color: 0xbf7974, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    halo.position.copy(normal).multiplyScalar(1.366);
    halo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    globe.add(marker, halo);
    markers.push(marker);
    markerById.set(country.id, { marker, halo });
  }

  let dragging = false;
  let moved = false;
  let hoveredCountryId = "";
  let previousX = 0;
  let previousY = 0;
  let zoomTravel = null;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let targetRotation = -THREE.MathUtils.degToRad(countries[0].coordinates.lon);
  globe.rotation.y = targetRotation;
  globeFocus = (id) => {
    const country = getCountry(id);
    if (country) targetRotation = -THREE.MathUtils.degToRad(country.coordinates.lon);
  };
  globeTravel = (id, duration) => {
    const country = getCountry(id);
    if (!country) return;
    targetRotation = -THREE.MathUtils.degToRad(country.coordinates.lon);
    zoomTravel = { startedAt: performance.now(), duration, startDistance: camera.position.z, nearDistance: 2.55 };
  };
  globeCancelTravel = () => {
    if (zoomTravel) camera.position.z = zoomTravel.startDistance;
    zoomTravel = null;
  };

  function updateHover(event) {
    const bounds = canvas.getBoundingClientRect();
    const pointer = new THREE.Vector2(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      -((event.clientY - bounds.top) / bounds.height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(pointer, camera);
    const visibleMarkers = markers.filter((marker) => marker.getWorldPosition(new THREE.Vector3()).z > 0);
    const [hit] = raycaster.intersectObjects(visibleMarkers, false);
    hoveredCountryId = hit ? hit.object.userData.countryId : "";
    if (hit) {
      const country = getCountry(hoveredCountryId);
      tooltip.textContent = `${country.flag} ${country.name}`;
      tooltip.style.left = `${event.clientX - bounds.left + 12}px`;
      tooltip.style.top = `${event.clientY - bounds.top - 18}px`;
      tooltip.classList.add("is-visible");
      tooltip.setAttribute("aria-hidden", "false");
      canvas.style.cursor = "pointer";
    } else {
      tooltip.classList.remove("is-visible");
      tooltip.setAttribute("aria-hidden", "true");
      canvas.style.cursor = dragging ? "grabbing" : "grab";
    }
  }

  canvas.addEventListener("pointerdown", (event) => {
    dragging = true;
    moved = false;
    previousX = event.clientX;
    previousY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!dragging) {
      if (event.pointerType === "mouse") updateHover(event);
      return;
    }
    const deltaX = event.clientX - previousX;
    const deltaY = event.clientY - previousY;
    if (Math.abs(deltaX) + Math.abs(deltaY) > 2) moved = true;
    globe.rotation.y += deltaX * 0.006;
    globe.rotation.x = THREE.MathUtils.clamp(globe.rotation.x + deltaY * 0.004, -0.75, 0.75);
    targetRotation = globe.rotation.y;
    previousX = event.clientX;
    previousY = event.clientY;
  });
  canvas.addEventListener("pointerup", (event) => {
    if (!dragging) return;
    dragging = false;
    if (!moved) {
      const bounds = canvas.getBoundingClientRect();
      const pointer = new THREE.Vector2(
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
        -((event.clientY - bounds.top) / bounds.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(pointer, camera);
      const visibleMarkers = markers.filter((marker) => {
        const worldPosition = marker.getWorldPosition(new THREE.Vector3());
        return worldPosition.z > 0;
      });
      const [hit] = raycaster.intersectObjects(visibleMarkers, false);
      if (hit) travelToCountry(hit.object.userData.countryId);
    }
  });
  canvas.addEventListener("pointercancel", () => { dragging = false; });
  canvas.addEventListener("pointerleave", () => {
    if (dragging) return;
    hoveredCountryId = "";
    tooltip.classList.remove("is-visible");
    tooltip.setAttribute("aria-hidden", "true");
  });
  canvas.addEventListener("keydown", (event) => {
    const zoomStep = 0.3;
    if (event.key === "ArrowLeft") targetRotation -= 0.14;
    else if (event.key === "ArrowRight") targetRotation += 0.14;
    else if (event.key === "ArrowUp") globe.rotation.x = THREE.MathUtils.clamp(globe.rotation.x - 0.12, -0.75, 0.75);
    else if (event.key === "ArrowDown") globe.rotation.x = THREE.MathUtils.clamp(globe.rotation.x + 0.12, -0.75, 0.75);
    else if (event.key === "+" || event.key === "=") camera.position.z = Math.max(3.4, camera.position.z - zoomStep);
    else if (event.key === "-") camera.position.z = Math.min(6, camera.position.z + zoomStep);
    else return;
    event.preventDefault();
  });
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    camera.position.z = THREE.MathUtils.clamp(camera.position.z + event.deltaY * 0.002, 3.4, 6);
  }, { passive: false });

  function resize() {
    const width = Math.max(1, wrap.clientWidth);
    const height = Math.max(1, wrap.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(wrap);
  resize();
  wrap.classList.add("is-ready");

  const clock = new THREE.Clock();
  let frameId = 0;
  function animate() {
    const elapsed = clock.getElapsedTime();
    const now = performance.now();
    if (!dragging && !zoomTravel && !reducedMotion) targetRotation += 0.00045;
    if (!dragging) {
      const difference = targetRotation - globe.rotation.y;
      globe.rotation.y += Math.abs(difference) > Math.PI
        ? Math.sign(-difference) * 0.008
        : difference * 0.035;
    }
    if (zoomTravel) {
      const progress = THREE.MathUtils.clamp((now - zoomTravel.startedAt) / zoomTravel.duration, 0, 1);
      const easing = (amount) => amount * amount * (3 - 2 * amount);
      const zoom = progress < 0.52
        ? easing(progress / 0.52)
        : 1 - easing((progress - 0.52) / 0.48);
      camera.position.z = zoomTravel.startDistance + (zoomTravel.nearDistance - zoomTravel.startDistance) * zoom;
      if (progress === 1) {
        camera.position.z = zoomTravel.startDistance;
        zoomTravel = null;
      }
    }
    globe.rotation.x *= dragging ? 1 : 0.995;
    if (!reducedMotion) orbitingHearts.rotation.y += 0.002;
    for (const country of countries) {
      const entry = markerById.get(country.id);
      const selected = country.id === selectedCountryId;
      const hover = country.id === hoveredCountryId;
      const pulse = selected && !reducedMotion ? 1 + Math.sin(elapsed * 3.5) * 0.16 : 1;
      entry.marker.scale.setScalar(selected ? 1.35 : hover ? 1.2 : 1);
      entry.halo.scale.setScalar(pulse);
      entry.halo.material.opacity = selected ? 0.95 : hover ? 0.8 : 0.38;
    }
    if (document.visibilityState === "visible") renderer.render(scene, camera);
    frameId = requestAnimationFrame(animate);
  }
  animate();
  window.addEventListener("pagehide", () => {
    cancelAnimationFrame(frameId);
    resizeObserver.disconnect();
    scene.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => {
          if (material.map) material.map.dispose();
          material.dispose();
        });
      }
    });
    renderer.dispose();
  }, { once: true });
}

loadCountries().catch((error) => {
  console.error("Could not load World Cuisine content:", error);
  document.querySelector("#feature-description").textContent = "Không tải được dữ liệu điểm đến. Hãy mở trang qua máy chủ web cục bộ để trải nghiệm đầy đủ.";
  document.querySelector("#country-pills").innerHTML = '<p role="alert">Dữ liệu chưa tải được. Hãy kiểm tra kết nối máy chủ rồi thử tải lại trang.</p>';
  document.querySelector("#loading-screen").classList.add("is-hidden");
});
