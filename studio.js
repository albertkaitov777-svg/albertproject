"use strict";

const $ = (selector, root = document) => root.querySelector(selector);
const header = $(".header");
const menu = $(".menu");
const mobile = matchMedia("(max-width: 740px)");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const telegram = new URL($("#telegram").href);

function conversation(message) {
  const url = new URL(telegram);
  if (message) url.searchParams.set("text", message);
  return url.href;
}

document.querySelectorAll("[data-telegram]").forEach(link => {
  link.href = conversation(link.dataset.telegram);
  link.target = "_blank";
  link.rel = "noopener noreferrer";
});

const copy = $(".copy");
const username = "@" + telegram.pathname.slice(1);
const copyLabel = $("span", copy);
copyLabel.textContent = username;
copy.hidden = false;
copy.setAttribute("aria-label", "Скопировать " + username);
let feedbackTimer;
copy.addEventListener("click", async () => {
  clearTimeout(feedbackTimer);
  const status = $("#copy-status");
  try {
    await navigator.clipboard.writeText(username);
    $("use", copy).setAttribute("href", "#check");
    copyLabel.textContent = "Скопировано";
    status.textContent = "Имя пользователя скопировано";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(copyLabel);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = "Скопируйте выделенное имя";
    status.classList.remove("sr");
  }
  feedbackTimer = setTimeout(() => {
    copyLabel.textContent = username;
    status.textContent = "";
    status.classList.add("sr");
    $("use", copy).setAttribute("href", "#copy");
  }, 2200);
});

