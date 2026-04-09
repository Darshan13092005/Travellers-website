let map;
let hotelMarkers = [];


const images = [
    "https://images.unsplash.com/photo-1507525428034-b723cf961d3e",
    "https://images.unsplash.com/photo-1493558103817-58b2924bce98",
    "https://images.unsplash.com/photo-1501785888041-af3ef285b470",
    "https://images.unsplash.com/photo-1470770841072-f978cf4d019e"
];

let currentIndex = 0;

window.onload = () => {
    const bg = document.querySelector(".bg-slider");

    bg.style.backgroundImage = `url(${images[0]})`;

    setInterval(() => {
        currentIndex = (currentIndex + 1) % images.length;
        bg.style.backgroundImage = `url(${images[currentIndex]})`;
    }, 5000);
};



async function searchPlace() {
    const location = document.getElementById("locationInput").value;
    const resultsDiv = document.getElementById("results");

    if (!location) {
        alert("Enter a location");
        return;
    }

    resultsDiv.innerHTML = `<p>Loading...</p>`;

    const apiKey = "5f0979d75ce5426194067b5a8cb6de07"; // 🔥 replace

    try {
        const res = await fetch(
            `https://api.opencagedata.com/geocode/v1/json?q=${location}&key=${apiKey}`
        );

        const data = await res.json();

        if (!data.results || data.results.length === 0) {
            resultsDiv.innerHTML = `<p>No location found</p>`;
            return;
        }

        const place = data.results[0];
        const lat = place.geometry.lat;
        const lng = place.geometry.lng;
        const name = place.formatted;

        resultsDiv.innerHTML = `
            <h2>${name}</h2>
        `;

        showMap(lat, lng, name);

        
        getHotels(lat, lng);

    } catch (err) {
        resultsDiv.innerHTML = `<p>Error loading location</p>`;
        console.error(err);
    }
}



function showMap(lat, lng, name) {
    if (map) map.remove();

    map = L.map("map").setView([lat, lng], 13);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap"
    }).addTo(map);

    L.marker([lat, lng]).addTo(map).bindPopup(name).openPopup();
}



async function getHotels(lat, lng) {

    
    hotelMarkers.forEach(m => map.removeLayer(m));
    hotelMarkers = [];

    const resultsDiv = document.getElementById("results");

    try {
        const query = `
            [out:json][timeout:25];
            (
              node["tourism"~"hotel|guest_house|hostel"](around:8000,${lat},${lng});
              way["tourism"~"hotel|guest_house|hostel"](around:8000,${lat},${lng});
            );
            out center;
        `;

        const res = await fetch("https://overpass-api.de/api/interpreter", {
            method: "POST",
            body: query
        });

        const data = await res.json();

        let hotels = data.elements;

        
        if (!hotels || hotels.length === 0) {
            console.warn("No real hotels found → using fallback");

            hotels = [
                { name: "Grand Palace Hotel", lat: lat + 0.01, lon: lng },
                { name: "City View Inn", lat: lat - 0.01, lon: lng },
                { name: "Luxury Stay Resort", lat: lat, lon: lng + 0.01 }
            ];

            displayHotels(hotels, true);
        } else {
            displayHotels(hotels, false);
        }

    } catch (err) {
        console.error("API failed → fallback used", err);

        const fallback = [
            { name: "Sample Hotel A", lat: lat + 0.01, lon: lng },
            { name: "Sample Hotel B", lat: lat, lon: lng + 0.01 }
        ];

        displayHotels(fallback, true);
    }
}



function displayHotels(hotels, isFallback = false) {
    const resultsDiv = document.getElementById("results");

    resultsDiv.innerHTML += `<h3>Nearby Hotels</h3>`;

    hotels.slice(0, 10).forEach(h => {

        const name = h.tags?.name || h.name || "Hotel";

        const lat = h.lat || h.center?.lat;
        const lon = h.lon || h.center?.lon;

        if (!lat || !lon) return;

        const div = document.createElement("div");
        div.className = "card";

        div.innerHTML = `
            <h4>🏨 ${name}</h4>
            <p>${isFallback ? "Demo hotel" : "Real hotel"}</p>
        `;

        
        const marker = L.marker([lat, lon])
            .addTo(map)
            .bindPopup(name);

        hotelMarkers.push(marker);

        
        div.onclick = () => {
            map.flyTo([lat, lon], 16);
            marker.openPopup();
        };

        resultsDiv.appendChild(div);
    });
}