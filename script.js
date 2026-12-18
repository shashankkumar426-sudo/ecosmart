let chart = null;
let historyChart = null;
let chartType = "bar";

let aiMode = localStorage.getItem("aiMode") === "true";
let appInitialized = false;

// 🔔 Warning repeat control
let lastWarningLevel = "";

function initApp() {
    if (appInitialized) return;
    appInitialized = true;

    try {
        if (localStorage.getItem("darkMode") === "true") {
            document.body.classList.add("dark");
        }

        const btn = document.getElementById("aiBtn");
        if (btn) {
            btn.innerText = aiMode ? "🤖 AI Mode ON" : "🤖 AI Mode OFF";
        }

        setTimeout(() => {
            loadHistoryChart();
        }, 100);

    } catch (e) {
        console.log("Init error:", e);
    }
}

function toggleAI() {
    aiMode = !aiMode;
    localStorage.setItem("aiMode", aiMode);

    const btn = document.getElementById("aiBtn");
    if (btn) {
        btn.innerText = aiMode ? "🤖 AI Mode ON" : "🤖 AI Mode OFF";
    }
}

function getEnergyScore(totalEnergy) {
    if (totalEnergy <= 6) return "A plus Excellent";
    if (totalEnergy <= 10) return "B Average";
    if (totalEnergy <= 15) return "C High";
    return "D Very High";
}

// 🔔 SMART WARNING SYSTEM
function showEnergyWarning(totalEnergy, maxDeviceName) {
    let warningLevel = "";

    if (totalEnergy > 15) {
        warningLevel = "very-high";
    } else if (totalEnergy > 10) {
        warningLevel = "high";
    } else {
        warningLevel = "";
    }

    if (!warningLevel) {
        lastWarningLevel = "";
        return;
    }

    if (lastWarningLevel === warningLevel) return;
    lastWarningLevel = warningLevel;

    if (warningLevel === "very-high") {
        alert(`🚨 Very High Energy Usage!\n${maxDeviceName} is consuming the most energy. Please reduce usage.`);
    }

    if (warningLevel === "high") {
        alert(`⚠️ High Energy Consumption!\nTry reducing ${maxDeviceName} usage to save electricity.`);
    }
}

function calculateEnergy() {
    let fan = Number(document.getElementById("fan")?.value) || 0;
    let ac = Number(document.getElementById("ac")?.value) || 0;
    let fridge = Number(document.getElementById("fridge")?.value) || 0;
    let tv = Number(document.getElementById("tv")?.value) || 0;

    if (fan < 0 || ac < 0 || fridge < 0 || tv < 0) {
        alert("❌ Values cannot be negative!");
        return;
    }

    if (fan === 0 && ac === 0 && fridge === 0 && tv === 0) {
        alert("⚠️ Please enter usage!");
        return;
    }

    const fanPower = 75;
    const acPower = 1500;
    const fridgePower = 200;
    const tvPower = 100;

    const fanEnergy = fan * fanPower;
    const acEnergy = ac * acPower;
    const fridgeEnergy = fridge * fridgePower;
    const tvEnergy = tv * tvPower;

    const totalEnergy = (fanEnergy + acEnergy + fridgeEnergy + tvEnergy) / 1000;
    const rate = totalEnergy > 10 ? 10 : 8;
    const bill = totalEnergy * rate;
    const co2 = totalEnergy * 0.82;
    const score = getEnergyScore(totalEnergy);

    const devices = [
        { name: "Fan", value: fanEnergy },
        { name: "AC", value: acEnergy },
        { name: "Fridge", value: fridgeEnergy },
        { name: "TV", value: tvEnergy }
    ];

    const maxDevice = devices.reduce((max, d) => d.value > max.value ? d : max);

    showEnergyWarning(totalEnergy, maxDevice.name);

    let history = [];
    try {
        history = JSON.parse(localStorage.getItem("energyHistory")) || [];
    } catch {
        history = [];
    }

    history.push({
        energy: totalEnergy,
        bill: bill,
        score: score,
        time: new Date().toLocaleTimeString(),
        date: new Date().toLocaleDateString()
    });

    if (history.length > 7) history.shift();
    localStorage.setItem("energyHistory", JSON.stringify(history));

    let suggestion = `💡 Try reducing ${maxDevice.name} usage`;

    if (aiMode) {
        suggestion += "<br><br>🤖 AI Insights:";

        if (totalEnergy > 15) {
            suggestion += "<br>🚨 Very high consumption detected!";
        } else if (totalEnergy > 10) {
            suggestion += "<br>⚠️ High usage. Reduce heavy appliances.";
        } else if (totalEnergy > 6) {
            suggestion += "<br>🟡 Moderate usage. Good, but can improve.";
        } else {
            suggestion += "<br>✅ Excellent energy saving!";
        }

        if (ac > 5) {
            const saving = (2 * 1.5 * rate).toFixed(0);
            suggestion += `<br>💰 Reduce AC by 2 hrs → Save approx ₹${saving}`;
        }

        if (fan > 10) suggestion += "<br>🌀 Fan usage is high. Use timer if possible.";
        if (fridge > 24) suggestion += "<br>❄️ Fridge hours look unusual. Check efficiency.";
        if (tv > 5) suggestion += "<br>📺 Reduce TV time to save energy.";

        suggestion += "<br>🎯 Target: Keep daily usage below 8 kWh.";
    }

    document.getElementById("totalEnergy").innerHTML =
        `⚡ <b>Total Energy:</b> ${totalEnergy.toFixed(2)} kWh
         <br>🌍 <b>CO₂:</b> ${co2.toFixed(2)} kg`;

    document.getElementById("bill").innerHTML =
        `💰 <b>Bill:</b> ₹${bill.toFixed(2)}
         <br>📅 <b>Monthly Estimate:</b> ₹${(bill * 30).toFixed(2)}
         <br>🔝 <b>Highest:</b> ${maxDevice.name}
         <br>🏆 <b>Energy Score:</b> ${score}`;

    document.getElementById("suggestion").innerHTML = suggestion;

    requestAnimationFrame(() => {
        createChart(fanEnergy, acEnergy, fridgeEnergy, tvEnergy);
        loadHistoryChart();
    });
}