function setMenu(open) {
  header.classList.toggle("expanded", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
}

menu.addEventListener("click", () => setMenu(!header.classList.contains("expanded")));
document.addEventListener("click", event => {
  if (!menu.contains(event.target) && header.classList.contains("expanded")) setMenu(false);
});
document.addEventListener("focusin", event => {
  if (header.classList.contains("expanded") && !header.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && header.classList.contains("expanded")) {
    setMenu(false);
    menu.focus();
  }
});
mobile.addEventListener("change", () => setMenu(false));
function updateHeader() {
  header.classList.toggle("scrolled", window.scrollY > 1);
}
window.addEventListener("scroll", updateHeader, { passive: true });
updateHeader();

// Reorder the original cards to loop the gallery without duplicating interactive elements.
const gallery = $("#gallery");
const cards = () => Array.from(gallery.children);
let moving = false;
function updateGallery(announce) {
  const visible = mobile.matches ? 1 : 2;
  cards().forEach((card, i) => { card.inert = i >= visible; });
  if (announce) {
    $("#gallery-status").textContent = cards().slice(0, visible)
      .map(card => $(".caption strong", card).textContent).join(", ");
  }
}
updateGallery(false);
mobile.addEventListener("change", () => updateGallery(false));

async function moveGallery(direction, focusCard = false) {
  if (moving) return;
  moving = true;
  const offset = gallery.children[1].offsetLeft - gallery.children[0].offsetLeft;
  if (direction < 0) gallery.prepend(gallery.lastElementChild);
  if (!reducedMotion.matches && Element.prototype.animate) {
    const slide = [{ transform: "translateX(0)" }, { transform: "translateX(-" + offset + "px)" }];
    if (direction < 0) slide.reverse();
    const animations = cards().map(card => card.animate(slide, {
      duration: 460, easing: "cubic-bezier(.22,.7,.25,1)"
    }));
    await Promise.allSettled(animations.map(animation => animation.finished));
  }
  if (direction > 0) gallery.append(gallery.firstElementChild);
  updateGallery(true);
  if (focusCard) gallery.firstElementChild.focus({ preventScroll: true });
  moving = false;
}
$(".prev").addEventListener("click", () => moveGallery(-1));
$(".next").addEventListener("click", () => moveGallery(1));
$("#work").addEventListener("keydown", event => {
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault();
    moveGallery(event.key === "ArrowRight" ? 1 : -1, gallery.contains(event.target));
  }
});
let start;
gallery.addEventListener("touchstart", event => {
  start = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
gallery.addEventListener("touchcancel", () => { start = null; });
gallery.addEventListener("touchend", event => {
  if (!start) return;
  const dx = event.changedTouches[0].clientX - start.clientX;
  const dy = event.changedTouches[0].clientY - start.clientY;
  start = null;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    event.preventDefault();
    moveGallery(dx < 0 ? 1 : -1);
  }
}, { passive: false });

// All examples stay on this device. No order or booking is submitted.
const dialog = $("#demo");
const demoBody = $(".demo-body", dialog);
const rubles = value => value.toLocaleString("ru-RU") + " ₽";

function counter(name, initial, min, max, onChange) {
  let count = initial;
  const element = $("#counter").content.firstElementChild.cloneNode(true);
  const [decrease, increase] = element.querySelectorAll("button");
  decrease.setAttribute("aria-label", "Уменьшить — " + name);
  increase.setAttribute("aria-label", "Увеличить — " + name);
  function setCount(next) {
    count = next;
    $("span", element).textContent = count;
    decrease.disabled = count <= min;
    increase.disabled = count >= max;
    onChange(count);
  }
  decrease.onclick = () => setCount(count - 1);
  increase.onclick = () => setCount(count + 1);
  setCount(count);
  return element;
}

function tours(panel) {
  const routes = [
    { name: "Куртатинское ущелье", stops: "Кадаргаванский каньон · Дзивгис · Фиагдон", hours: 6, price: 2500 },
    { name: "Дигория", stops: "Каньон Ахсинта · Задалеск · Галиат", hours: 10, price: 3900 },
    { name: "Кармадон и Даргавс", stops: "Кармадонское ущелье · Даргавс · Перевал", hours: 7, price: 3200 }
  ];
  let selected = routes[0];
  let people = 2;
  const update = () => {
    $(".stops", panel).textContent = selected.stops;
    $(".price", panel).textContent = selected.hours + " ч · " + rubles(selected.price) + " за человека";
    $("output", panel).textContent = rubles(people * selected.price);
  };
  const chooser = $("select", panel);
  routes.forEach(route => chooser.add(new Option(route.name)));
  chooser.onchange = () => {
    selected = routes[chooser.selectedIndex];
    update();
  };
  $(".guests", panel).append(counter("число гостей", people, 1, 6, count => {
    people = count;
    update();
  }));
}

function coffee(panel) {
  const menuItems = [
    ["Эспрессо", "40 мл", 150],
    ["Американо", "250 мл", 190],
    ["Капучино", "300 мл", 240],
    ["Флэт уайт", "200 мл", 270]
  ];
  const prices = [];
  menuItems.forEach(([name, volume, price], i) => {
    const row = $("#drink").content.firstElementChild.cloneNode(true);
    $("strong", row).textContent = name;
    $("small", row).textContent = volume + " · " + rubles(price);
    row.append(counter(name, 0, 0, 9, count => {
      prices[i] = count * price;
      $("output", panel).textContent = rubles(prices.reduce((a, b) => a + b, 0));
    }));
    $(".drinks", panel).append(row);
  });
}

function detailing(panel) {
  const chat = $(".chat", panel);
  const options = $(".choices", panel);
  const restart = $(".restart", panel);

  function bubble(message, isUser = false) {
    const p = document.createElement("p");
    p.className = isUser ? "reply" : "question";
    p.textContent = message;
    chat.append(p);
  }
  function ask(message, choices, next) {
    bubble(message);
    options.replaceChildren();
    choices.forEach(choice => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = choice;
      button.onclick = () => {
        restart.hidden = false;
        bubble(choice, true);
        next(choice);
        (options.firstElementChild || restart).focus({ preventScroll: true });
        chat.scrollTop = chat.scrollHeight;
        demoBody.scrollTop = demoBody.scrollHeight;
      };
      options.append(button);
    });
  }
  function begin() {
    restart.hidden = true;
    chat.replaceChildren();
    ask("Привет! Выберите услугу.", ["Комплексная мойка", "Химчистка салона", "Полировка кузова"], service => {
      ask("Когда вам удобно?", ["Пт, 14:00", "Сб, 10:00", "Сб, 16:00"], time => {
        options.replaceChildren();
        bubble("Заявка готова. " + service + " · " + time + ". Это демо, время не забронировано.");
      });
    });
  }
  restart.onclick = () => {
    begin();
    demoBody.scrollTop = 0;
    options.firstElementChild.focus({ preventScroll: true });
  };
  begin();
}

const demos = { tours, coffee, detailing };
function showDemo(event) {
  const card = event.currentTarget;
  if (moving) return;
  const id = card.dataset.project;
  const name = $(".caption strong", card).textContent;
  $("#demo-heading").textContent = name;
  $("#demo-type").textContent = $(".caption span", card).textContent;
  $(".similar", dialog).href = conversation("Здравствуйте, Альберт! Мне понравился концепт «" + name + "». Хочу обсудить похожий проект.");
  const cover = $(".cover", card).cloneNode(true);
  $(".launch", cover).remove();
  cover.setAttribute("aria-hidden", "true");
  const panel = $("#" + id).content.firstElementChild.cloneNode(true);
  demoBody.replaceChildren(cover, panel);
  demos[id](panel);
  dialog.showModal();
  demoBody.scrollTop = 0;
}

cards().forEach(card => {
  card.addEventListener("click", showDemo);
  card.disabled = false;
});

$(".close", dialog).addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => demoBody.replaceChildren());
