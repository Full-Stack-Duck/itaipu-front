/* =============================
      SELEÇÃO (index.html)
============================= */

let selectedVehicle = null;

document.addEventListener('DOMContentLoaded', () => {
    const vehicleButtons = document.querySelectorAll('.vehicle-btn');

    vehicleButtons.forEach(button => {
        button.addEventListener('click', () => {
            vehicleButtons.forEach(btn => {
                btn.classList.remove('bg-[#fff2b2]');
                btn.classList.add('bg-[#f5d21f]');
            });

            button.classList.remove('bg-[#f5d21f]');
            button.classList.add('bg-[#fff2b2]');

            selectedVehicle = button.dataset.type;
        });
    });

    const startBtn = document.getElementById('startBtn');
    if (startBtn) {
        startBtn.addEventListener('click', () => {
            const building = document.getElementById('predio').value;

            if (!selectedVehicle) return alert("Selecione um veículo!");
            if (!building) return alert("Selecione um prédio!");

            sessionStorage.setItem("vehicleType", selectedVehicle);
            sessionStorage.setItem("destination", building);

            window.location.href = "dashboard.html";
        });
    }
    const startBtn2 = document.getElementById('startBtn2');
    if (startBtn2) {
        startBtn.addEventListener('click', () => {
            const building = document.getElementById('predio').value;

            if (!selectedVehicle) return alert("Selecione um veículo!");
            if (!building) return alert("Selecione um prédio!");

            sessionStorage.setItem("vehicleType", selectedVehicle);
            sessionStorage.setItem("destination", building);

            window.location.href = "dashboard.html";
        });
    }
});


/* =============================
      DASHBOARD (dashboard.html)
============================= */

async function loadDashboard() {
    const vehicle = sessionStorage.getItem("vehicleType");
    const destination = sessionStorage.getItem("destination");

    if (!vehicle || !destination) {
        alert("Informações insuficientes. Volte à tela inicial.");
        window.location.href = "index.html";
        return;
    }

    await updateSuggestedSpot();
    await refreshSpots();

    // Inicializa SSE para atualizar automaticamente
    startSSE();
}

/* ------- Atualiza vaga sugerida ------- */
async function updateSuggestedSpot() {
    const vehicle = sessionStorage.getItem("vehicleType");
    const destination = sessionStorage.getItem("destination");

    try {
        const res = await fetch("http://localhost:8080/api/suggest", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ vehicleType: vehicle, destination: destination })
        });

        const vagaEl = document.getElementById("vagaSug");

        if (res.status === 204) {
            vagaEl.innerText = "Nenhuma vaga disponível";
            vagaEl.dataset.spotId = "";
        } else {
            const data = await res.json();
            vagaEl.innerText = data.code;
            vagaEl.dataset.spotId = data.spotId;
        }
    } catch (e) {
        console.error("Erro ao atualizar sugestão:", e);
    }
}

/* ------- Atualiza contagem de vagas ------- */
async function refreshSpots() {
    try {
        const res = await fetch("http://localhost:8080/api/spots/available");
        const spots = await res.json();

        const counts = {
            1: { CAR: 0, MOTORCYCLE: 0, ELECTRIC: 0, ACCESSIBLE: 0 },
            2: { CAR: 0, MOTORCYCLE: 0, ELECTRIC: 0, ACCESSIBLE: 0 }
        };

        spots.forEach(s => {
            counts[s.parkingLot][s.spotType]++;
        });

        // Estacionamento 1
        document.getElementById("e1_car").innerText = counts[1].CAR;
        document.getElementById("e1_moto").innerText = counts[1].MOTORCYCLE;
        document.getElementById("e1_ele").innerText = counts[1].ELECTRIC;
        document.getElementById("e1_esp").innerText = counts[1].ACCESSIBLE;

        // Estacionamento 2
        document.getElementById("e2_car").innerText = counts[2].CAR;
        document.getElementById("e2_moto").innerText = counts[2].MOTORCYCLE;
        document.getElementById("e2_ele").innerText = counts[2].ELECTRIC;
        document.getElementById("e2_esp").innerText = counts[2].ACCESSIBLE;

    } catch (e) {
        console.error("Erro ao buscar quantidades:", e);
    }
}

/* =============================
      SSE - Atualização em tempo real
============================= */
function startSSE() {
    const evtSource = new EventSource("http://localhost:8080/api/events/stream");

    evtSource.addEventListener("spot-changed", async (event) => {
        const updatedSpot = JSON.parse(event.data);

        // Atualiza contagem de vagas
        await refreshSpots();

        // Atualiza sugestão se a vaga sugerida foi ocupada
        const vagaEl = document.getElementById("vagaSug");
        if (vagaEl.dataset.spotId && vagaEl.dataset.spotId === updatedSpot.id && updatedSpot.status === "OCCUPIED") {
            await updateSuggestedSpot();
        }
    });

    evtSource.onerror = () => {
        console.log("SSE error, tentando reconectar...");
        evtSource.close();
        setTimeout(startSSE, 3000); // tenta reconectar em 3s
    };
}