function createChart(fanEnergy, acEnergy, fridgeEnergy, tvEnergy) {
    const canvas = document.getElementById("energyChart");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    if (chart) chart.destroy();

    const isDark = document.body.classList.contains("dark");
    const textColor = isDark ? "#ffffff" : "#111827";

    chart = new Chart(ctx, {
        type: chartType,
        data: {
            labels: ["Fan", "AC", "Fridge", "TV"],
            datasets: [{
                label: "Energy Usage (Wh)",
                data: [fanEnergy, acEnergy, fridgeEnergy, tvEnergy],
                backgroundColor: ["#4CAF50", "#2196F3", "#FF9800", "#9C27B0"]
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    labels: { color: textColor }
                }
            },
            scales: chartType === "pie" ? {} : {
                x: { ticks: { color: textColor } },
                y: { ticks: { color: textColor } }
            }
        }
    });
}

function loadHistoryChart() {
    const canvas = document.getElementById("historyChart");
    if (!canvas) return;

    let data = [];
    try {
        data = JSON.parse(localStorage.getItem("energyHistory")) || [];
    } catch {
        data = [];
    }

    if (data.length === 0) return;

    const ctx = canvas.getContext("2d");

    if (historyChart) historyChart.destroy();

    const isDark = document.body.classList.contains("dark");
    const textColor = isDark ? "#ffffff" : "#111827";

    historyChart = new Chart(ctx, {
        type: "line",
        data: {
            labels: data.map(d => `${d.date} ${d.time}`),
            datasets: [{
                label: "Energy Trend (kWh)",
                data: data.map(d => d.energy),
                borderWidth: 2,
                tension: 0.35
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    labels: { color: textColor }
                }
            },
            scales: {
                x: { ticks: { color: textColor } },
                y: { ticks: { color: textColor } }
            }
        }
    });
}

// 🔊 VOICE ASSISTANT
function speakReport() {
    const energy = document.getElementById("totalEnergy")?.innerText || "";
    const bill = document.getElementById("bill")?.innerText || "";
    const suggestion = document.getElementById("suggestion")?.innerText || "";

    if (!energy || energy.includes("--")) {
        alert("⚠️ Please calculate energy first!");
        return;
    }

    const cleanText = `
        Eco Energy Dashboard Report.
        ${energy}.
        ${bill}.
        Smart suggestion: ${suggestion}.
        Thank you for saving energy and protecting the environment.
    `;

    const speech = new SpeechSynthesisUtterance(cleanText);
    speech.lang = "en-IN";
    speech.rate = 0.9;
    speech.pitch = 1;
    speech.volume = 1;

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(speech);
}

