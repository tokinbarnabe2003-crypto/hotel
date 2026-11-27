const rooms = {
    simple: { name: "Chambre simple", price: 15000, capacity: 1 },
    double: { name: "Chambre double", price: 25000, capacity: 2 },
    suite: { name: "Suite", price: 45000, capacity: 4 }
};

const form = document.getElementById("booking-form");
const roomInput = document.getElementById("room");
const peopleInput = document.getElementById("people");
const arrivalInput = document.getElementById("arrival");
const departureInput = document.getElementById("departure");
const summaryContainer = document.getElementById("reservation-summary");
const resultSection = document.getElementById("result-section");
const formMessage = document.getElementById("form-message");

const RESERVATION_KEY = "ima_last_reservation";
const THEME_KEY = "ima_theme";

function showError(fieldName, message) {
    const field = document.getElementById(fieldName);
    const error = document.getElementById(`${fieldName}-error`);
    if (error) error.textContent = message;
    if (field) field.classList.toggle("invalid", Boolean(message));
}

function clearErrors() {
    ["name", "email", "room", "people", "arrival", "departure"].forEach((field) => {
        showError(field, "");
    });
    formMessage.textContent = "";
    formMessage.className = "form-message";
}

function parseLocalDate(value) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
}

function formatDate(value) {
    return parseLocalDate(value).toLocaleDateString("fr-FR");
}

function formatMoney(value) {
    return `${Math.round(value).toLocaleString("fr-FR")} FCFA`;
}

function calculateNights(arrival, departure) {
    const oneDay = 24 * 60 * 60 * 1000;
    return Math.round((parseLocalDate(departure) - parseLocalDate(arrival)) / oneDay);
}

function calculateTotal(reservation) {
    const room = rooms[reservation.room];
    const nights = calculateNights(reservation.arrival, reservation.departure);
    const subtotal = room.price * nights;
    const discount = nights >= 5 ? subtotal * 0.10 : 0;
    const tax = 500 * reservation.people * nights;
    const total = subtotal - discount + tax;

    return { nights, subtotal, discount, tax, total, room };
}

