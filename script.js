/* =======================================================
   أسامة & منار — Wedding Invitation Logic
   ======================================================= */

(function () {
    "use strict";

    /* ---------------------------------------------------
       ⚠️ حط هنا رابط الـ Google Apps Script بتاعك
       (شوف ملف SETUP.md عشان تعرف تجيبه)
    --------------------------------------------------- */
    const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxSIyrRgR9MB-ECVVidSUrGPmknMBZh2zb1VnUoc4lit823UlpHWtqguvAzDYZ7nxU3/exec";

    /* تاريخ ووقت الفرح — 24 سبتمبر 2026، 8 مساءً بتوقيت القاهرة (+03:00) */
    const WEDDING_DATE = new Date("2026-09-24T20:00:00+03:00");

    /* ================= Scroll Reveal ================= */

    function initReveal() {
        const revealEls = document.querySelectorAll(".reveal");

        if (!("IntersectionObserver" in window)) {
            revealEls.forEach((el) => el.classList.add("in-view"));
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("in-view");
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.15 }
        );

        revealEls.forEach((el) => observer.observe(el));
    }

    /* ================= Countdown ================= */

    function initCountdown() {
        const daysEl = document.getElementById("days");
        const hoursEl = document.getElementById("hours");
        const minutesEl = document.getElementById("minutes");
        const secondsEl = document.getElementById("seconds");

        if (!daysEl) return;

        function pad(n) {
            return String(n).padStart(2, "0");
        }

        function tick() {
            const now = new Date();
            const diff = WEDDING_DATE.getTime() - now.getTime();

            if (diff <= 0) {
                daysEl.textContent = "00";
                hoursEl.textContent = "00";
                minutesEl.textContent = "00";
                secondsEl.textContent = "00";
                clearInterval(timer);
                return;
            }

            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
            const minutes = Math.floor((diff / (1000 * 60)) % 60);
            const seconds = Math.floor((diff / 1000) % 60);

            daysEl.textContent = pad(days);
            hoursEl.textContent = pad(hours);
            minutesEl.textContent = pad(minutes);
            secondsEl.textContent = pad(seconds);
        }

        tick();
        const timer = setInterval(tick, 1000);
    }

    /* ================= Backend helpers ================= */

    function backendConfigured() {
        return (
            typeof APPS_SCRIPT_URL === "string" &&
            APPS_SCRIPT_URL.startsWith("http")
        );
    }

    /**
     * POST JSON to Apps Script without triggering a CORS preflight:
     * Apps Script web apps don't handle OPTIONS, so we send the body
     * as text/plain and parse it as JSON on the server side.
     */
    async function postToBackend(payload) {
        const res = await fetch(APPS_SCRIPT_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(payload),
        });

        if (!res.ok) {
            throw new Error("Network response was not ok");
        }

        return res.json();
    }

    async function getFromBackend(params) {
        const url = new URL(APPS_SCRIPT_URL);
        Object.keys(params || {}).forEach((key) =>
            url.searchParams.set(key, params[key])
        );

        const res = await fetch(url.toString(), { method: "GET" });

        if (!res.ok) {
            throw new Error("Network response was not ok");
        }

        return res.json();
    }

    /* ================= RSVP Form ================= */

    function initRsvpForm() {
        const form = document.getElementById("rsvpForm");
        if (!form) return;

        const guestsGroup = document.getElementById("guestsGroup");
        const guestsSelect = document.getElementById("guests");
        const submitBtn = document.getElementById("rsvpButton");
        const successMsg = document.getElementById("successMessage");
        const attendanceRadios = form.querySelectorAll(
            'input[name="attendance"]'
        );

        function syncGuestsVisibility() {
            const checked = form.querySelector(
                'input[name="attendance"]:checked'
            );
            const showGuests = checked && checked.value === "yes";
            guestsGroup.classList.toggle("visible", !!showGuests);
        }

        attendanceRadios.forEach((radio) =>
            radio.addEventListener("change", syncGuestsVisibility)
        );
        syncGuestsVisibility();

        form.addEventListener("submit", async (e) => {
            e.preventDefault();

            const name = document.getElementById("guestName").value.trim();
            const attendance = form.querySelector(
                'input[name="attendance"]:checked'
            );

            if (!name || !attendance) return;

            const payload = {
                type: "rsvp",
                name,
                attending: attendance.value === "yes" ? "حاضر" : "معتذر",
                guests: attendance.value === "yes" ? guestsSelect.value : "0",
                date: new Date().toISOString(),
            };

            submitBtn.disabled = true;
            submitBtn.textContent = "جارِ الإرسال...";

            try {
                if (backendConfigured()) {
                    await postToBackend(payload);
                }
                form.hidden = true;
                successMsg.classList.add("visible");
            } catch (err) {
                submitBtn.disabled = false;
                submitBtn.textContent = "تأكيد الرد";
                alert("حصل خطأ أثناء إرسال الرد، من فضلك حاول تاني.");
                console.error(err);
            }
        });
    }

    /* ================= Guestbook ================= */

    function renderMessages(messages, container) {
        container.innerHTML = "";

        if (!messages || messages.length === 0) {
            const empty = document.createElement("p");
            empty.className = "messages-empty";
            empty.textContent = "كن أول من يترك تهنئة للعروسين ❤️";
            container.appendChild(empty);
            return;
        }

        messages
            .slice()
            .reverse()
            .forEach((msg) => container.appendChild(buildMessageCard(msg)));
    }

    function buildMessageCard(msg) {
        const card = document.createElement("div");
        card.className = "message-card";

        const name = document.createElement("div");
        name.className = "message-name";
        name.textContent = msg.name || "ضيف";

        const text = document.createElement("div");
        text.className = "message-text";
        text.textContent = msg.message || "";

        card.appendChild(name);
        card.appendChild(text);

        if (msg.date) {
            const date = document.createElement("span");
            date.className = "message-date";
            const d = new Date(msg.date);
            date.textContent = isNaN(d.getTime())
                ? ""
                : d.toLocaleDateString("ar-EG", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                  });
            card.appendChild(date);
        }

        return card;
    }

    async function loadMessages() {
        const container = document.getElementById("messagesContainer");
        if (!container) return;

        if (!backendConfigured()) {
            container.innerHTML =
                '<p class="messages-empty">وصّل الموقع بجوجل شيت عشان التهاني تتحفظ وتظهر هنا.</p>';
            return;
        }

        try {
            const data = await getFromBackend({ action: "messages" });
            renderMessages(data.messages || data, container);
        } catch (err) {
            container.innerHTML =
                '<p class="messages-empty">مقدرناش نجيب التهاني دلوقتي، جرّب تحدّث الصفحة.</p>';
            console.error(err);
        }
    }

    function initGuestbookForm() {
        const form = document.getElementById("messageForm");
        if (!form) return;

        const submitBtn = document.getElementById("messageButton");
        const successMsg = document.getElementById("messageSuccess");
        const container = document.getElementById("messagesContainer");

        form.addEventListener("submit", async (e) => {
            e.preventDefault();

            const name = document.getElementById("messageName").value.trim();
            const message = document
                .getElementById("messageText")
                .value.trim();

            if (!name || !message) return;

            const payload = {
                type: "message",
                name,
                message,
                date: new Date().toISOString(),
            };

            submitBtn.disabled = true;
            submitBtn.textContent = "جارِ الإرسال...";

            try {
                if (backendConfigured()) {
                    await postToBackend(payload);
                }

                // تظهر التهنئة فورًا في الصفحة بدون ما ننتظر تحديث كامل،
                // وهي بالفعل محفوظة في الشيت فهتفضل موجودة عند فتح الصفحة تاني.
                const emptyMsg = container.querySelector(".messages-empty");
                if (emptyMsg) emptyMsg.remove();
                container.insertBefore(
                    buildMessageCard(payload),
                    container.firstChild
                );

                form.reset();
                successMsg.classList.add("visible");
                setTimeout(() => successMsg.classList.remove("visible"), 4000);
            } catch (err) {
                alert("حصل خطأ أثناء إرسال التهنئة، من فضلك حاول تاني.");
                console.error(err);
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = "إرسال التهنئة ❤️";
            }
        });
    }

    /* ================= Init ================= */

    document.addEventListener("DOMContentLoaded", () => {
        initReveal();
        initCountdown();
        initRsvpForm();
        initGuestbookForm();
        loadMessages();
    });
})();
