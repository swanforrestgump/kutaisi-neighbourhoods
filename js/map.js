const MapModule = (() => {
  let map = null;
  let markers = {};
  let activeId = null;
  let onSelect = null;

  function init(select) {
    onSelect = select;
    map = L.map("leaflet-map", {
      center: [42.2611, 42.7082],
      zoom: 13,
    });

    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      {
        attribution:
          '&copy; <a href="https://carto.com/">CARTO</a> &copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>',
        subdomains: "abcd",
        maxZoom: 19,
      },
    ).addTo(map);
    NEIGHBORHOODS.forEach((n) => addMarker(n));
  }

  function addMarker(n) {
    const rated = hasRated(n.id);
    const icon = L.divIcon({
      className: "",
      html: `<div class="map-marker ${rated ? "rated" : ""}" id="marker-${n.id}" style="--mc:${n.color}">
               <div class="marker-ring"></div>
               <div class="marker-dot"></div>
               <div class="marker-label">${n.name}</div>
               <div class="marker-rating" id="mrating-${n.id}"></div>
             </div>`,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    const marker = L.marker([n.lat, n.lng], { icon }).addTo(map);
    marker.on("click", () => {
      setActive(n.id);
      onSelect(n);
    });
    markers[n.id] = marker;
  }

  function setActive(id) {
    if (activeId) {
      const element = document.getElementById(`marker-${activeId}`);
      if (element) element.classList.remove("active");
    }
    activeId = id;
    if (!id) return;
    const element = document.getElementById(`marker-${id}`);
    if (element) element.classList.add("active");
    const n = NEIGHBORHOODS.find((n) => n.id === id);
    if (n) map.panTo([n.lat, n.lng], { animate: true, duration: 0.5 });
  }

  function clearActive() {
    setActive(null);
    activeId = null;
  }

  function updateRatings(statsArr) {
    statsArr.forEach((s) => {
      const element = document.getElementById(`mrating-${s.id}`);
      if (element) {
        element.textContent = `★ ${parseFloat(s.overall).toFixed(1)}`;
        el.style.display = "block";
      }
    });
  }

  return { init, clearActive, updateRatings };
})();