// 🔇 STOP VOICE
function stopVoice() {
    window.speechSynthesis.cancel();
}

async function downloadReport() {
    if (!window.jspdf) {
        alert("❌ jsPDF library missing. index.html me jsPDF script add karo.");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    const user = firebase.auth().currentUser;

    if (!user) {
        alert("❌ User not logged in");
        return;
    }

    let name = "--";
    let email = user.email || "--";
    let dob = "--";
    let place = "--";

    try {
        const snap = await firebase.firestore()
            .collection("users")
            .doc(user.uid)
            .get();

        if (snap.exists) {
            const data = snap.data();
            name = data.name || "--";
            email = data.email || email;
            dob = data.dob || "--";
            place = data.place || "--";
        } else {
            const query = await firebase.firestore()
                .collection("users")
                .where("email", "==", user.email)
                .limit(1)
                .get();

            if (!query.empty) {
                const data = query.docs[0].data();
                name = data.name || "--";
                email = data.email || email;
                dob = data.dob || "--";
                place = data.place || "--";
            }
        }

    } catch (err) {
        console.log("Profile fetch error:", err);
    }

    const energy = document.getElementById("totalEnergy")?.innerText || "--";
    const bill = document.getElementById("bill")?.innerText || "--";
    const suggestion = document.getElementById("suggestion")?.innerText || "--";
    const date = new Date().toLocaleString();

    doc.setFontSize(20);
    doc.text("Eco Energy Report", 20, 20);

    doc.setFontSize(11);
    doc.text("Generated On: " + date, 20, 32);

    doc.setFontSize(14);
    doc.text("User Details", 20, 50);

    doc.setFontSize(11);
    doc.text("Name: " + name, 20, 62);
    doc.text("Email: " + email, 20, 72);
    doc.text("DOB: " + dob, 20, 82);
    doc.text("Place: " + place, 20, 92);

    doc.setFontSize(14);
    doc.text("Energy Summary", 20, 112);

    doc.setFontSize(11);
    doc.text(energy, 20, 124);
    doc.text(bill, 20, 144);

    doc.setFontSize(14);
    doc.text("Smart Suggestions", 20, 168);

    doc.setFontSize(11);
    const cleanSuggestion = suggestion
        .replace(/<br>/g, "\n")
        .replace(/<[^>]*>/g, "");

    const splitSuggestion = doc.splitTextToSize(cleanSuggestion, 170);
    doc.text(splitSuggestion, 20, 180);

    const canvas = document.getElementById("energyChart");

    if (canvas && chart) {
        const imgData = canvas.toDataURL("image/png");

        doc.addPage();
        doc.setFontSize(16);
        doc.text("Energy Usage Chart", 20, 20);
        doc.addImage(imgData, "PNG", 15, 35, 180, 100);
    }

    doc.save("Eco_Energy_Report.pdf");
}

function toggleDarkMode() {
    document.body.classList.toggle("dark");
    localStorage.setItem("darkMode", document.body.classList.contains("dark"));

    if (chart) {
        createChart(
            chart.data.datasets[0].data[0],
            chart.data.datasets[0].data[1],
            chart.data.datasets[0].data[2],
            chart.data.datasets[0].data[3]
        );
    }

    loadHistoryChart();
}

function resetData() {
    ["fan", "ac", "fridge", "tv"].forEach(id => {
        let el = document.getElementById(id);
        if (el) el.value = "";
    });

    document.getElementById("totalEnergy").innerHTML = "--";
    document.getElementById("bill").innerHTML = "--";
    document.getElementById("suggestion").innerHTML = "--";

    lastWarningLevel = "";

    if (chart) chart.destroy();
    if (historyChart) historyChart.destroy();

    chart = null;
    historyChart = null;
}

function toggleChartType() {
    chartType = chartType === "bar" ? "pie" : "bar";

    if (document.getElementById("totalEnergy").innerText !== "--") {
        calculateEnergy();
    }
}