const API_URL = "https://YOUR-BACKEND-URL.onrender.com";

async function loadContent() {
    try {
        const [welcomeResponse, aboutResponse] = await Promise.all([
            fetch(`${API_URL}/api/welcome`),
            fetch(`${API_URL}/api/about`),
        ]);

        if (!welcomeResponse.ok || !aboutResponse.ok) {
            throw new Error("Unable to load content");
        }

        const welcome = await welcomeResponse.json();
        const about = await aboutResponse.json();
        document.querySelector("#welcome-message").textContent = welcome.message;
        document.querySelector("#about-title").textContent = about.title;
        document.querySelector("#about-message").textContent = about.message;
    } catch (error) {
        document.querySelector("#welcome-message").textContent = "Welcome to our website";
        document.querySelector("#about-message").textContent = "Our information is temporarily unavailable.";
    }
}

document.querySelector("#contact-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const status = document.querySelector("#form-status");
    const data = Object.fromEntries(new FormData(form));

    status.textContent = "Sending...";

    try {
        const response = await fetch(`${API_URL}/api/contact`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
        });
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to send message");
        }

        status.textContent = result.message;
        form.reset();
    } catch (error) {
        status.textContent = error.message;
    }
});

loadContent();