function validateForm() {
    clearErrors();
    let valid = true;

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const room = roomInput.value;
    const people = Number(peopleInput.value);
    const arrival = arrivalInput.value;
    const departure = departureInput.value;

    if (!name) {
        showError("name", "Le nom est obligatoire.");
        valid = false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!email) {
        showError("email", "L’adresse e-mail est obligatoire.");
        valid = false;
    } else if (!emailRegex.test(email)) {
        showError("email", "Veuillez saisir une adresse e-mail valide.");
        valid = false;
    }

    if (!room || !rooms[room]) {
        showError("room", "Veuillez choisir un type de chambre.");
        valid = false;
    }

    if (!Number.isInteger(people) || people < 1) {
        showError("people", "Le nombre de personnes doit être au moins égal à 1.");
        valid = false;
    } else if (room && rooms[room] && people > rooms[room].capacity) {
        showError("people", `Cette chambre accepte au maximum ${rooms[room].capacity} personne(s).`);
        valid = false;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (!arrival) {
        showError("arrival", "La date d’arrivée est obligatoire.");
        valid = false;
    } else if (parseLocalDate(arrival) < today) {
        showError("arrival", "La date d’arrivée ne peut pas être antérieure à aujourd’hui.");
        valid = false;
    }

    if (!departure) {
        showError("departure", "La date de départ est obligatoire.");
        valid = false;
    } else if (arrival && parseLocalDate(departure) <= parseLocalDate(arrival)) {
        showError("departure", "La date de départ doit être postérieure à l’arrivée.");
        valid = false;
    }

    return valid;
}

function displayReservation(reservation) {
    const details = calculateTotal(reservation);
    summaryContainer.innerHTML = "";

    const info = document.createElement("div");
    info.className = "summary-grid";

    const items = [
        ["Nom", reservation.name],
        ["E-mail", reservation.email],
        ["Chambre", details.room.name],
        ["Nombre de personnes", reservation.people],
        ["Date d’arrivée", formatDate(reservation.arrival)],
        ["Date de départ", formatDate(reservation.departure)],
        ["Nombre de nuits", details.nights]
    ];

    items.forEach(([label, value]) => {
        const item = document.createElement("div");
        item.className = "summary-item";
        const caption = document.createElement("span");
        caption.textContent = label;
        const content = document.createElement("strong");
        content.textContent = value;
        item.append(caption, content);
        info.appendChild(item);
    });

    const breakdown = document.createElement("div");
    breakdown.className = "price-breakdown";

    const lines = [
        ["Prix de la chambre", `${formatMoney(details.room.price)} × ${details.nights} nuit(s)`, details.subtotal],
        ["Remise (10 % à partir de 5 nuits)", details.nights >= 5 ? "Appliquée" : "Non applicable", -details.discount],
        ["Taxe de séjour", `500 FCFA × ${reservation.people} personne(s) × ${details.nights} nuit(s)`, details.tax]
    ];

    lines.forEach(([label, description, amount]) => {
        const line = document.createElement("div");
        line.className = "price-line";
        const left = document.createElement("span");
        left.textContent = `${label} — ${description}`;
        const right = document.createElement("strong");
        right.textContent = amount < 0 ? `− ${formatMoney(Math.abs(amount))}` : formatMoney(amount);
        line.append(left, right);
        breakdown.appendChild(line);
    });

    const totalLine = document.createElement("div");
    totalLine.className = "price-line price-total";
    const totalLabel = document.createElement("span");
    totalLabel.textContent = "TOTAL À PAYER";
    const totalValue = document.createElement("strong");
    totalValue.textContent = formatMoney(details.total);
    totalLine.append(totalLabel, totalValue);
    breakdown.appendChild(totalLine);

    summaryContainer.append(info, breakdown);
    resultSection.hidden = false;
}

form.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!validateForm()) {
        formMessage.textContent = "Veuillez corriger les erreurs avant de valider.";
        formMessage.classList.add("failure");
        return;
    }

    const reservation = {
        name: document.getElementById("name").value.trim(),
        email: document.getElementById("email").value.trim(),
        room: roomInput.value,
        people: Number(peopleInput.value),
        arrival: arrivalInput.value,
        departure: departureInput.value
    };

    localStorage.setItem(RESERVATION_KEY, JSON.stringify(reservation));
    displayReservation(reservation);
    formMessage.textContent = "Réservation validée et enregistrée avec succès.";
    formMessage.classList.add("success");
    resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
});

document.querySelectorAll(".choose-room").forEach((button) => {
    button.addEventListener("click", () => {
        roomInput.value = button.dataset.room;
        document.getElementById("reservation").scrollIntoView({ behavior: "smooth" });
        roomInput.focus();
    });
});

roomInput.addEventListener("change", () => {
    if (rooms[roomInput.value]) {
        peopleInput.max = rooms[roomInput.value].capacity;
        if (Number(peopleInput.value) > rooms[roomInput.value].capacity) {
            peopleInput.value = rooms[roomInput.value].capacity;
        }
    } else {
        peopleInput.removeAttribute("max");
    }
});

const themeButton = document.getElementById("theme-toggle");

function applyTheme(theme) {
    const dark = theme === "dark";
    document.body.classList.toggle("dark-mode", dark);
    themeButton.textContent = dark ? "☀️ Mode clair" : "🌙 Mode sombre";
}

applyTheme(localStorage.getItem(THEME_KEY) || "light");

themeButton.addEventListener("click", () => {
    const nextTheme = document.body.classList.contains("dark-mode") ? "light" : "dark";
    localStorage.setItem(THEME_KEY, nextTheme);
    applyTheme(nextTheme);
});

const savedReservation = localStorage.getItem(RESERVATION_KEY);
if (savedReservation) {
    try {
        const reservation = JSON.parse(savedReservation);
        if (reservation && rooms[reservation.room]) {
            displayReservation(reservation);
        }
    } catch (error) {
        localStorage.removeItem(RESERVATION_KEY);
    }
}

document.getElementById("clear-reservation").addEventListener("click", () => {
    localStorage.removeItem(RESERVATION_KEY);
    resultSection.hidden = true;
    summaryContainer.innerHTML = "";
    form.reset();
    clearErrors();
});
